import {createServer} from 'node:http'
import {gzipSync} from 'node:zlib'
import {readFile,stat} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import {serveVideo} from '../server/range'
import config from '../../site.config.json' with {type:'json'}
const root=resolve('dist')
const base=config.basePath.replace(/\/$/,'')
const mime:Record<string,string>={'.html':'text/html; charset=utf-8','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.svg':'image/svg+xml','.mp4':'video/mp4','.webm':'video/webm','.js':'text/javascript; charset=utf-8','.xml':'application/xml','.txt':'text/plain'}
const port=Number(process.env.PORT||4173)
createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url||'/','http://localhost').pathname)
  if(pathname===base||pathname==='/'&&base){res.writeHead(302,{Location:base+'/'}).end();return}
  if(!pathname.startsWith(base+'/'))throw Error()
  let file=resolve(root,'.'+pathname.slice(base.length))
  if(file!==root&&!file.startsWith(root+sep))throw Error()
  if((await stat(file)).isDirectory())file=resolve(file,'index.html')
  const type=mime[extname(file)]||'application/octet-stream'
  if(type.startsWith('video/')){serveVideo(req,res,file,(await stat(file)).size,type);return}
  const data=await readFile(file)
  const compress=data.length>1024&&/^(text\/|application\/xml)/.test(type)&&/\bgzip\b/.test(req.headers['accept-encoding']||'')
  const headers:Record<string,string>={'Content-Type':type,Vary:'Accept-Encoding'}
  if(compress)headers['Content-Encoding']='gzip'
  if(pathname.startsWith(base+'/assets/'))headers['Cache-Control']='public, max-age=600'
  res.writeHead(200,headers).end(req.method==='HEAD'?undefined:compress?gzipSync(data):data)
 }catch{
  res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'}).end(await readFile('dist/404.html','utf8').catch(()=> 'ページが見つかりません'))
 }
}).listen(port,process.env.PREVIEW_HOST||'127.0.0.1',()=>console.log(`http://localhost:${port}${base}/`))
