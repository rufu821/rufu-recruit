import {useState,type ReactNode} from 'react'
import {fontFamily} from '../blocks/typography'
import {stickers} from '../blocks/decorations'
import {devices,uid,type Block,type Device,type Section,type Site} from '../schema'
import type {Decoration,Settings,Typography} from '../schema/extension'
import {availableFonts} from '../theme/catalog'
import {AssetField,type Media} from './assets'
import {api,useStudio} from './store'
export function Control({label,children}:{label:string;children:ReactNode}){return <label className="inspector-field"><span>{label}</span>{children}</label>}
function Num({label,value,change,min,max,step=1}:{label:string;value?:number;change:(v?:number)=>void;min:number;max:number;step?:number}){
 return <Control label={label}><input type="number" min={min} max={max} step={step} value={value??''} placeholder="テーマの値" onChange={e=>change(e.target.value===''?undefined:Math.min(max,Math.max(min,Number(e.target.value))))}/></Control>
}
function Toggle({label,value,change}:{label:string;value?:boolean;change:(v:boolean)=>void}){
 return <label className="switch-row">{label}<input type="checkbox" checked={!!value} onChange={e=>change(e.target.checked)}/></label>
}
function Choice({label,value,change,items}:{label:string;value?:string;change:(v:string)=>void;items:Record<string,string>}){
 return <Control label={label}><select value={value??''} onChange={e=>change(e.target.value)}>{Object.entries(items).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></Control>
}
function Color({label,value,change}:{label:string;value?:string;change:(v?:string)=>void}){
 return <Control label={label}><span className="color-field"><input type="color" value={value||'#222222'} onChange={e=>change(e.target.value)}/><button type="button" className="sub-button" onClick={()=>change(undefined)}>既定に戻す</button></span></Control>
}
export function FontPicker({value,change,site}:{value?:string;change:(value?:string)=>void;site:Site}){
 const [open,setOpen]=useState(false)
 const custom=site.settings?.fonts||[]
 return <div className="font-picker"><button className="sub-button" aria-expanded={open} onClick={()=>setOpen(!open)}>{value==='heading'?'テーマの見出し':value==='body'?'テーマの本文':value||'テーマの既定フォント'}</button>{open&&<div className="font-options">
  <style>{availableFonts.map((f,i)=>`@font-face{font-family:sample${i};font-display:swap;src:url("/editor-font-sample?name=${encodeURIComponent(f)}")}`).join('')}</style>
  {[[undefined,'テーマの既定フォント'],['heading','テーマの見出し'],['body','テーマの本文']].map(([v,label])=><button key={label} onClick={()=>{change(v);setOpen(false)}}>{label}</button>)}
  {availableFonts.map((f,i)=><button key={f} onClick={()=>{change(f);setOpen(false)}}><small>{f}</small><span style={{fontFamily:`sample${i}`}}>{['Inter','Oswald'].includes(f)?'Member Wanted':'メンバー募集中'}</span></button>)}
  {!!custom.length&&<strong>アップロードしたフォント</strong>}
  {custom.map(f=><button key={f.name} onClick={()=>{change(f.name);setOpen(false)}}><small>{f.name}</small><span style={{fontFamily:fontFamily(f.name)}}>メンバー募集中</span></button>)}
 </div>}</div>
}
const typePresets:Record<string,Partial<Typography>>={
 'すっきり':{font:'Noto Sans JP',weight:500,spacing:.3,lineHeight:1.65,stroke:undefined,shadow:undefined},
 '太い見出し':{font:'Dela Gothic One',weight:400,spacing:.5,lineHeight:1.2,stroke:undefined,shadow:undefined},
 '丸ゴシック':{font:'M PLUS Rounded 1c',weight:800,spacing:.2,lineHeight:1.35,stroke:undefined,shadow:undefined},
 '和風・明朝':{font:'Kaisei Decol',weight:700,spacing:1,lineHeight:1.45,stroke:undefined,shadow:undefined},
 'レトロドット':{font:'DotGothic16',weight:400,spacing:1,lineHeight:1.25,stroke:undefined,shadow:undefined},
 'サムネ風':{font:'Dela Gothic One',weight:400,spacing:1,lineHeight:1.3,color:'#ffffff',stroke:3,strokeColor:'#171519',shadow:'hard',shadowColor:'#171519',offset:5,blur:0}
}
export function TextControls({value={},change,site,phraseDefault=false}:{value?:Typography;change:(value:Typography)=>void;site:Site;phraseDefault?:boolean}){
 const set=<K extends keyof Typography>(key:K,data:Typography[K])=>change({...value,[key]:data})
 return <>
  <div className="type-presets" aria-label="文字スタイルのプリセット">{Object.entries(typePresets).map(([label,preset])=><button key={label} className="sub-button" onClick={()=>change({...value,...preset})}>{label}</button>)}</div>
  <FontPicker value={value.font} change={v=>set('font',v)} site={site}/>
  <Num label="太さ" value={value.weight} min={100} max={900} step={100} change={v=>set('weight',v)}/>
  {devices.map((d,i)=><Num key={d} label={['PC','タブレット','スマホ'][i]+'の文字サイズ（px）'} min={8} max={240} value={value.size?.[d]} change={v=>set('size',{...value.size,[d]:v})}/>)}
  <Num label="文字間（px）" min={-5} max={30} step={.1} value={value.spacing} change={v=>set('spacing',v)}/>
  <Num label="行間" min={.5} max={4} step={.1} value={value.lineHeight} change={v=>set('lineHeight',v)}/>
  <Color label="文字色" value={value.color} change={v=>set('color',v)}/><Color label="縁取りの色" value={value.strokeColor} change={v=>set('strokeColor',v)}/>
  <Num label="縁取りの太さ（px）" min={0} max={20} value={value.stroke} change={v=>set('stroke',v)}/>
  <Choice label="文字の影" value={value.shadow} items={{'':'なし',soft:'やわらかい',hard:'くっきり'}} change={v=>set('shadow',v===''?undefined:v as Typography['shadow'])}/>
  <Color label="影の色" value={value.shadowColor} change={v=>set('shadowColor',v)}/>
  <Num label="影のずらし量（px）" min={0} max={32} value={value.offset} change={v=>set('offset',v)}/>
  <Num label="影のぼかし（px）" min={0} max={40} value={value.blur} change={v=>set('blur',v)}/>
  <Toggle label="文節で改行" value={value.phrase??phraseDefault} change={v=>set('phrase',v)}/>
 </>
}
export function MotionControls({block,change,beforePreview}:{block:Block;change:(effect:Block['effect'])=>void;beforePreview?:()=>void}){
 const value=block.effect||{}
 const set=<K extends keyof NonNullable<Block['effect']>>(key:K,data:NonNullable<Block['effect']>[K])=>change({...value,[key]:data})
 return <><Choice label="表示アニメーション" value={value.kind||'none'} items={{none:'なし',fade:'フェード',up:'下から',down:'上から',left:'左から',right:'右から',scale:'拡大',pop:'ポップ',focus:'ぼかしから鮮明に',drift:'ふわっと浮かぶ'}} change={v=>set('kind',v as typeof value.kind)}/>
 <Num label="長さ（秒）" value={value.duration??.55} min={.05} max={5} step={.05} change={v=>set('duration',v)}/>
 <Num label="遅れ（秒）" value={value.delay??0} min={0} max={5} step={.05} change={v=>set('delay',v)}/>
 <Num label="子要素の間隔（秒）" value={value.stagger??0} min={0} max={2} step={.05} change={v=>set('stagger',v)}/>
 <Choice label="ホバー・タップ" value={value.hover||'none'} items={{none:'なし',lift:'少し浮く',press:'押し込む',tilt:'少し傾く'}} change={v=>set('hover',v as typeof value.hover)}/>
 <button className="sub-button" disabled={!value.kind||value.kind==='none'} onClick={()=>{
  const node=document.querySelector(`.canvas-site [data-block-id="${block.id}"]`)
  if(!node)return
  beforePreview?.()
  node.scrollIntoView({block:'nearest',inline:'nearest'})
  const group=node.querySelector(':is(.media-grid,.video-strip,.r-stats,.r-projects,.r-timeline,.r-recruit,.r-faq)')
  const cards=group&&group.children.length>1&&value.stagger?Array.from(group.children):[]
  node.classList.remove('effect-run','effect-staggered')
  group?.querySelectorAll('.effect-child').forEach(el=>el.classList.remove('effect-child'))
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   node.classList.add('effect-run')
   if(cards.length)node.classList.add('effect-staggered')
   cards.forEach((card,index)=>{(card as HTMLElement).style.setProperty('--fx-index',String(index));card.classList.add('effect-child')})
  }))
 }}>この場で再生してみる</button></>
}
export function DecorationControls({section,device,media,update}:{section:Section;device:Device;media:Media;update:(fn:(s:Section)=>void)=>void}){
 const [selected,setSelected]=useState('')
 const items=section.decorations||[]
 const item=items.find(v=>v.id===selected)||items.at(-1)
 const change=(fn:(value:Decoration)=>void)=>update(section=>{const target=section.decorations?.find(v=>v.id===item?.id);if(target)fn(target)})
 const pos=item?{...item.position,...item.devices?.[device]}:null
 return <><button className="sub-button" onClick={()=>{const id=uid('decor');update(s=>{(s.decorations??=[]).push({id,kind:'cube',value:'',position:{x:77,y:32,width:13},rotation:0,opacity:1,front:true,float:false})});setSelected(id)}}>飾りを追加</button>
 {item&&pos&&<><Choice label="編集する飾り" value={item.id} items={Object.fromEntries(items.map((v,i)=>[v.id,`飾り ${i+1}`]))} change={setSelected}/>
 <Choice label="種類" value={item.kind} items={{...stickers,image:'画像（PNG・SVG）',label:'文字ラベル'}} change={v=>change(d=>{d.kind=v as Decoration['kind'];d.value=''})}/>
 {item.kind==='image'&&<AssetField value={item.value} media={media} change={v=>change(d=>{d.value=v})}/>}
 {item.kind==='label'&&<Control label="ラベル"><input value={item.value} onChange={e=>change(d=>{d.value=e.target.value})}/></Control>}
 {(['x','y','width'] as const).map((key,i)=><Num key={key} label={['横位置（%）','縦位置（%）','幅（%）'][i]} min={key==='width'?1:0} max={100} value={pos[key]} change={v=>change(d=>{if(v===undefined)return;if(device==='pc')d.position[key]=v;else{d.devices??={};(d.devices[device]??={})[key]=v}})}/>)}
 <Num label="回転（度）" min={-180} max={180} value={item.rotation} change={v=>change(d=>{d.rotation=v??0})}/>
 <Num label="不透明度" min={0} max={1} step={.05} value={item.opacity} change={v=>change(d=>{d.opacity=v??1})}/>
 <Toggle label="この端末で表示" value={pos.show!==false} change={v=>change(d=>{d.devices??={};(d.devices[device]??={}).show=v})}/>
 <Toggle label="ブロックより前に置く" value={item.front} change={v=>change(d=>{d.front=v})}/>
 <Toggle label="ゆっくり浮遊" value={item.float} change={v=>change(d=>{d.float=v})}/>
 <button className="sub-button danger" onClick={()=>update(s=>{s.decorations=s.decorations?.filter(d=>d.id!==item.id)})}>飾りを削除</button></>}
 </>
}
export function SiteControls({site,media}:{site:Site;media:Media}){
 const settings=site.settings
 const update=(fn:(settings:Settings)=>void)=>useStudio.getState().change(site=>fn(site.settings??={}))
 const menu=(fn:(menu:NonNullable<Settings['menu']>)=>void)=>update(s=>fn(s.menu??={}))
 const rec=(fn:(value:NonNullable<Settings['recruitment']>)=>void)=>update(s=>fn(s.recruitment??={}))
 const links=settings?.menu?.items??[['profile','プロフィール'],['recruit','募集要項'],['apply','応募方法']].filter(([id])=>site.pages.some(p=>p.slug===''&&p.sections.some(s=>s.anchor===id))).map(([id,label])=>({label,href:'/#'+id}))
 return <div className="site-controls">
 <details><summary>上部メニュー</summary><div className="group-body">
  <Control label="ロゴ文字"><input value={settings?.menu?.label??site.site.name} onChange={e=>menu(m=>{m.label=e.target.value})}/></Control>
  <AssetField value={settings?.menu?.logo??site.site.favicon} media={media} change={v=>menu(m=>{m.logo=v})}/>
  <Choice label="背景" value={settings?.menu?.background||'solid'} items={{solid:'単色',transparent:'透明'}} change={v=>menu(m=>{m.background=v as 'solid'|'transparent'})}/>
  <Toggle label="下スクロールで隠す" value={settings?.menu?.hide} change={v=>menu(m=>{m.hide=v})}/>
  <Toggle label="募集状況のバッジを表示" value={settings?.menu?.badge} change={v=>menu(m=>{m.badge=v})}/>
  {links.map((link,i)=><div className="property-list-item" key={i}>{(['label','href'] as const).map((key,j)=><Control key={key} label={['項目名','リンク先'][j]}><input value={link[key]} onChange={e=>menu(m=>{m.items=links.map((v,n)=>n===i?{...v,[key]:e.target.value}:v)})}/></Control>)}<button className="sub-button" onClick={()=>menu(m=>{m.items=links.filter((_,n)=>i!==n)})}>項目を削除</button></div>)}
  <button className="sub-button" onClick={()=>menu(m=>{m.items=[...links,{label:'',href:''}]})}>メニュー項目を追加</button>
  {(['label','href'] as const).map((key,i)=><Control key={key} label={['強調ボタンの名前','強調ボタンのリンク先'][i]}><input value={settings?.menu?.action?.[key]||''} onChange={e=>menu(m=>{m.action={label:'',href:'',...m.action,[key]:e.target.value}})}/></Control>)}
 </div></details>
 <details><summary>募集状況</summary><div className="group-body"><Choice label="状態" value={settings?.recruitment?.status||'open'} items={{open:'募集中',pending:'準備中',closed:'締切'}} change={v=>rec(r=>{r.status=v as 'open'|'pending'|'closed'})}/>
 <Control label="締切日時（日本時間）"><input type="datetime-local" value={settings?.recruitment?.deadline||''} onChange={e=>rec(r=>{r.deadline=e.target.value})}/></Control><Toggle label="締切後は応募ボタンを無効化" value={settings?.recruitment?.disable} change={v=>rec(r=>{r.disable=v})}/></div></details>
 <details><summary>アクセス解析</summary><div className="group-body"><Choice label="サービス" value={settings?.analytics?.service||''} items={{'':'使わない',goatcounter:'GoatCounter',cloudflare:'Cloudflare Web Analytics'}} change={v=>update(s=>{s.analytics=v?{service:v as 'goatcounter'|'cloudflare',id:s.analytics?.id||''}:undefined})}/>
 {settings?.analytics&&<Control label="サイトコードまたはトークン"><input value={settings.analytics.id} onChange={e=>update(s=>{if(s.analytics)s.analytics.id=e.target.value})}/></Control>}</div></details>
 </div>
}
export function FontUpload(){
 const [file,setFile]=useState<File>()
 const [name,setName]=useState(''),[license,setLicense]=useState(''),[confirmed,setConfirmed]=useState(false),[status,setStatus]=useState('')
 const [busy,setBusy]=useState(false)
 async function upload(){
  if(!file)return
  setBusy(true)
  try{
   const form=new FormData()
   form.set('file',file)
   for(const [key,value] of Object.entries({kind:'font',name,license,confirmed:String(confirmed)}))form.set(key,value)
   const font=await api<NonNullable<Settings['fonts']>[number]>('upload',form)
   useStudio.getState().change(s=>{const settings=s.settings??={};settings.fonts=[...(settings.fonts||[]).filter(f=>f.name!==font.name),font]})
   setStatus('フォントを追加しました')
  }catch(error){setStatus((error as Error).message)}finally{setBusy(false)}
 }
 return <details className="font-upload"><summary>フォントをアップロード</summary><div className="group-body">
  <Control label="フォントファイル"><input type="file" accept=".ttf,.otf,.woff,.woff2" onChange={e=>{const f=e.target.files?.[0];setFile(f);if(f)setName(f.name.replace(/\.[^.]+$/,''))}}/></Control>
  <Control label="フォント名"><input value={name} onChange={e=>setName(e.target.value)}/></Control><Control label="ライセンスのメモ"><input value={license} onChange={e=>setLicense(e.target.value)}/></Control>
  <Toggle label="Web公開してよいライセンスか確認した" value={confirmed} change={setConfirmed}/>
  <button type="button" className="sub-button" disabled={busy||!file||!name.trim()||!license.trim()||!confirmed} onClick={()=>void upload()}>フォントを追加</button>{status&&<p role="status">{status}</p>}
 </div></details>
}
