import type {IncomingMessage,ServerResponse} from 'node:http'
import {createReadStream} from 'node:fs'
import {mkdir,readFile,readdir,rename,rm,stat,writeFile} from 'node:fs/promises'
import {createHash,randomUUID} from 'node:crypto'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {basename,extname} from 'node:path'
import type {Plugin} from 'vite'
import multer from 'multer'
import {basePath,ogMetadata,readSite,renderPage} from '../build/render'
import {schema,type Site} from '../schema'
import {youtubeMetadata} from './youtube'
import {imagePath} from '../blocks/shared'
import {processMedia} from './media'
import {sanitize} from './sanitize'
import {runtimeFile} from '../runtime/chunks'
import {serveVideo} from './range'
import {fontSample,convertFont} from '../theme/fonts'

const exec=promisify(execFile)
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:120*1024*1024,files:1,fields:12}}).single('file')
const siteFile='content/site.json'
const history='content/.history'
const mime:Record<string,string>={'.ttf':'font/ttf','.otf':'font/otf','.woff':'font/woff','.woff2':'font/woff2','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.webm':'video/webm','.js':'text/javascript; charset=utf-8'}
const previews=new Map<string,{value:Site;page:string}>()
let saving=Promise.resolve()
let publishing=false
function parseSite(data:unknown){
 const result=schema.safeParse(data)
 if(!result.success)throw Error(result.error.issues.map(issue=>`設定 ${issue.path.join(' → ')}：${issue.code==='custom'?issue.message:'入力値の形式を確認してください'}`).join('\n'))
 return sanitize(result.data)
}
async function json(req:IncomingMessage){
 const chunks:Buffer[]=[]
 let size=0
 for await(const chunk of req){
  size+=chunk.length
  if(size>4*1024*1024)throw Error('サイトデータが4MBを超えています')
  chunks.push(chunk)
 }
 return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}
const send=(res:ServerResponse,value:unknown,status=200)=>res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(value))
async function save(value:Site){
 const next=saving.then(async()=>{
  await mkdir(history,{recursive:true})
  const stamp=Date.now()+'-'+randomUUID().slice(0,8)
  await writeFile(history+'/'+stamp+'.json',await readFile(siteFile))
  const temporary='content/.site-'+stamp+'.tmp'
  await writeFile(temporary,JSON.stringify(value,null,2)+'\n')
  await rename(temporary,siteFile)
  const previous=(await readdir(history)).filter(f=>f.endsWith('.json')).sort().reverse()
  await Promise.all(previous.slice(20).map(f=>rm(history+'/'+f)))
 })
 saving=next.catch(()=>{})
 await next
 return (await stat(siteFile)).mtimeMs
}
async function assets(){
 const files=await readdir('content/assets')
 return files.filter(name=>/\.(png|jpe?g|webp|mp4)$/i.test(name)&&!/-\d+\.webp$/.test(name)).map(name=>{
  const src='assets/'+name
  const stem=name.replace(/\.mp4$/,'')
  return name.endsWith('.mp4')?{type:'video',src,video:{mp4:src,webm:'assets/'+stem+'.webm',poster:'assets/'+stem+'-poster.webp'}}:{type:'image',src}
 })
}
async function publish(){
 if(publishing)throw Error('公開処理を実行中です')
 publishing=true
 try{
  await saving
  const git=(...args:string[])=>exec('git',args,{timeout:120000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}})
  const branch=(await git('branch','--show-current')).stdout.trim()
  if(branch!=='main')throw Error('main ブランチで公開してください')
  await git('remote','get-url','origin')
  const value=await readSite()
  await Promise.all(value.pages.map(p=>renderPage(value,p)))
  await git('add','--','content/')
  const changed=(await git('status','--porcelain','--','content/')).stdout.trim()
  if(changed){
   const date=new Intl.DateTimeFormat('sv-SE',{dateStyle:'short',timeStyle:'short'}).format(new Date())
   await git('commit','--only','-m','サイト更新 '+date,'--','content/')
  }
  await git('push','-u','origin','main')
  return {message:'GitHubに送信しました。Pagesの公開状況はActionsで確認できます。'}
 }catch(error){throw Error('公開できませんでした。README の Git・GitHub 設定を確認してください。\n'+(error as Error).message)}
 finally{publishing=false}
}
export function editorApi():Plugin{
 return {name:'rufu-local-api',configureServer(server){
  server.middlewares.use(async(req,res,next)=>{
   const url=new URL(req.url||'/','http://localhost')
   const path=url.pathname
   const mediaPath=basePath&&path.startsWith(basePath+'/assets/')?path.slice(basePath.length):path
   try{
    if(path==='/editor-font'||path==='/editor-font-sample'){
     const source=fontSample(url.searchParams.get('name')||'',Number(url.searchParams.get('weight')||400))
     if(!source){res.writeHead(404).end();return}
     const data=await readFile(source)
     if(path==='/editor-font-sample'){
      res.writeHead(200,{'Content-Type':'font/woff2','Cache-Control':'public, max-age=86400'}).end(await convertFont(data,'メンバー募集中 Member Wanted'))
     }else res.writeHead(200,{'Content-Type':'font/ttf','Cache-Control':'public, max-age=86400'}).end(data)
     return
    }
    const runtime=mediaPath.match(/^\/assets\/site\.([a-z-]+)\.js$/)
    if(runtime){
     const js=await runtimeFile(runtime[1])
     if(!js){res.writeHead(404).end();return}
     res.writeHead(200,{'Content-Type':mime['.js']}).end(js)
     return
    }
    if(mediaPath.startsWith('/assets/')&&imagePath(mediaPath.slice(1))){
     const full='content'+mediaPath
     const info=await stat(full).catch(()=>null)
     if(!info?.isFile()){res.writeHead(404).end();return}
     const type=mime[extname(full)]||'application/octet-stream'
     if(type.startsWith('video/')){serveVideo(req,res,full,info.size,type);return}
     res.writeHead(200,{'Content-Type':type})
     createReadStream(full).pipe(res)
     return
    }
    if(path==='/editor-preview'){
     const draft=previews.get(url.searchParams.get('token')||'')
     if(!draft){res.writeHead(404).end('プレビューを開き直してください');return}
     const page=draft.value.pages.find(p=>p.id===draft.page)||draft.value.pages[0]
     const html=await renderPage(draft.value,page,{preview:true})
     res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(html)
     return
    }
    if(basePath&&(path===basePath+'/'||path.startsWith(basePath+'/'))){
     const value=await readSite()
     const slug=path.slice(basePath.length).replace(/^\/|\/$/g,'')
     const page=value.pages.find(p=>p.slug===slug)
     if(page){const html=await renderPage(value,page,{preview:true});res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);return}
    }
    if(!path.startsWith('/api/')){next();return}
    if(req.method==='POST'&&(req.headers['x-rufu-editor']!=='1'||(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))){
     send(res,{error:'エディタから操作してください'},403);return
    }
    if(path==='/api/site'&&req.method==='GET'){send(res,{value:await readSite(),mtime:(await stat(siteFile)).mtimeMs});return}
    if(path==='/api/assets'&&req.method==='GET'){send(res,await assets());return}
    if(req.method!=='POST'){send(res,{error:'対応していない操作です'},405);return}
    if(path==='/api/save'){const value=parseSite(await json(req));send(res,{value,mtime:await save(value)});return}
    if(path==='/api/preview'){
     const data=await json(req),value=parseSite(data.value)
     const token=randomUUID()
     previews.set(token,{value,page:data.page})
     if(previews.size>12)previews.delete(previews.keys().next().value!)
     send(res,{url:'/editor-preview?token='+token});return
    }
    if(path==='/api/publish'){send(res,await publish());return}
    if(path==='/api/ogp'){
     const {src}=await json(req)
     const meta=await ogMetadata(src)
     send(res,{width:meta.width,height:meta.height});return
    }
    if(path==='/api/upload'){
     await new Promise<void>((resolve,reject)=>upload(req as never,res as never,(err:unknown)=>err?reject(err):resolve()))
     const {file,body}=req as IncomingMessage&{file?:Express.Multer.File;body:Record<string,string>}
     if(!file)throw Error('ファイルを選んでください')
     if(body.kind==='font'){
      const ext=extname(file.originalname).toLowerCase()
      const name=body.name?.trim()
      if(body.confirmed!=='true'||!name||!/^[\p{L}\p{N} _-]{1,60}$/u.test(name)||!body.license?.trim())throw Error('フォント名とライセンスの確認・メモが必要です')
      if(!['.ttf','.otf','.woff','.woff2'].includes(ext)||file.size>25*1024*1024)throw Error('25MB以下のフォントを選んでください')
      await convertFont(file.buffer,'メンバー募集中 Member Wanted')
      const src='assets/font_'+createHash('sha256').update(file.buffer).digest('hex').slice(0,16)+ext
      await writeFile('content/'+src,file.buffer)
      send(res,{name,license:body.license.trim(),src});return
     }
     send(res,await processMedia({...file,originalname:basename(file.originalname)},body));return
    }
    if(path==='/api/youtube'){
     const {url}=await json(req)
     send(res,await youtubeMetadata(url));return
    }
    send(res,{error:'操作が見つかりません'},404)
   }catch(error){if(res.headersSent){res.end();return}send(res,{error:(error as Error).message||'処理に失敗しました'},400)}
  })
 }}
}
