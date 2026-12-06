import {useEffect,useRef,useState} from 'react'
import {statusLabels} from '../blocks/additions'
import type {Page,Site} from '../schema'
import type {Typography} from '../schema/extension'
import {presets} from '../theme'
import {AssetField,type Media} from './assets'
import {Control,TextControls} from './extensions'

function picture(path:string){
 return new Promise<HTMLImageElement|null>(resolve=>{
  if(!path){resolve(null);return}
  const img=new Image()
  img.onload=()=>resolve(img)
  img.onerror=()=>resolve(null)
  img.src='/'+path
 })
}
function fit(ctx:CanvasRenderingContext2D,img:HTMLImageElement,x:number,y:number,w:number,h:number,cover:boolean){
 const ratio=(cover?Math.max:Math.min)(w/img.naturalWidth,h/img.naturalHeight)
 const width=img.naturalWidth*ratio,height=img.naturalHeight*ratio
 ctx.drawImage(img,x+(w-width)/2,y+(h-height)/2,width,height)
}
function lines(ctx:CanvasRenderingContext2D,text:string,max:number){
 const result:string[]=[]
 let line=''
 for(const token of Array.from(text)){
  if(token==='\n'||line&&ctx.measureText(line+token).width>max){result.push(line);line=token==='\n'?'':token}
  else line+=token
 }
 if(line)result.push(line)
 return result
}
export function OgMaker({site,page,media,onSave}:{site:Site;page:Page;media:Media;onSave:(src:string)=>void}){
 const [open,setOpen]=useState(false)
 const [theme,setTheme]=useState(site.theme.preset)
 const [title,setTitle]=useState(page.title)
 const [sub,setSub]=useState('')
 const [background,setBackground]=useState('')
 const [character,setCharacter]=useState('')
 const [badge,setBadge]=useState(false)
 const [type,setType]=useState<Typography>({})
 const [ready,setReady]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null)
 const canvas=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{if(open&&!dialog.current?.open)dialog.current?.showModal()},[open])
 useEffect(()=>{
  if(!open)return
  let current=true
  let loaded:FontFace|undefined
  setReady(false)
  async function draw(){
   const ctx=canvas.current?.getContext('2d')
   if(!ctx)return
   const t=presets[theme]
   const family=type.font==='body'?t.body:type.font==='heading'||!type.font?t.heading:type.font
   const selected=site.settings?.fonts?.find(f=>f.name===family)
   try{
    const face=new FontFace('OGP Heading',`url("${selected?'/'+selected.src:`/editor-font?name=${encodeURIComponent(family)}&weight=${type.weight||700}`}")`)
    await face.load()
    if(current){loaded=face;document.fonts.add(face)}
   }catch{}
   await document.fonts.ready
   const [bg,avatar]=await Promise.all([picture(background),picture(character)])
   if(!current)return
   ctx.clearRect(0,0,1200,630)
   ctx.fillStyle=t.bg
   ctx.fillRect(0,0,1200,630)
   if(bg){
    fit(ctx,bg,0,0,1200,630,true)
    const gradient=ctx.createLinearGradient(0,0,1200,0)
    gradient.addColorStop(0,theme==='simple'?'rgba(248,248,244,.96)':'rgba(10,12,9,.92)')
    gradient.addColorStop(1,theme==='simple'?'rgba(248,248,244,.12)':'rgba(10,12,9,.20)')
    ctx.fillStyle=gradient;ctx.fillRect(0,0,1200,630)
   }
   ctx.fillStyle=t.accent;ctx.fillRect(74,90,theme==='prank'?290:118,theme==='prank'?14:7)
   if(theme==='prank'){
    ctx.save();ctx.beginPath();ctx.rect(74,90,290,14);ctx.clip();ctx.strokeStyle='#252219';ctx.lineWidth=8
    for(let x=74;x<380;x+=21){ctx.beginPath();ctx.moveTo(x-12,105);ctx.lineTo(x,89);ctx.stroke()}
    ctx.restore()
   }
   if(avatar)fit(ctx,avatar,750,46,405,526,false)
   const size=Math.min(type.size?.pc||83,112), max=avatar?660:1020
   ctx.font=`${type.weight||700} ${size}px "OGP Heading",sans-serif`
   ctx.letterSpacing=(type.spacing||0)+'px'
   ctx.fillStyle=type.color||t.ink
   ctx.lineJoin='round'
   if(type.shadow){ctx.shadowColor=type.shadowColor||'#10120f';ctx.shadowOffsetY=type.offset??5;ctx.shadowBlur=type.blur??(type.shadow==='soft'?8:0)}
   const titleLines=lines(ctx,title,max).slice(0,3)
   for(const [i,line] of titleLines.entries()){
    const y=210+i*size*(type.lineHeight||1.15)
    if(type.stroke){ctx.strokeStyle=type.strokeColor||'#10120f';ctx.lineWidth=type.stroke*2;ctx.strokeText(line,74,y,max)}
    ctx.fillText(line,74,y,max)
   }
   ctx.shadowColor='transparent';ctx.letterSpacing='0px'
   ctx.font='700 34px sans-serif';ctx.fillStyle=t.ink
   const subtitleY=Math.min(510,248+titleLines.length*size*(type.lineHeight||1.15))
   for(const [i,line] of lines(ctx,sub,max).slice(0,2).entries())ctx.fillText(line,74,subtitleY+i*39,max)
   if(badge){
    const label=statusLabels[site.settings?.recruitment?.status||'open']
    ctx.font='700 25px sans-serif';ctx.fillStyle=t.accent;ctx.fillRect(74,545,ctx.measureText(label).width+31,44)
    ctx.fillStyle=theme==='simple'?'#ffffff':t.bg;ctx.fillText(label,89,575)
   }
   setReady(true)
  }
  void draw()
  return()=>{current=false;if(loaded)document.fonts.delete(loaded)}
 },[open,theme,title,sub,background,character,badge,type,site.settings])
 async function save(){
  const blob=await new Promise<Blob|null>(resolve=>canvas.current?.toBlob(resolve,'image/png')??(canvas.current?undefined:resolve(null)))
  if(blob)await media.send(new File([blob],'ogp-card.png',{type:'image/png'}),{kind:'ogp-maker'},a=>{onSave(a.src);dialog.current?.close()})
 }
 return <><button className="sub-button" onClick={()=>setOpen(true)}>OGP画像メーカー</button>
 {open&&<dialog className="og-maker template-dialog" ref={dialog} onClose={()=>setOpen(false)}>
  <header><h2>OGP画像メーカー</h2><button aria-label="閉じる" onClick={()=>dialog.current?.close()}>×</button></header>
  <div className="og-maker-grid"><div className="group-body">
   <Control label="テンプレート"><select value={theme} onChange={e=>setTheme(e.target.value as Site['theme']['preset'])}><option value="block">ブロック</option><option value="prank">ドッキリ</option><option value="simple">シンプル</option></select></Control>
   <Control label="画像のタイトル"><input value={title} onChange={e=>setTitle(e.target.value)}/></Control>
   <Control label="サブタイトル"><input value={sub} onChange={e=>setSub(e.target.value)}/></Control>
   <strong>背景・動画のサムネ</strong><AssetField value={background} media={media} change={setBackground}/>
   <strong>キャラクター画像</strong><AssetField value={character} media={media} change={setCharacter}/>
   <Control label="募集状況バッジを表示"><input type="checkbox" checked={badge} onChange={e=>setBadge(e.target.checked)}/></Control>
   <details><summary>タイトルの文字設定</summary><div className="group-body"><TextControls value={type} change={setType} site={site}/></div></details>
  </div><div className="og-card-preview"><strong>Xの大きい画像カード</strong><div className="og-frame"><canvas ref={canvas} width={1200} height={630}/><span aria-hidden="true"/></div><div className="og-caption">{page.title}</div><p className="field-note">点線は上下が切り取られる位置の目安です。</p>
  <button className="primary-button" disabled={!ready||media.busy} onClick={()=>void save()}>PNGを保存して設定</button></div></div>
 </dialog>}</>
}
