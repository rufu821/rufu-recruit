import {useEffect,useRef,useState,type ReactNode} from 'react'
import {ChevronDown,Layers,Monitor,Plus,Settings2,Smartphone,Tablet,Trash2,X} from 'lucide-react'
import {OgMaker} from './og-maker'
import {DecorationControls,MotionControls,SiteControls,TextControls} from './extensions'
import {blocks} from '../blocks'
import type {Field} from '../blocks/shared'
import {compactSection,devices,type Block,type Device,type Page,type Section,type Site} from '../schema'
import {parseYouTube} from '../schema/youtube'
import {fonts,presets,tokens} from '../theme'
import {AssetField,OgCrop,type Media} from './assets'
import {icons,sectionNames} from './icons'
import {Rich} from './inline'
import {api,editBlock,editPage,editSection,useStudio} from './store'

const optionLabels:Record<string,string>={left:'左',center:'中央',right:'右',cover:'全面に切り抜く',contain:'全体を収める',auto:'画像に合わせる',wide:'横長でコンパクト',original:'縦長のまま'}
const labels={pc:'PC',tablet:'タブレット',sp:'スマホ'}
const deviceIcons={pc:Monitor,tablet:Tablet,sp:Smartphone}
export const deviceName=(d:Device)=>labels[d]
export function Input({label,children}:{label:string;children:ReactNode}){return <label className="inspector-field"><span>{label}</span>{children}</label>}
function Group({name,children,initial=true}:{name:string;children:ReactNode;initial?:boolean}){
 const [open,setOpen]=useState(initial)
 return <div className="property-group"><button className="group-title" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{name}<ChevronDown size={15} className={open?'':'closed'}/></button>{open&&<div className="group-body">{children}</div>}</div>
}
function DeviceFlags({value,change}:{value:Record<Device,boolean>;change:(device:Device,value:boolean)=>void}){
 return <div className="device-flags">{devices.map(d=>{const Icon=deviceIcons[d];return <button key={d} className={value[d]?'active':''} aria-pressed={value[d]} onClick={()=>change(d,!value[d])}><Icon size={15}/>{labels[d]}</button>})}</div>
}
function Color({value,onChange}:{value:string;onChange:(v:string)=>void}){
 return <div className="color-field"><input type="color" value={/^#[\da-f]{6}$/i.test(value)?value:'#1a1a1a'} onChange={e=>onChange(e.target.value)} aria-label="色を選ぶ"/><input value={value} placeholder="#000000" onChange={e=>onChange(e.target.value)}/></div>
}
type YouTubeCard={url?:string;title?:string;thumbnail?:string;customThumbnail?:string;blocked?:boolean;status?:number}
function YouTubeFields({value,edit,media}:{value:YouTubeCard[];edit:(update:(items:YouTubeCard[])=>YouTubeCard[])=>void;media:Media}){
 const [urls,setUrls]=useState(value.map(v=>v.url).join('\n'))
 const [status,setStatus]=useState('')
 const revision=useRef(0)
 async function update(){
  const inputs=[...new Set(urls.split(/\r?\n/).map(v=>v.trim()).filter(Boolean))]
  const valid=inputs.map(parseYouTube).filter(video=>video!==null)
  if(inputs.length!==valid.length){setStatus('YouTubeの動画URLを1行に1つ入力してください。');return}
  const request=++revision.current
  const cards=valid.map(({url})=>value.find(item=>item.url===url)??{url})
  edit(()=>cards)
  setStatus('動画情報を取得中…')
  const info=await Promise.all(valid.map(({url})=>api<YouTubeCard>('youtube',{url}).catch(()=>null)))
  if(request!==revision.current)return
  const byUrl=new Map(valid.map(({url},index)=>[url,info[index]]))
  edit(items=>items.map(item=>{
   const metadata=item.url&&byUrl.get(item.url)
   if(!metadata)return item
   return {...item,...metadata,url:item.url,title:metadata.title||item.title,customThumbnail:item.customThumbnail}
  }))
  setStatus(info.some(item=>item?.blocked)?'埋め込みできない動画はYouTubeへのリンクで表示します。':info.some(item=>!item?.title)?'URLを反映しました。一部のタイトルは取得できませんでした。':'動画情報を更新しました')
 }
 return <div className="youtube-fields">
  <textarea aria-label="YouTube URL" placeholder="https://youtu.be/…（1行に1つ）" rows={3} value={urls} onChange={e=>{revision.current++;setUrls(e.target.value);setStatus('')}} onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();void update()}}}/>
  <button className="sub-button" onClick={()=>void update()}>URLを反映</button>
  {status&&<p role="status">{status}</p>}
  {value.map((card,index)=><div className="property-list-item" key={card.url??index} role="group" aria-label={card.title||card.url||`動画 ${index+1}`}>
   <strong>{card.title||card.url}{card.blocked&&'（埋め込み不可）'}</strong>
   <span className="field-title">サムネイル</span>
   <AssetField value={card.customThumbnail||''} emptyLabel="YouTubeのサムネを使う" change={src=>edit(items=>items.map(item=>item.url===card.url?{...item,customThumbnail:src}:item))} media={media}/>
  </div>)}
 </div>
}
export function FieldInput({def,value,onChange,media}:{def:Field;value:any;onChange:(v:any)=>void;media:Media}){
 if(def.type==='list'){
  const items:any[]=Array.isArray(value)?value:[]
  return <div className="property-list">{items.map((item,i)=><div key={i} className="property-list-item"><div><b>{def.label} {i+1}</b><button aria-label="項目を削除" onClick={()=>onChange(items.filter((_,n)=>n!==i))}><X size={13}/></button></div>{def.fields?.map(f=><FieldInput key={f.key} def={f} value={item[f.key]} media={media} onChange={v=>onChange(items.map((old,n)=>n===i?{...old,[f.key]:v}:old))}/>)}</div>)}<button className="sub-button" onClick={()=>onChange([...items,Object.fromEntries((def.fields||[]).map(f=>[f.key,f.options?.[0]??'']))])}><Plus size={13}/>{def.label}を追加</button></div>
 }
 if(def.type==='rich')return <Rich value={value||''} onChange={onChange}/>
 if(def.type==='boolean')return <Input label={def.label}><input type="checkbox" checked={value??false} onChange={e=>onChange(e.target.checked)}/></Input>
 if(def.type==='signed')return <Input label={def.label}><input type="number" min={-5} max={5} value={value??0} onChange={e=>onChange(Math.max(-5,Math.min(5,Number(e.target.value))))}/></Input>
 if(def.type==='asset')return <Input label={def.label}><AssetField value={value||''} change={onChange} media={media}/></Input>
 return <Input label={def.label}>{def.type==='select'?<select value={value??''} onChange={e=>onChange(e.target.value)}>{def.options?.map(v=><option key={v} value={v}>{optionLabels[v]||v}</option>)}</select>:def.type==='textarea'?<textarea rows={3} value={value??''} onChange={e=>onChange(e.target.value)}/>:def.type==='color'?<Color value={value??''} onChange={onChange}/>:<input type={def.type==='number'?'number':'text'} min={def.type==='number'?0:undefined} max={def.type==='number'?10000:undefined} value={value??''} placeholder={def.type==='link'?'https:// または #アンカー':undefined} onChange={e=>onChange(def.type==='number'?Math.max(0,Number(e.target.value)):e.target.value)}/>}</Input>
}
export function BlockFields({section,block,media}:{section:string;block:Block;media:Media}){
 const edit=(fn:(value:Block)=>void)=>editBlock(section,block.id,fn)
 return blocks[block.type].fields.map(def=>def.type==='movie'
  ?<AssetField key={def.key} kind="video" movie value={block.props.mp4} media={media} change={value=>{if(!value)edit(b=>{b.props.mp4='';b.props.webm=''})}} onVideo={asset=>{if(asset.video)edit(b=>Object.assign(b.props,asset.video))}}/>
  :def.type==='youtube'
  ?<YouTubeFields key={block.id} value={block.props[def.key]||[]} media={media} edit={update=>edit(b=>{b.props[def.key]=update(b.props[def.key]||[])})}/>
  :<FieldInput key={def.key} def={def} value={block.props[def.key]} onChange={value=>edit(b=>{b.props[def.key]=value})} media={media}/>)
}
function SectionProperties({section,device,media}:{section:Section;device:Device;media:Media}){
 const edit=(fn:(s:Section)=>void)=>editSection(section.id,fn)
 const bg=section.background
 const types={none:'なし',color:'単色',gradient:'グラデーション',image:'画像',video:'動画'}
 return <>
  <Group name="基本設定">
   <Input label="アンカーID"><div className="prefix-field"><span>#</span><input value={section.anchor} onChange={e=>edit(s=>{s.anchor=e.target.value})}/></div></Input>
   <Input label="折りたたみボタンのラベル"><input maxLength={80} value={section.disclosure??''} placeholder="制作物はこちら" onChange={e=>edit(s=>{s.disclosure=e.target.value||undefined})}/></Input>
   <Input label="コンテンツ幅"><select value={section.width} onChange={e=>edit(s=>{s.width=e.target.value as Section['width']})}><option value="contained">標準</option><option value="wide">ワイド</option><option value="full">全幅</option></select></Input>
   <div className="switch-row">画面いっぱいに表示<button className={`toggle ${section.fullHeight?'on':''}`} role="switch" aria-label="画面いっぱいに表示" aria-checked={section.fullHeight} onClick={()=>edit(s=>{s.fullHeight=!s.fullHeight})}/></div>
   <div className="split-fields"><Input label="上下の余白"><div className="suffix-field"><input type="number" min={0} value={section.padding[device]} onChange={e=>edit(s=>{s.padding[device]=Math.max(0,Number(e.target.value))})}/><span>px</span></div></Input><Input label="ブロック間隔"><div className="suffix-field"><input type="number" min={0} value={section.gap[device]} onChange={e=>edit(s=>{s.gap[device]=Math.max(0,Number(e.target.value))})}/><span>px</span></div></Input></div>
   <label className="switch-row">ブロック間の空白を詰める<input type="checkbox" checked={compactSection(section)} onChange={e=>edit(s=>{s.compact=e.target.checked})}/></label>
  </Group>
  <Group name="背景">
   <Input label="背景の種類"><select value={bg.type} onChange={e=>edit(s=>{s.background.type=e.target.value as Section['background']['type']})}>{Object.entries(types).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Input>
   {bg.type!=='none'&&<Input label="背景色"><Color value={bg.color||'#242c1e'} onChange={v=>edit(s=>{s.background.color=v})}/></Input>}
   {bg.type==='gradient'&&<Input label="グラデーション"><input value={bg.gradient||''} placeholder="linear-gradient(…)" onChange={e=>edit(s=>{s.background.gradient=e.target.value})}/></Input>}
   {bg.type==='image'&&<Input label="背景画像"><AssetField value={bg.image||''} media={media} change={v=>edit(s=>{s.background.image=v})}/></Input>}
   {bg.type==='video'&&<><Input label="動画ソース"><AssetField kind="video" value={bg.video?.mp4||''} media={media} change={v=>{if(!v)edit(s=>{s.background.video={mp4:'',webm:'',poster:bg.video?.poster||''}})}} onVideo={a=>{if(a.video)edit(s=>{s.background.video=a.video})}}/></Input><Input label="ポスター画像"><AssetField media={media} value={bg.video?.poster||''} change={v=>edit(s=>{s.background.video={mp4:'',webm:'',...s.background.video,poster:v}})}/></Input><div className="switch-row">スマホで動画を再生<button className={`toggle ${bg.videoOnMobile?'on':''}`} role="switch" aria-label="スマホで動画を再生" aria-checked={!!bg.videoOnMobile} onClick={()=>edit(s=>{s.background.videoOnMobile=!bg.videoOnMobile})}/></div></>}
   {bg.type!=='none'&&<><Input label="オーバーレイ色"><Color value={bg.overlay?.color||'#10150e'} onChange={v=>edit(s=>{s.background.overlay={color:v,opacity:bg.overlay?.opacity??.38}})}/></Input><Input label={`オーバーレイ濃度 ${Math.round((bg.overlay?.opacity||0)*100)}%`}><input type="range" min="0" max="1" step=".01" value={bg.overlay?.opacity||0} onChange={e=>edit(s=>{s.background.overlay={color:bg.overlay?.color||'#10150e',opacity:Number(e.target.value)}})}/></Input></>}
  </Group>
  <Group name="飾りレイヤー" initial={false}><DecorationControls section={section} device={device} media={media} update={edit}/></Group>
  <Group name="端末とレイアウト"><DeviceFlags value={section.visible} change={(d,v)=>edit(s=>{s.visible[d]=v})}/>{device!=='pc'&&<><p className="field-note">{section.layoutCustomized[device]?'端末別に調整済み':'PCから自動生成'}</p><button className="sub-button" onClick={()=>edit(s=>{s.layoutCustomized[device]=false;s.layouts[device]=[]})}>PCレイアウトから作り直す</button></>}</Group>
  <Group name="セクション操作" initial={false}><button className="sub-button danger" onClick={()=>{if(window.confirm('このセクションを削除しますか？')){editPage(p=>{p.sections=p.sections.filter(s=>s.id!==section.id)});useStudio.setState({selection:null})}}}><Trash2 size={15}/>セクションを削除</button></Group>
 </>
}
function BlockProperties({block,section,media,site}:{block:Block;section:Section;media:Media;site:Site}){
 const [tab,setTab]=useState('content')
 useEffect(()=>{const open=()=>setTab('style');window.addEventListener('rufu-style',open);return()=>window.removeEventListener('rufu-style',open)},[])
 const edit=(fn:(b:Block)=>void)=>editBlock(section.id,block.id,fn)
 const common:Field[]=[{key:'align',label:'揃え',type:'select',options:['left','center','right']},{key:'bg',label:'背景色',type:'color'},{key:'radius',label:'角丸',type:'number'},{key:'padding',label:'内側余白',type:'number'},{key:'shadow',label:'影',type:'select',options:['なし','弱','強']},{key:'border',label:'枠線の色',type:'color'}]
 return <><div className="inspector-tabs"><button className={tab==='content'?'active':''} onClick={()=>setTab('content')}>内容</button><button className={tab==='style'?'active':''} onClick={()=>setTab('style')}>スタイル</button></div>
  {tab==='content'?<Group name="ブロック設定"><BlockFields block={block} section={section.id} media={media}/></Group>:<Group name="共通スタイル">{common.map(def=><FieldInput key={def.key} def={def} value={block.style[def.key as keyof Block['style']]} onChange={v=>edit(b=>Object.assign(b.style,{[def.key]:v}))} media={media}/>)}</Group>}
  <Group name="文字" initial={false}><TextControls value={block.typography} site={site} phraseDefault={['heading','button'].includes(block.type)} change={v=>edit(b=>{b.typography=v})}/></Group>
  <Group name="動き" initial={false}><MotionControls block={block} change={v=>edit(b=>{b.effect=v})}/></Group>
  <Group name="端末ごとの表示"><DeviceFlags value={block.visible} change={(d,v)=>edit(b=>{b.visible[d]=v})}/></Group></>
}
function PageProperties({page,media,site}:{page:Page;media:Media;site:Site}){
 return <Group name="ページと検索設定">
  <Input label="タイトル"><input value={page.title} onChange={e=>editPage(p=>{p.title=e.target.value})}/></Input>
  <Input label="スラッグ"><input value={page.slug} placeholder="トップページ" onChange={e=>editPage(p=>{p.slug=e.target.value})}/></Input>
  <Input label="説明文"><textarea rows={4} value={page.seo.description} onChange={e=>editPage(p=>{p.seo.description=e.target.value})}/></Input>
  <Input label="検索結果に表示しない"><input type="checkbox" checked={page.seo.noindex} onChange={e=>editPage(p=>{p.seo.noindex=e.target.checked})}/></Input>
  <div className="field-title">OGP画像</div><OgCrop value={page.seo.ogImage} media={media} change={v=>editPage(p=>{p.seo.ogImage=v})}/>
   <OgMaker page={page} site={site} media={media} onSave={v=>editPage(p=>{p.seo.ogImage=v})}/>
 </Group>
}
function ThemeProperties({site}:{site:Site}){
 const t=tokens(site.theme)
 const modify=useStudio.getState().change
 const presetLabels={block:'ブロック',prank:'ドッキリ',simple:'シンプル'}
 const colors={bg:'背景',surface:'面',ink:'文字',muted:'サブ文字',accent:'アクセント',accent2:'アクセント2',border:'枠線'}
 const change=(key:string,value:string)=>modify(s=>{s.theme.overrides[key]=value})
 return <><Group name="プリセット"><div className="theme-presets">{Object.keys(presets).map(key=><button key={key} className={site.theme.preset===key?'active':''} onClick={()=>modify(s=>{s.theme.preset=key as Site['theme']['preset'];s.theme.mode=key==='simple'?'light':'dark';s.theme.overrides={}})}>{presetLabels[key as keyof typeof presets]}</button>)}</div><Input label="表示モード"><select value={site.theme.mode} onChange={e=>modify(s=>{s.theme.mode=e.target.value as Site['theme']['mode']})}><option value="dark">ダーク</option><option value="light">ライト</option></select></Input></Group><Group name="カラー">{Object.entries(colors).map(([key,label])=><Input key={key} label={label}><Color value={t[key as keyof typeof t]} onChange={v=>change(key,v)}/></Input>)}</Group><Group name="フォントと外観">{[['heading','見出し'],['body','本文']].map(([key,label])=><Input key={key} label={label+'フォント'}><select value={t[key as keyof typeof t]} onChange={e=>change(key,e.target.value)}>{fonts.map(f=><option key={f}>{f}</option>)}</select></Input>)}<Input label="角丸"><input value={t.radius} onChange={e=>change('radius',e.target.value)}/></Input><Input label="影"><input value={t.shadow} onChange={e=>change('shadow',e.target.value)}/></Input></Group></>
}
export function Inspector({site,page,device,media}:{site:Site;page:Page;device:Device;media:Media}){
 const selection=useStudio(s=>s.selection)
 const section=selection&&'section' in selection?page.sections.find(s=>s.id===selection.section):undefined
 const block=selection?.kind==='block'?section?.blocks.find(b=>b.id===selection.block):undefined
 const Icon=block?icons[block.type]:section?Layers:Settings2
 const title=block?blocks[block.type].label:section?sectionNames[section.anchor]||section.anchor||'セクション':selection?.kind==='theme'?'テーマ設定':'ページ設定'
 return <aside className="studio-inspector">
  <div className="pane-heading"><Settings2 size={16}/><h2>設定</h2></div>
  <div className="inspector-target"><span className="target-icon"><Icon size={17}/></span><div><strong>{title}</strong><small>{block?'ブロック':section?'セクション':selection?.kind==='theme'?'サイト全体':'ページ'}</small></div>{section&&<span className="target-index">{String(page.sections.indexOf(section)+1).padStart(2,'0')}</span>}</div>
  <div className="inspector-scroll">{block&&section?<BlockProperties key={block.id} block={block} section={section} media={media} site={site}/>:section?<SectionProperties key={section.id} section={section} device={device} media={media}/>:selection?.kind==='theme'?<><ThemeProperties site={site}/><SiteControls site={site} media={media}/></>:<PageProperties key={page.id} page={page} media={media} site={site}/>}</div>
 </aside>
}
