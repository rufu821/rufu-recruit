import {expect,test,type APIRequestContext,type Page as BrowserPage} from '@playwright/test'
import {readFile,rm} from 'node:fs/promises'
import sharp from 'sharp'
import {schema,uid,visible,type Block,type Site} from '../src/schema'
import {blocks} from '../src/blocks'
import {formUrl} from '../src/blocks/additions'
import {createTemplate,templates} from '../src/editor/templates'
import {subsetStyles} from '../src/theme/fonts'
const editor='http://127.0.0.1:5173'
const header={'X-Rufu-Editor':'1'}
const original=JSON.parse(await readFile('content/site.json','utf8'))
const read=():Site=>schema.parse({...original,schemaVersion:1})
const item=(type:Block['type'],props:Block['props']={}):Block=>({id:uid('test'),type,props:{...blocks[type].defaults,...props},visible:{...visible},style:{align:'left'}})
async function preview(request:APIRequestContext,page:BrowserPage,value:Site){
 const response=await request.post(editor+'/api/preview',{headers:header,data:{value,page:value.pages[0].id}})
 expect(response.ok(),await response.text()).toBe(true)
 await page.goto(editor+(await response.json()).url)
}
function add(value:Site,...items:Block[]){
 const section=value.pages[0].sections[1]
 for(const block of items){
  section.blocks.push(block)
  section.layouts.pc.push({i:block.id,x:0,y:Math.max(0,...section.layouts.pc.map(v=>v.y+v.h)),w:12,h:3})
 }
 return section
}
test('v1 の元データとフォントのライセンス、WOFF2のサブセット出力',async({request})=>{
 expect(read().schemaVersion).toBe(2)
 expect(read().pages).toEqual(original.pages)
 const file=await readFile('node_modules/@expo-google-fonts/dotgothic16/400Regular/DotGothic16_400Regular.ttf')
 const body={kind:'font',name:'検証フォント',license:'SIL Open Font License',file:{name:'font.ttf',mimeType:'font/ttf',buffer:file}}
 const invalid=await request.post(editor+'/api/upload',{headers:header,multipart:body})
 expect(invalid.ok()).toBe(false)
 const created=await request.post(editor+'/api/upload',{headers:header,multipart:{...body,confirmed:'true'}})
 expect(created.ok(),await created.text()).toBe(true)
 const font=await created.json()
 try{
  const value=read()
  value.settings={fonts:[font]}
  value.pages[0].sections[0].blocks[0].typography={font:font.name,weight:400}
  const outputs=new Map<string,Buffer>()
  const css=await subsetStyles(value,value.pages[0],'/REPO',async(name,buffer)=>{outputs.set(name,buffer)})
  const subset=[...outputs].find(([name])=>name.startsWith('font_'))?.[1]
  expect(css).toContain(font.name)
  expect(subset?.subarray(0,4).toString()).toBe('wOF2')
  expect(subset!.length).toBeLessThan(file.length/10)
 }finally{await rm('content/'+font.src,{force:true})}
})
test('11テンプレートの3テーマ×3端末、飾りの横はみ出し',async({page,request})=>{
 test.setTimeout(110000)
 for(const theme of ['block','prank','simple'] as const){
  const value=read()
  value.theme={preset:theme,mode:theme==='simple'?'light':'dark',overrides:{}}
  value.pages[0].sections=templates.map(template=>createTemplate(template.id,theme))
  for(const section of value.pages[0].sections){
   for(const block of section.blocks){
    if(block.type==='image')block.props.src='assets/hero.webp'
    if(block.type==='youtube')block.props.items=[{url:'https://www.youtube.com/watch?v=jNQXAC9IVRw',title:'動画のタイトル'}]
    if(block.type==='projects')for(const entry of block.props.items)entry.src='assets/hero.webp'
    if(block.type==='social')block.props.items[0].href='https://www.youtube.com/@rufudesu'
    if(block.type==='form')block.props.url='https://docs.google.com/forms/d/e/1FAIpQLsample/viewform'
   }
  }
  value.pages[0].sections[0].decorations=[{id:'edge',kind:'star',value:'',position:{x:100,y:35,width:45},rotation:37,opacity:.5,float:false,front:true}]
  await page.route('https://i.ytimg.com/**',route=>route.fulfill({path:'content/assets/hero.webp',contentType:'image/webp'}))
  await page.route('https://docs.google.com/forms/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><title>フォーム</title><body>回答フォーム</body></html>'}))
  await page.emulateMedia({reducedMotion:'reduce'})
  await preview(request,page,value)
  for(const width of [390,820,1280]){
   await page.setViewportSize({width,height:850})
   await page.evaluate(()=>document.fonts.ready)
   const cases=page.locator('main .site-section')
   await expect(cases).toHaveCount(11)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
   expect(await page.locator('.public-grid').evaluateAll(grids=>grids.every(grid=>{
    const rects=Array.from(grid.children).filter(el=>el.getClientRects().length).map(el=>el.getBoundingClientRect())
    return rects.every((a,i)=>rects.slice(i+1).every(b=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1))
   }))).toBe(true)
   await page.screenshot({path:`tests/screenshots/v2-${theme}-${width}.png`,fullPage:true})
  }
 }
})
test('文節、文字縁取り、テープ、募集状態、固定メニュー、フォーム',async({page,request})=>{
 const value=read()
 const heading=item('heading',{text:'一緒にものづくりをするメンバーを募集しています。活動内容と応募方法を確認してください。'})
 heading.typography={font:'Noto Sans JP',weight:700,size:{pc:54,tablet:39,sp:24},spacing:1,lineHeight:1.3,color:'#eeeeee',stroke:2,shadow:'hard',phrase:true}
 heading.effect={kind:'up',hover:'lift'}
 const tape=item('tape',{tilt:5,wide:true,pattern:true})
 const form=item('form',{url:'https://docs.google.com/forms/d/e/1FAIpQLsample/viewform?usp=sf_link'})
 add(value,heading,tape,form,item('badge'),item('countdown'),item('button',{label:'応募テスト',href:'#apply',apply:true}))
 value.settings={menu:{items:[{label:'プロフィール',href:'#profile'},{label:'募集要項',href:'#recruit'}],badge:true,hide:true},recruitment:{status:'open',deadline:'2099-01-01T09:00',disable:true}}
 await page.route('https://docs.google.com/forms/**',route=>route.fulfill({body:'<!doctype html><title>フォーム</title>'}))
 await page.setViewportSize({width:360,height:800})
 await preview(request,page,value)
 const styled=page.locator(`[data-block-id="${heading.id}"] h2`)
 await expect(styled).toHaveCSS('font-size','24px')
 await expect(styled).toHaveCSS('-webkit-text-stroke-width','2px')
 expect(await styled.locator('wbr').count()).toBeGreaterThan(4)
 await styled.scrollIntoViewIfNeeded()
 await expect(styled.locator('..')).toHaveClass(/effect-run/)
 await expect(page.locator('.tape-track')).toHaveCSS('animation-name','tape-flow')
 await page.emulateMedia({reducedMotion:'reduce'})
 await expect(page.locator('.tape-track')).toHaveCSS('animation-name','none')
 await page.getByRole('button',{name:'メニューを開く'}).click()
 await expect(page.locator('#mobile-menu')).toBeVisible()
 await page.locator('#mobile-menu').getByRole('link',{name:'プロフィール'}).click()
 await expect(page.locator('#mobile-menu')).toBeHidden()
 expect(await page.locator('#profile').evaluate(el=>el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(61)
 await expect(page.locator('.recruit-countdown')).toContainText('日')
 const expected=formUrl(form.props.url)?.embed
 await expect(page.locator('.r-form iframe')).toHaveAttribute('src',expected!)
 expect(await page.locator('script[src*="goatcounter"],script[src*="cloudflareinsights"]').count()).toBe(0)
 value.settings.recruitment!.deadline='2000-01-01T09:00'
 await preview(request,page,value)
 await expect(page.locator('.recruit-countdown')).toHaveText('募集は締め切りました')
 await expect(page.locator('[data-apply]').filter({hasText:'応募テスト'})).toHaveAttribute('aria-disabled','true')
})
test('画像拡大のピンチ・ダブルタップ・横スワイプ・下スワイプ',async({browser,request})=>{
 const context=await browser.newContext({viewport:{width:390,height:820},hasTouch:true,isMobile:true})
 const page=await context.newPage()
 try{
  const value=read()
  add(value,item('image',{src:'assets/hero.webp',alt:'画像1',zoom:true,sequence:true}),item('image',{src:'assets/favicon.png',alt:'画像2',zoom:true,sequence:true}))
  await preview(request,page,value)
  await page.getByRole('link',{name:'画像1',exact:true}).tap()
  const dialog=page.locator('.photo-dialog')
  await expect(dialog).toBeVisible()
  const img=dialog.locator('img')
  await expect(img).toHaveAttribute('src',/hero\.webp/)
  const center=async()=>{const b=(await img.boundingBox())!;return {x:b.x+b.width/2,y:b.y+b.height/2}}
  const cdp=await context.newCDPSession(page)
  const dispatch=(type:'touchStart'|'touchMove'|'touchEnd',points:{x:number;y:number;id?:number}[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
  const tap=async()=>{const p=await center();await dispatch('touchStart',[p]);await dispatch('touchEnd',[])}
  await tap();await tap()
  await expect.poll(()=>img.evaluate(el=>getComputedStyle(el).transform)).toContain('2.5')
  await page.keyboard.press('Escape')
  await page.getByRole('link',{name:'画像1',exact:true}).tap()
  const p=await center()
  await dispatch('touchStart',[{x:p.x-25,y:p.y,id:1},{x:p.x+25,y:p.y,id:2}])
  await dispatch('touchMove',[{x:p.x-75,y:p.y,id:1},{x:p.x+75,y:p.y,id:2}])
  await dispatch('touchEnd',[])
  await expect.poll(()=>img.evaluate(el=>getComputedStyle(el).transform)).not.toContain('matrix(1,')
  await page.keyboard.press('Escape')
  await page.getByRole('link',{name:'画像1',exact:true}).tap()
  const swipe=async(dx:number,dy:number)=>{const p=await center();await dispatch('touchStart',[p]);await dispatch('touchMove',[{x:p.x+dx,y:p.y+dy}]);await dispatch('touchEnd',[])}
  await swipe(-95,0)
  await expect(img).toHaveAttribute('alt','画像2')
  await swipe(0,100)
  await expect(dialog).toBeHidden()
 }finally{await context.close()}
})
test('エディタでテンプレートの追加・飾り・OGPメーカー',async({page,request})=>{
 await page.setViewportSize({width:1400,height:950})
 await page.goto(editor)
 await page.getByRole('button',{name:'セクション追加',exact:true}).first().click()
 const list=page.locator('.template-dialog')
 await expect(list.locator('.template-list button')).toHaveCount(12)
 await list.getByRole('button',{name:'キャラクターヒーロー',exact:true}).click()
 await expect(page.locator('.canvas-site')).toContainText('名前を記入')
 await page.getByRole('button',{name:'飾りレイヤー',exact:true}).click()
 await page.getByRole('button',{name:'飾りを追加',exact:true}).click()
 const decor=page.locator('.decor-edit.decor-front').last()
 await decor.scrollIntoViewIfNeeded()
 const before=await decor.evaluate(el=>el.getAttribute('style'))
 const box=(await decor.boundingBox())!
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
 await page.mouse.down()
 await page.mouse.move(box.x+box.width/2+45,box.y+box.height/2+20,{steps:5})
 await page.mouse.up()
 expect(await decor.evaluate(el=>el.getAttribute('style'))).not.toBe(before)
 await page.getByRole('button',{name:'ページ設定',exact:true}).click()
 await page.getByRole('button',{name:'OGP画像メーカー',exact:true}).click()
 const saved=page.waitForResponse(r=>r.url().endsWith('/api/upload')&&r.ok())
 await page.getByRole('button',{name:'PNGを保存して設定',exact:true}).click()
 const {src}=await (await saved).json()
 try{
  const image=await sharp('content/'+src).metadata()
  expect([image.width,image.height,image.format]).toEqual([1200,630,'png'])
  const value=read();value.pages[0].seo.ogImage=src
  await preview(request,page,value)
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content',new RegExp('^https://.+/'+src+'$'))
 }finally{await rm('content/'+src,{force:true})}
})

test('音声を残して動画変換し、ミュート自動再生と画面外停止',async({page,request})=>{
 const asset=await request.post(editor+'/api/upload',{headers:header,multipart:{kind:'movie',file:{name:'audio-test.mp4',mimeType:'video/mp4',buffer:await readFile('tests/fixtures/audio.mp4')}}})
 expect(asset.ok(),await asset.text()).toBe(true)
 const {video}=await asset.json()
 try{
  const {createRequire}=await import('node:module')
  const probe=createRequire(import.meta.url)('ffprobe-static').path
  const {execFileSync}=await import('node:child_process')
  const audio=execFileSync(probe,['-v','error','-select_streams','a:0','-show_entries','stream=codec_name','-of','csv=p=0','content/'+video.mp4],{encoding:'utf8'}).trim()
  expect(audio).toBe('aac')
  const range=await request.get(editor+'/'+video.mp4,{headers:{Range:'bytes=0-63'}})
  expect(range.status()).toBe(206)
  expect((await range.body()).length).toBe(64)
  const value=read()
  add(value,item('video',{...video,controls:true,autoplay:true,loop:true,start:1,caption:'テスト動画'}))
  await preview(request,page,value)
  const element=page.locator('[data-movie]')
  await element.scrollIntoViewIfNeeded()
  await expect.poll(()=>element.evaluate((v:HTMLVideoElement)=>[v.muted,v.paused])).toEqual([true,false])
  await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}))
  await expect.poll(()=>element.evaluate((v:HTMLVideoElement)=>v.paused)).toBe(true)
 }finally{await Promise.all(Object.values(video).map(path=>rm('content/'+path,{force:true})))}
})

test('PCのホバーとメニューの自動格納、動きを減らす設定',async({page,request})=>{
 const value=read()
 value.settings={menu:{hide:true,items:[{label:'プロフィール',href:'#profile'},{label:'募集要項',href:'#recruit'}]}}
 const image=item('image',{src:'assets/hero.webp',alternate:'assets/favicon.png',alt:'表情差分テスト'})
 image.effect={kind:'fade',hover:'lift'}
 add(value,image)
 await page.setViewportSize({width:1280,height:900})
 await preview(request,page,value)
 const card=page.locator(`[data-block-id="${image.id}"]`)
 const alternate=card.locator('.alternate-photo')
 await card.scrollIntoViewIfNeeded()
 await card.hover()
 await expect(alternate).toHaveCSS('opacity','1')
 await expect(card).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, -4)')
 await page.emulateMedia({reducedMotion:'reduce'})
 await expect(alternate).toHaveCSS('opacity','0')
 await expect(card).toHaveCSS('transform','none')
 const header=page.locator('[data-site-header]')
 await page.evaluate(()=>window.scrollTo(0,0))
 await expect(header).not.toHaveClass(/nav-hidden/)
 await page.evaluate(()=>window.scrollTo(0,900))
 await expect(header).toHaveClass(/nav-hidden/)
 await page.evaluate(()=>window.scrollTo(0,750))
 await expect(header).not.toHaveClass(/nav-hidden/)
 await page.getByRole('navigation',{name:'サイト内リンク'}).getByRole('link',{name:'募集要項'}).click()
 await expect(page.getByRole('navigation',{name:'サイト内リンク'}).getByRole('link',{name:'募集要項'})).toHaveAttribute('aria-current','location')
})
