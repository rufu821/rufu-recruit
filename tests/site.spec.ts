import {expect,test,type Page} from '@playwright/test'
import {readFile,access,rm} from 'node:fs/promises'
import config from '../site.config.json' with {type:'json'}
import {youtubeMetadata} from '../src/server/youtube'
import {parseYouTube} from '../src/schema/youtube'
const root='http://127.0.0.1:4173'+config.basePath
const editor='http://127.0.0.1:5173'
const original=JSON.parse(await readFile('content/site.json','utf8'))
const screenshots='tests/screenshots'
const mutationHeaders={'X-Rufu-Editor':'1'}
function watch(page:Page){
 const errors:string[]=[]
 page.on('pageerror',error=>errors.push(error.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 return errors
}
async function layout(page:Page){
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 const failures=await page.evaluate(()=>{
  const problems:string[]=[]
  for(const grid of document.querySelectorAll('.public-grid')){
   const cells=Array.from(grid.children).filter(el=>getComputedStyle(el).display!=='none')
   for(const [i,cell] of cells.entries()){
    const rect=cell.getBoundingClientRect()
    const content=cell.firstElementChild?.getBoundingClientRect()
    if(!content||rect.width===0)continue
    if(content.right>rect.right+1||content.bottom>rect.bottom+1||cell.scrollWidth>cell.clientWidth+1)problems.push('はみ出し '+cell.className)
    for(const other of cells.slice(i+1)){
     const b=other.getBoundingClientRect()
     if(rect.left<b.right-1&&rect.right>b.left+1&&rect.top<b.bottom-1&&rect.bottom>b.top+1)problems.push('重なり '+cell.className+' '+other.className)
    }
   }
  }
  return problems
 })
 expect(failures).toEqual([])
}
test('静的HTML、basePath 内のすべてのリンク・画像、5幅のレイアウト',async({page,request})=>{
 const errors=watch(page)
 for(const entry of original.pages){
  const slug=entry.slug?entry.slug+'/':''
  const response=await request.get(root+'/'+slug)
  expect(response.ok()).toBeTruthy()
  const html=await response.text()
  expect(html).toContain('name="twitter:card" content="summary_large_image"')
  expect(html).toContain('property="og:image" content="'+config.baseUrl+'/'+entry.seo.ogImage)
  for(const width of [360,390,820,1280,1920]){
   await page.setViewportSize({width,height:width<640?820:950})
   await page.emulateMedia({reducedMotion:'reduce'})
   await page.goto(root+'/'+slug)
   await page.evaluate(()=>document.fonts.ready)
   await layout(page)
   await page.screenshot({path:`${screenshots}/${entry.slug||'home'}-${width}.png`,fullPage:true})
  }
  const refs=await page.locator('a[href],img[src],link[rel=icon],link[rel=apple-touch-icon],script[src]').evaluateAll(els=>els.flatMap(el=>{
   const src=el.getAttribute('href')||el.getAttribute('src')
   const variants=(el.getAttribute('srcset')||'').split(',').map(part=>part.trim().split(' ')[0]).filter(Boolean)
   return src?[src,...variants]:variants
  }))
  for(const reference of new Set(refs)){
   const url=new URL(reference,page.url())
   if(url.origin!==new URL(root).origin){expect(url.protocol).toBe('https:');continue}
   const hash=url.hash.slice(1)
   url.hash=''
   const resource=await request.get(url.href)
   expect(resource.status(),url.href).toBe(200)
   if(hash)expect(await resource.text()).toContain('id="'+hash+'"')
  }
  expect(await page.locator('img').evaluateAll(imgs=>imgs.every(el=>!(el as HTMLImageElement).complete||(el as HTMLImageElement).naturalWidth>0))).toBe(true)
 }
 expect(errors).toEqual([])
})
test('スマホの長文は伸び、保存前の危険なHTMLは除去される',async({page,request})=>{
 const value=structuredClone(original)
 const block=value.pages[0].sections.find((s:any)=>s.anchor==='direction').blocks.find((b:any)=>b.type==='text')
 block.props.html='<p>'+('長い説明文をスマートフォンの幅で折り返して表示します。'.repeat(85))+'<script>window.bad=true</script><a href="javascript:alert(1)" style="color: red; position:fixed">リンク例</a></p>'
 const r=await request.post(editor+'/api/preview',{headers:mutationHeaders,data:{value,page:'home'}})
 expect(r.ok()).toBe(true)
 const {url}=await r.json()
 await page.setViewportSize({width:360,height:790})
 await page.goto(editor+url)
 expect((await page.locator('#direction .r-text').boundingBox())?.height).toBeGreaterThan(800)
 await expect(page.locator('#direction a')).not.toHaveAttribute('href',/.+/)
 await expect(page.locator('#direction a')).not.toHaveAttribute('style',/position/)
 await layout(page)
})
test('エディタの追加・文字編集・複製・削除・履歴・下書き・保存',async({page,request})=>{
 const errors=watch(page)
 await page.setViewportSize({width:1440,height:1000})
 await page.goto(editor)
 await expect(page.getByRole('heading',{name:'サイト編集'})).toBeVisible()
 await page.evaluate(()=>document.fonts.ready)
 await expect(page.locator('.hero-title')).toHaveText('るふ')
 await page.waitForFunction(()=>document.querySelector<HTMLElement>('.hero-title')!.offsetWidth>500)
 await page.screenshot({path:screenshots+'/editor-1440.png'})
 const rich=page.locator('.hero-section .block-text .inline-display')
 await rich.click()
 const editable=page.locator('.hero-section .tiptap')
 await expect(editable).toBeVisible()
 await editable.fill('文章を編集しました')
 await page.keyboard.press('Escape')
 await expect(page.locator('.hero-section .block-text')).toHaveText('文章を編集しました')
 await page.getByRole('button',{name:'元に戻す',exact:true}).click()
 await page.locator('.hero-title .inline-display').click()
 const text=page.locator('.hero-title [contenteditable]')
 await expect(text).toBeVisible()
 await text.fill('るふ編集')
 await page.keyboard.press('Enter')
 await expect(page.locator('.hero-title')).toHaveText('るふ編集')
 await page.getByRole('button',{name:'元に戻す',exact:true}).click()
 await expect(page.locator('.hero-title')).toHaveText('るふ')
 await page.getByRole('button',{name:'やり直す',exact:true}).click()
 await expect(page.locator('.hero-title')).toHaveText('るふ編集')
 await page.getByRole('button',{name:'余白',exact:true}).click()
 await expect(page.locator('.hero-section .block-space')).toHaveCount(1)
 await page.keyboard.press('Control+d')
 await expect(page.locator('.hero-section .block-space')).toHaveCount(2)
 await page.keyboard.press('Delete')
 await expect(page.locator('.hero-section .block-space')).toHaveCount(1)
 await expect.poll(()=>page.evaluate(()=>!!localStorage.getItem('rufu-studio-draft-v1'))).toBe(true)
 await page.reload()
 await page.getByRole('button',{name:'下書きを復元'}).click()
 await expect(page.locator('.hero-title')).toHaveText('るふ編集')
 try{
  const saved=page.waitForResponse(r=>r.url().endsWith('/api/save'))
  await page.keyboard.press('Control+s')
  expect((await saved).ok()).toBe(true)
  expect((await (await request.get(editor+'/api/site')).json()).value.pages[0].sections[0].blocks[0].props.text).toBe('るふ編集')
 }finally{
  await request.post(editor+'/api/save',{headers:mutationHeaders,data:original})
 }
 expect(errors).toEqual([])
})
test('ドラッグ、リサイズ、端末別のカスタム配置と自動配置',async({page,request})=>{
 await page.setViewportSize({width:1440,height:940})
 await page.goto(editor)
 await page.locator('.device-switch').getByRole('button',{name:'タブレット',exact:true}).click()
 await expect(page.locator('.device-tablet')).toBeVisible()
 await page.locator('.hero-section .block-button').first().click()
 const item=page.locator('.hero-section .grid-item-selected')
 const handle=item.getByRole('button',{name:'ドラッグして移動'})
 const box=(await handle.boundingBox())!
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
 await page.mouse.down()
 await page.mouse.move(box.x+box.width/2+100,box.y+box.height/2+65,{steps:10})
 await page.mouse.up()
 const resize=item.locator('.react-resizable-handle')
 const corner=(await resize.boundingBox())!
 await page.mouse.move(corner.x+corner.width/2,corner.y+corner.height/2)
 await page.mouse.down()
 await page.mouse.move(corner.x+corner.width/2+65,corner.y+corner.height/2+24,{steps:10})
 await page.mouse.up()
 await page.locator('.canvas-section-toolbar').first().click()
 await expect(page.getByText('端末別に調整済み')).toBeVisible()
 await page.getByRole('button',{name:'PCレイアウトから作り直す'}).click()
 await expect(page.getByText('PCから自動生成')).toBeVisible()
 await page.getByRole('button',{name:'スマホ',exact:true}).first().click()
 await expect(page.locator('.device-sp')).toBeVisible()
 await layout(page)
 await page.getByRole('button',{name:'テーマ',exact:true}).click()
 await page.getByRole('button',{name:'ドッキリ',exact:true}).click()
 await expect(page.locator('.canvas-site')).toHaveCSS('background-color','rgb(20, 19, 15)')
 await page.getByRole('button',{name:'シンプル',exact:true}).click()
 await expect(page.locator('.canvas-site')).toHaveCSS('background-color','rgb(247, 247, 243)')
 await page.getByRole('button',{name:'ブロック',exact:true}).click()
 await expect(page.locator('.canvas-site')).toHaveCSS('background-color','rgb(23, 26, 21)')
 const auth=await request.post(editor+'/api/save',{data:original})
 expect(auth.status()).toBe(403)
})
test('YouTubeの対応URL、クリック埋め込みとリンクカード',async({page,request})=>{
 const id='dQw4w9WgXcQ'
 const urls=[`https://www.youtube.com/watch?v=${id}&t=1m5s`,`https://youtu.be/${id}`,`https://m.youtube.com/shorts/${id}`,`https://www.youtube.com/live/${id}`,`https://www.youtube.com/embed/${id}`,'https://www.youtube.com/playlist?list=PLabcdef12345',`https://music.youtube.com/watch?v=${id}`]
 expect(urls.every(url=>parseYouTube(url))).toBe(true)
 expect(parseYouTube(urls[0])?.start).toBe(65)
 expect(parseYouTube(urls[2])?.short).toBe(true)
 expect(parseYouTube('https://example.org/youtu.be/'+id)).toBe(null)
 const parsed=await youtubeMetadata(urls[3],async input=>{
  expect(new URL(String(input)).searchParams.get('url')).toBe('https://www.youtube.com/watch?v='+id)
  return Response.json({title:'動画のタイトル',thumbnail_url:'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'})
 })
 expect(parsed.title).toBe('動画のタイトル')
 expect(parsed.thumbnail).toContain('/hqdefault.jpg')
 for(const status of [401,403])expect((await youtubeMetadata(urls[0],async()=>new Response(null,{status}))).blocked).toBe(true)
 const playlist=await youtubeMetadata(urls[5],async input=>String(input).includes('oembed')?new Response(null,{status:404}):new Response('<head><meta property="og:title" content="企画 &amp; 実況"><meta content="https://i.ytimg.com/vi/example/hqdefault.jpg" property="og:image"></head>'))
 expect(playlist.title).toBe('企画 & 実況')
 expect(playlist.thumbnail).toContain('/hqdefault.jpg')
 const value=structuredClone(original)
 value.pages[0].sections.find((s:any)=>s.anchor==='videos').blocks.find((b:any)=>b.type==='youtube').props.items=urls.map((url,i)=>({url,title:'動画 '+i,blocked:i===1}))
 const result=await request.post(editor+'/api/preview',{headers:mutationHeaders,data:{value,page:'home'}})
 const {url}=await result.json()
 await page.route('https://i.ytimg.com/**',route=>route.fulfill({status:200,contentType:'image/webp',path:'content/assets/hero.webp'}))
 await page.route('https://www.youtube-nocookie.com/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>テスト動画</title>'}))
 await page.goto(editor+url)
 await expect(page.locator('#videos iframe')).toHaveCount(0)
 await expect(page.locator('.video-thumb').nth(1)).not.toHaveAttribute('data-embed',/.+/)
 await page.locator('.video-thumb').first().click()
 await expect(page.locator('#videos iframe')).toHaveAttribute('src',/youtube-nocookie.*autoplay=1.*start=65/)
})
test('画像アップロード・OGP加工・動画背景とモーション設定',async({page,request})=>{
 const created:string[]=[]
 try{
 const image=await request.post(editor+'/api/upload',{headers:mutationHeaders,multipart:{file:{name:'hero.png',mimeType:'image/png',buffer:await readFile('content/assets/ogp-home.png')}}})
 expect(image.ok(),await image.text()).toBe(true)
 const photo=await image.json()
 created.push(...['', '-640','-1280','-1920'].map(suffix=>photo.src.replace('.webp',suffix+'.webp')))
 for(const suffix of ['', '-640','-1280','-1920'])await access('content/'+photo.src.replace('.webp',suffix+'.webp'))
 const ogp=await request.post(editor+'/api/upload',{headers:mutationHeaders,multipart:{kind:'ogp',file:{name:'thumb.png',mimeType:'image/png',buffer:await readFile('content/assets/favicon.png')}}})
 expect(ogp.ok()).toBe(true)
 created.push((await ogp.json()).src)
 const long=await readFile('tests/fixtures/long.mp4')
 const pending=await request.post(editor+'/api/upload',{headers:mutationHeaders,multipart:{file:{name:'long.mp4',mimeType:'video/mp4',buffer:long}}})
 expect(await pending.json()).toMatchObject({type:'trim',duration:31})
 const trimmed=await request.post(editor+'/api/upload',{headers:mutationHeaders,multipart:{start:'10',end:'12',file:{name:'long.mp4',mimeType:'video/mp4',buffer:long}}})
 expect(trimmed.ok(),await trimmed.text()).toBe(true)
 created.push(...Object.values((await trimmed.json()).video) as string[])
 const sample=await readFile('tests/fixtures/loop.mp4')
 const response=await request.post(editor+'/api/upload',{headers:mutationHeaders,multipart:{file:{name:'loop.mp4',mimeType:'video/mp4',buffer:sample}}})
 expect(response.ok(),await response.text()).toBe(true)
 const movie=await response.json()
 created.push(...Object.values(movie.video) as string[])
 for(const file of Object.values(movie.video))await access('content/'+file)
 const value=structuredClone(original)
 value.pages[0].sections[0].background.video=movie.video
 const next=await request.post(editor+'/api/preview',{headers:mutationHeaders,data:{value,page:'home'}})
 const {url}=await next.json()
 await page.setViewportSize({width:390,height:820})
 await page.goto(editor+url)
 await expect(page.locator('.section-poster')).toBeVisible()
 await expect(page.locator('video source').first()).not.toHaveAttribute('src',/.+/)
 await page.setViewportSize({width:1280,height:900})
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.reload()
 await expect(page.locator('video')).toBeHidden()
 await page.emulateMedia({reducedMotion:'no-preference'})
 await expect(page.locator('video')).toHaveClass('playing')
 }finally{await Promise.all(created.map(path=>rm('content/'+path,{force:true})))}
})
