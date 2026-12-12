import {useEffect,useRef,useState} from 'react'
import {Image,Upload,Scissors,X,Film} from 'lucide-react'
import {FontUpload} from './extensions'
import {api} from './store'
export type Asset={type:'image'|'video';src:string;video?:{mp4:string;webm:string;poster:string};warnings?:string[]}
type UploadResult=Asset|{type:'trim';duration:number;limit?:number;warnings:string[]}
type Trim={file:File;duration:number;limit:number;fields:Record<string,string>}
export function useAssets(){
 const [assets,setAssets]=useState<Asset[]>([])
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [trim,setTrim]=useState<Trim|null>(null)
 const pending=useRef<((a:Asset)=>void)|undefined>(undefined)
 const refresh=()=>api<Asset[]>('assets').then(setAssets).catch(error=>setError(error.message))
 useEffect(()=>{void refresh()},[])
 async function send(file:File,fields:Record<string,string>={},onReady?:(a:Asset)=>void){
  setBusy(true);setError('')
  try{
   const data=new FormData()
   data.append('file',file)
   for(const [key,value] of Object.entries(fields))data.append(key,value)
   const result=await api<UploadResult>('upload',data)
   if(result.type==='trim'){pending.current=onReady;setTrim({file,duration:result.duration,limit:result.limit||30,fields});setError(result.warnings.join('／'));return}
   setTrim(null)
   setError(result.warnings?.join('／')||'')
   onReady?.(result)
   await refresh()
  }catch(error){setError((error as Error).message)}
  finally{setBusy(false)}
 }
 return {assets,busy,error,trim,send,closeTrim:()=>setTrim(null),finish:(start:string,end:string)=>{if(trim)void send(trim.file,{...trim.fields,start,end},pending.current)}}
}
export type Media=ReturnType<typeof useAssets>
export function MediaDialog({media}:{media:Media}){
 const [start,setStart]=useState('0'),[end,setEnd]=useState('30')
 useEffect(()=>{if(media.trim){setStart('0');setEnd(String(Math.min(media.trim.duration,media.trim.limit)))}},[media.trim])
 if(!media.trim)return null
 return <div className="dialog-backdrop"><div className="dialog-card" role="dialog" aria-label="動画を切り出す"><button className="icon-button dialog-close" aria-label="閉じる" onClick={media.closeTrim}><X size={17}/></button><h2><Scissors size={18}/>動画を切り出す</h2><p>動画は {media.trim.duration.toFixed(1)} 秒です。使用する範囲を{media.trim.limit}秒以内に指定してください。</p><label>開始秒<input type="number" min="0" step=".1" value={start} onChange={e=>setStart(e.target.value)}/></label><label>終了秒<input type="number" min="0" step=".1" value={end} onChange={e=>setEnd(e.target.value)}/></label><button className="primary-button" disabled={media.busy} onClick={()=>media.finish(start,end)}>切り出して保存</button><p role="status">{media.error}</p></div></div>
}
export function AssetField({value,change,media,kind='image',onVideo,movie,emptyLabel='素材を選択'}:{value:string;change:(v:string)=>void;media:Media;kind?:'image'|'video';onVideo?:(a:Asset)=>void;movie?:boolean;emptyLabel?:string}){
 const select=(a:Asset)=>{change(a.src);onVideo?.(a)}
 return <div className="asset-field">
  {value&&kind==='image'&&<img src={'/'+value} alt="選択中の画像"/>}
  <select aria-label="素材を選択" value={value} onChange={e=>{const a=media.assets.find(v=>v.src===e.target.value);if(a)select(a);else change('')}}><option value="">{emptyLabel}</option>{value&&!media.assets.some(a=>a.src===value)&&<option value={value}>{value.split('/').pop()}</option>}{media.assets.filter(a=>a.type===kind).map(a=><option key={a.src} value={a.src}>{a.src.split('/').pop()}</option>)}</select>
  <label className="upload-small"><Upload size={13}/>{media.busy?'処理中…':'ファイルをアップロード'}<input type="file" accept={kind+'/*'} disabled={media.busy} onChange={e=>{const file=e.target.files?.[0];if(file)void media.send(file,movie?{kind:'movie'}:{},select);e.target.value=''}}/></label>
 </div>
}
export function AssetLibrary({media,pick}:{media:Media;pick:(asset:Asset)=>void}){
 return <div className="asset-library"><FontUpload/>
  <label className="asset-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const file=e.dataTransfer.files[0];if(file)void media.send(file)}}><Upload size={18}/><strong>{media.busy?'加工中…':'素材をアップロード'}</strong><span>画像・動画をドロップ</span><input type="file" accept="image/*,video/*" onChange={e=>{const file=e.target.files?.[0];if(file)void media.send(file);e.target.value=''}}/></label>
  <div className="asset-list">{media.assets.map(a=><button key={a.src} title={a.src} onClick={()=>pick(a)}>{a.type==='video'?<Film size={22}/>:a.src?<img src={'/'+a.src} alt=""/>:<Image size={22}/>}<span>{a.src.split('/').pop()}</span></button>)}</div>
 </div>
}
export function OgCrop({value,change,media}:{value:string;change:(v:string)=>void;media:Media}){
 const [file,setFile]=useState<File|null>(null)
 const [error,setError]=useState('')
 const [url,setUrl]=useState('')
 const [geometry,setGeometry]=useState({w:0,h:0})
 const [x,setX]=useState(50),[y,setY]=useState(50),[zoom,setZoom]=useState(1)
 useEffect(()=>{if(!value)return;let mounted=true;api('ogp',{src:value}).then(()=>{if(mounted)setError('')}).catch(e=>{if(mounted)setError(e.message)});return()=>{mounted=false}},[value])
 useEffect(()=>{if(!file){setUrl('');return}const next=URL.createObjectURL(file);setUrl(next);return()=>URL.revokeObjectURL(next)},[file])
 const ratio=1200/630
 const width=Math.floor(Math.min(geometry.w,geometry.h*ratio)/zoom)
 const height=Math.floor(width/ratio)
 const left=Math.round((geometry.w-width)*x/100),top=Math.round((geometry.h-height)*y/100)
 return <div className="og-field">
  <AssetField value={value} change={change} media={media}/>
  {error&&<p role="alert">{error}。元画像を選んで切り抜いてください。</p>}
  <label className="upload-small"><Scissors size={13}/>OGP画像を切り抜く<input type="file" accept="image/*" onChange={e=>{setFile(e.target.files?.[0]||null);setZoom(1);setX(50);setY(50)}}/></label>
  {file&&url&&<div className="crop-ui"><div className="crop-image"><img src={url} alt="切り抜き元" onLoad={e=>setGeometry({w:e.currentTarget.naturalWidth,h:e.currentTarget.naturalHeight})}/>{geometry.w>0&&<span aria-hidden="true" style={{width:width/geometry.w*100+'%',height:height/geometry.h*100+'%',left:left/geometry.w*100+'%',top:top/geometry.h*100+'%'}}/>}</div><label>横位置<input type="range" value={x} onChange={e=>setX(Number(e.target.value))}/></label><label>縦位置<input type="range" value={y} onChange={e=>setY(Number(e.target.value))}/></label><label>拡大<input type="range" min="1" max="3" step=".05" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label><button className="primary-button" disabled={media.busy||width<1||height<1} onClick={()=>void media.send(file,{kind:'ogp',width:String(width),height:String(height),left:String(left),top:String(top)},a=>{change(a.src);setFile(null)})}>1200 × 630 で保存</button></div>}
 </div>
}
