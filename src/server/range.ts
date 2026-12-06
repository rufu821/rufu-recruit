import {createReadStream} from 'node:fs'
import type {IncomingMessage,ServerResponse} from 'node:http'

export function serveVideo(req:IncomingMessage,res:ServerResponse,file:string,size:number,type:string){
 const range=req.headers.range
 let start=0,end=size-1,status=200
 if(range){
  const match=/^bytes=(\d*)-(\d*)$/.exec(range)
  if(match&&(match[1]||match[2])){
   if(match[1]){start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]))}
   else start=Math.max(0,size-Number(match[2]))
  }
  if(!match||(!match[1]&&!match[2])||start>=size||end<start){
   res.writeHead(416,{'Content-Range':`bytes */${size}`}).end()
   return
  }
  status=206
 }
 const headers:Record<string,string|number>={'Content-Type':type,'Accept-Ranges':'bytes','Content-Length':end-start+1}
 if(status===206)headers['Content-Range']=`bytes ${start}-${end}/${size}`
 res.writeHead(status,headers)
 if(req.method==='HEAD'||!size){res.end();return}
 createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res)
}
