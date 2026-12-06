import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {createRequire} from 'node:module'
import {promisify} from 'node:util'
import {access,mkdtemp,rename,rm,stat,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import sharp from 'sharp'
const exec=promisify(execFile)
const require=createRequire(import.meta.url)
const root=resolve('content/assets')
async function binary(module:string,command:string){
 try{
  const loaded=require(module)
  const file=typeof loaded==='string'?loaded:loaded?.path
  if(file){await access(file);return file}
 }catch{}
 return command
}
async function withFiles<T>(fn:(folder:string)=>Promise<T>){
 const folder=await mkdtemp(join(tmpdir(),'rufu-media-'))
 try{return await fn(folder)}finally{await rm(folder,{recursive:true,force:true})}
}
export async function processMedia(file:Express.Multer.File,fields:Record<string,string>){
 const prefix=file.originalname.replace(/\.[^.]+$/,'').replace(/[^a-z0-9-]+/gi,'-').replace(/^-|-$/g,'').slice(0,35)||'media'
 const hash=createHash('sha256').update(file.buffer).update(JSON.stringify(fields)).digest('hex').slice(0,12)
 const name=prefix+'_'+hash
 const warnings:string[]=[]
 if(file.size>10*1024*1024)warnings.push('元ファイルが10MBを超えています')
 if(fields.kind==='ogp-maker'){
  const result=sharp(file.buffer)
  const info=await result.metadata()
  if(info.width!==1200||info.height!==630)throw Error('1200×630の画像が必要です')
  const output=name+'-ogp.png'
  await result.png().toFile(join(root,output))
  return {type:'image',src:'assets/'+output,warnings}
 }
 if(fields.kind==='ogp'){
  const input=sharp(file.buffer).rotate()
  const values=['left','top','width','height'].map(key=>Number(fields[key]))
  if(values.every(Number.isFinite)&&values[2]>0&&values[3]>0)input.extract({left:values[0],top:values[1],width:values[2],height:values[3]})
  const output=name+'-ogp.jpg'
  await input.resize(1200,630,{fit:'cover',position:'centre'}).jpeg({quality:91,mozjpeg:true}).toFile(join(root,output))
  return {type:'image',src:'assets/'+output,warnings}
 }
 if(file.mimetype.startsWith('image/')){
  const {data,info}=await sharp(file.buffer).rotate().resize(2560,2560,{fit:'inside',withoutEnlargement:true}).webp({quality:85}).toBuffer({resolveWithObject:true})
  await writeFile(join(root,name+'.webp'),data)
  await Promise.all([640,1280,1920].map(width=>sharp(data).resize({width,withoutEnlargement:true}).webp({quality:82}).toFile(join(root,`${name}-${width}.webp`))))
  return {type:'image',src:`assets/${name}.webp`,width:info.width,height:info.height,warnings}
 }
 if(!file.mimetype.startsWith('video/'))throw Error('画像または動画を選んでください')
 return withFiles(async folder=>{
  const input=join(folder,'input')
  await writeFile(input,file.buffer)
  const ffmpeg=await binary('ffmpeg-static','ffmpeg')
  const ffprobe=await binary('ffprobe-static','ffprobe')
  const {stdout}=await exec(ffprobe,['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',input],{timeout:30000})
  const duration=Number(stdout)
  const movie=fields.kind==='movie', limit=movie?60:30
  const needsTrim=duration>limit||(movie&&file.size>30*1024*1024)
  if(!Number.isFinite(duration)||duration<=0)throw Error('動画の長さを読み取れませんでした')
  if(needsTrim&&(!fields.start||!fields.end))return {type:'trim',duration,limit,warnings:[...warnings,movie?'長い動画はYouTubeブロックを使ってください':'長いので切り出してください（30秒以内）']}
  const start=Number(fields.start||0),end=Number(fields.end||duration)
  if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start||end>duration+.01||end-start>limit)throw Error(`開始・終了秒を${limit}秒以内の範囲で指定してください`)
  const args=['-hide_banner','-loglevel','error','-y','-ss',String(start),'-i',input,'-t',String(end-start),'-map','0:v:0',...(movie?['-map','0:a:0?']:['-an']),'-sn','-map_metadata','-1','-vf',"scale=w='min(1280,iw)':h='min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2"]
  const run=(args:string[])=>exec(ffmpeg,args,{timeout:180000})
  const mp4=name+'.mp4',webm=name+'.webm',poster=name+'-poster.webp'
  await run([...args,'-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-crf',movie?'26':'28',...(movie?['-c:a','aac','-b:a','128k']:[]),'-movflags','+faststart',join(folder,mp4)])
  await run([...args,'-c:v','libvpx-vp9','-b:v','0','-crf','35','-deadline','good','-cpu-used','4',...(movie?['-c:a','libopus','-b:a','128k']:[]),join(folder,webm)])
  await run(['-hide_banner','-loglevel','error','-y','-i',join(folder,mp4),'-frames:v','1',join(folder,poster)])
  for(const filename of [mp4,webm,poster])if((await stat(join(folder,filename))).size>=100_000_000)throw Error('100MB未満になるよう、さらに短く切り出してください')
  for(const filename of [mp4,webm,poster]){
   if((await stat(join(folder,filename))).size>10*1024*1024)warnings.push(filename+' が10MBを超えています')
   await rename(join(folder,filename),join(root,filename))
  }
  return {type:'video',src:'assets/'+mp4,video:{mp4:'assets/'+mp4,webm:'assets/'+webm,poster:'assets/'+poster},warnings}
 })
}
