import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Box,Check,ChevronDown,Copy,Eye,EyeOff,FileText,FolderOpen,Layers,Monitor,Palette,Plus,Redo2,Save,Settings2,Smartphone,Tablet,Trash2,Undo2,Upload,ArrowUpRight,PanelLeft,PanelRight,Command,X} from 'lucide-react'
import {blocks} from '../blocks'
import {schema,uid,widths,type Block,type Device,type Page,type Site} from '../schema'
import {fontVariant} from '../theme/catalog'
import {fonts,heroFont,tokens} from '../theme'
import {AssetLibrary,MediaDialog,useAssets,type Asset,type Media} from './assets'
import {Canvas,insertSection} from './canvas'
import {icons,sectionNames} from './icons'
import {Inspector} from './inspector'
import {addBlock,api,currentPage,editBlock,editPage,editSection,pasteBlock,removeBlock,reorderBlock,useStudio} from './store'
import '../runtime/site.css'
import '../runtime/recruitment.css'
import './studio.css'
const modes=[['pc','PC',Monitor],['tablet','タブレット',Tablet],['sp','スマホ',Smartphone]] as const
const draftKey='rufu-studio-draft-v1'
const parts=Object.keys(blocks) as Block['type'][]
type Draft={time:number;value:Site}

function Sidebar({page,device,media}:{page:Page;device:Device;media:Media}){
 const [tab,setTab]=useState('parts')
 const [expanded,setExpanded]=useState<Record<string,boolean>>({})
 const active=useStudio(s=>s.selection)
 function targetSection(){return active&&'section' in active?page.sections.find(s=>s.id===active.section)||page.sections[0]:page.sections[0]}
 function append(type:Block['type']){
  const section=targetSection()
  if(section){addBlock(section.id,type);return}
  insertSection(0,'empty')
  const selection=useStudio.getState().selection
  if(selection?.kind==='section')addBlock(selection.section,type)
 }
 function pick(a:Asset){
  const section=targetSection()
  if(!section)return
  if(active?.kind==='block'&&a.type==='image'&&section.blocks.find(b=>b.id===active.block)?.type==='image'){editBlock(section.id,active.block,b=>{b.props.src=a.src});return}
  if(a.type==='video'&&a.video&&active?.kind==='block'&&section.blocks.find(b=>b.id===active.block)?.type==='video'){editBlock(section.id,active.block,b=>Object.assign(b.props,a.video));return}
  if(a.type==='video'&&a.video){editSection(section.id,s=>{s.background={...s.background,type:'video',video:a.video}});return}
  append('image')
  const selection=useStudio.getState().selection
  if(selection?.kind==='block')editBlock(selection.section,selection.block,b=>{b.props.src=a.src})
 }
 function tree(showChildren:boolean){
  return <div className="structure-tree">{page.sections.map((s,i)=>{
   const selected=active&&'section' in active&&active.section===s.id
   const open=expanded[s.id]??(i===0)
   return <div className="structure-node" key={s.id}>
    <div className={`tree-row ${selected?'active':''}`} draggable onDragStart={e=>e.dataTransfer.setData('application/rufu-section',s.id)} onDragOver={e=>e.preventDefault()} onDrop={e=>{
     const from=e.dataTransfer.getData('application/rufu-section')
     if(from&&from!==s.id)editPage(p=>{const index=p.sections.findIndex(v=>v.id===from);if(index>=0)p.sections.splice(i,0,...p.sections.splice(index,1))})
    }}>
     <button className="tree-expand" title="ブロックを表示" onClick={()=>{setExpanded(v=>({...v,[s.id]:!open}));if(!showChildren)setTab('tree')}}><ChevronDown size={13} className={open&&showChildren?'':'collapsed'}/></button>
     <button className="tree-name" onClick={()=>{useStudio.setState({selection:{kind:'section',section:s.id}});document.querySelectorAll('.canvas-section-wrap')[i]?.scrollIntoView({block:'nearest',behavior:'smooth'})}}><Layers size={14}/><span>{sectionNames[s.anchor]||s.anchor||'セクション'}</span></button>
     <button className="tree-eye" aria-label={s.visible[device]?'セクションを非表示':'セクションを表示'} onClick={()=>editSection(s.id,v=>{v.visible[device]=!v.visible[device]})}>{s.visible[device]?<Eye size={14}/>:<EyeOff size={14}/>}</button>
    </div>
    {showChildren&&open&&s.blocks.map(b=>{const Icon=icons[b.type];return <div key={b.id} draggable onDragStart={e=>e.dataTransfer.setData('application/rufu-tree-block',b.id)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.stopPropagation();reorderBlock(s.id,e.dataTransfer.getData('application/rufu-tree-block'),b.id)}} className={`tree-row tree-block ${active?.kind==='block'&&active.block===b.id?'active':''}`}><button className="tree-name" onClick={()=>useStudio.setState({selection:{kind:'block',section:s.id,block:b.id}})}><Icon size={13}/><span>{b.props.text||b.props.label||blocks[b.type].label}</span></button><button className="tree-eye" aria-label={b.visible[device]?'ブロックを非表示':'ブロックを表示'} onClick={()=>editBlock(s.id,b.id,v=>{v.visible[device]=!v.visible[device]})}>{b.visible[device]?<Eye size={13}/>:<EyeOff size={13}/>}</button></div>})}
   </div>
  })}</div>
 }
 return <aside className="studio-sidebar">
  <div className="pane-heading"><Box size={16}/><h2>サイト編集</h2></div>
  <div className="sidebar-tabs">{[['parts','パーツ',Plus],['tree','構成',Layers],['assets','素材',FolderOpen]].map(([key,label,Icon])=>{const Glyph=Icon as typeof Plus;return <button key={key as string} className={tab===key?'active':''} onClick={()=>setTab(key as string)}><Glyph size={14}/>{label as string}</button>})}</div>
  <div className="sidebar-scroll">{tab==='parts'?<><div className="part-heading"><strong>ブロックを追加</strong><span>クリックまたはドラッグ</span></div><div className="part-grid">{parts.map(type=>{const Icon=icons[type];return <button key={type} className="part-card" draggable onDragStart={e=>{e.dataTransfer.setData('application/rufu-block',type);e.dataTransfer.setData('text/plain',type);e.dataTransfer.effectAllowed='copy'}} onClick={()=>append(type)}><Icon size={18} strokeWidth={1.65}/><span>{blocks[type].label}</span></button>})}</div><div className="part-heading structure-heading"><strong>ページ構成</strong><span>{page.sections.length} セクション</span></div>{tree(false)}</>:tab==='tree'?<><div className="part-heading"><strong>ページ構成</strong><span>{page.sections.length} セクション</span></div>{tree(true)}<button className="sub-button tree-add" onClick={()=>insertSection(page.sections.length,'empty')}><Plus size={14}/>セクション追加</button></>:<AssetLibrary media={media} pick={pick}/>}</div>
  <div className="sidebar-bottom"><button onClick={()=>useStudio.setState({selection:{kind:'page'}})}><Settings2 size={15}/>ページ設定</button><button onClick={()=>useStudio.setState({selection:{kind:'theme'}})}><Palette size={15}/>テーマ</button></div>
 </aside>
}
function App(){
 const {site,pageId,device,selection,saved,past,future,undo,redo}=useStudio()
 const [message,setMessage]=useState('')
 const [busy,setBusy]=useState(false)
 const [publishing,setPublishing]=useState(false)
 const [publishResult,setPublishResult]=useState<{url:string;actions:string}|null>(null)
 const [menu,setMenu]=useState(false)
 const [mobilePanel,setMobilePanel]=useState<'left'|'right'|null>(null)
 const [draft,setDraft]=useState<Draft|null>(null)
 const [original,setOriginal]=useState<Site|null>(null)
 const [draftReady,setDraftReady]=useState(false)
 const clip=useRef<Block|null>(null)
 const media=useAssets()
 const page=site?currentPage(site,pageId):null
 const dirty=!!site&&JSON.stringify(site)!==saved
 const [previewUrl,setPreviewUrl]=useState('')
 const [previewDevice,setPreviewDevice]=useState<Device>('pc')
 const [previewBusy,setPreviewBusy]=useState(false)
 const previewDialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  if(previewUrl&&!previewDialog.current?.open)previewDialog.current?.showModal()
 },[previewUrl])
 useEffect(()=>{
  api<{value:Site;mtime:number}>('site').then(({value,mtime})=>{
   const state=useStudio.getState()
   state.load(value)
   try{
    const data=JSON.parse(localStorage.getItem(draftKey)||'null') as Draft|null
    if(data&&data.time>mtime){const migrated=schema.safeParse(data.value);if(migrated.success&&JSON.stringify(migrated.data)!==JSON.stringify(value)){setOriginal(value);setDraft({...data,value:migrated.data});return}}
   }catch{}
   setDraftReady(true)
  }).catch(e=>setMessage(e.message))
 },[])
 useEffect(()=>{
  if(!site||!draftReady)return
  if(!dirty){localStorage.removeItem(draftKey);return}
  const timeout=setTimeout(()=>localStorage.setItem(draftKey,JSON.stringify({time:Date.now(),value:site})),2000)
  return ()=>clearTimeout(timeout)
 },[site,dirty,draftReady])
 useEffect(()=>{
  if(!site)return
  const t=tokens(site.theme)
  const selected=new Set([t.heading,t.body,heroFont(site.theme),...site.pages.flatMap(p=>p.sections.flatMap(s=>s.blocks.map(b=>b.typography?.font||'')))])
  const style=document.createElement('style')
  const weights=site.pages.flatMap(p=>p.sections.flatMap(s=>s.blocks.map(b=>b.typography?.weight||400)))
  const bundled=[...selected].filter(f=>fonts.includes(f)).flatMap(f=>[...new Set([400,700,...weights].map(w=>fontVariant(f,w).weight))].map(w=>`@font-face{font-family:"${f}";font-weight:${w};font-display:swap;src:url("/editor-font?name=${encodeURIComponent(f)}&weight=${w}")}`))
  const custom=(site.settings?.fonts||[]).map(f=>`@font-face{font-family:"${f.name}";font-display:swap;src:url("/${f.src}")}`)
  style.textContent=[...bundled,...custom].join('')
  document.head.append(style)
  const link=style
  return()=>link.remove()
 },[site?.theme.preset,site?.theme.overrides.heading,site?.theme.overrides.body,JSON.stringify(site?.settings?.fonts),JSON.stringify(site?.pages.flatMap(p=>p.sections.flatMap(s=>s.blocks.map(b=>[b.typography?.font,b.typography?.weight]).filter(([f,w])=>f||w))))])
 async function save(){
  const value=useStudio.getState().site
  if(!value)return false
  try{
   setBusy(true)
   const next=await api<{value:Site}>('save',value)
   const state=useStudio.getState()
   useStudio.setState({saved:JSON.stringify(next.value),...(state.site===value?{site:next.value}:{})})
   setMessage('保存しました')
   return true
  }catch(e){setMessage((e as Error).message);return false}finally{setBusy(false)}
 }
 async function preview(){
  const before=useStudio.getState()
  if(!before.site||previewBusy)return
  setPreviewBusy(true)
  try{
   if(JSON.stringify(before.site)===before.saved){
    const {value}=await api<{value:Site}>('site')
    const current=useStudio.getState()
    const next=JSON.stringify(value)
    if(current.site===before.site&&next!==before.saved){
     const nextPage=currentPage(value,current.pageId)
     const selection=current.selection
     const section=selection&&'section' in selection?nextPage.sections.find(item=>item.id===selection.section):undefined
     const validSelection=!selection||!('section' in selection)||section&&(selection.kind!=='block'||section.blocks.some(block=>block.id===selection.block))
     useStudio.setState({site:value,saved:next,pageId:nextPage.id,selection:validSelection?selection:null,past:[],future:[]})
    }
   }
   const current=useStudio.getState()
   if(!current.site)return
   const result=await api<{url:string}>('preview',{value:current.site,page:currentPage(current.site,current.pageId).id})
   setPreviewDevice(current.device)
   setPreviewUrl(result.url)
  }catch(e){setMessage((e as Error).message)}finally{setPreviewBusy(false)}
 }
 async function publish(){
  if(!window.confirm('現在の内容を保存してGitHub Pagesに公開しますか？'))return
  setPublishResult(null)
  setPublishing(true)
  try{
   if(!await save())return
   setMessage('公開準備中です。GitHubのログイン画面が開いたら、認証を完了してください。')
   const result=await api<{message:string;url:string;actions:string}>('publish',{})
   setPublishResult(result)
   setMessage(result.message)
  }catch(e){setMessage((e as Error).message)}finally{setPublishing(false)}
 }
 useEffect(()=>{
  const onKey=(e:KeyboardEvent)=>{
   const control=e.ctrlKey||e.metaKey
   const key=e.key.toLowerCase()
   if(control&&key==='s'){e.preventDefault();(document.activeElement as HTMLElement)?.blur();void save();return}
   if(key==='escape'){(document.activeElement as HTMLElement)?.blur();useStudio.setState({selection:null});return}
   if((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]'))return
   const state=useStudio.getState()
   if(!state.site)return
   if(control&&key==='z'){e.preventDefault();if(e.shiftKey)state.redo();else state.undo();return}
   if(control&&key==='y'){e.preventDefault();state.redo();return}
   const p=currentPage(state.site,state.pageId)
   const selection=state.selection
   const s=selection&&'section' in selection?p.sections.find(v=>v.id===selection.section):p.sections[0]
   const b=selection?.kind==='block'?s?.blocks.find(v=>v.id===selection.block):undefined
   if(!s)return
   if(control&&key==='v'&&clip.current){e.preventDefault();pasteBlock(s.id,clip.current)}
   if(!b)return
   if(control&&key==='c'){e.preventDefault();clip.current=structuredClone(b)}
   if(control&&key==='d'){e.preventDefault();pasteBlock(s.id,b)}
   if(key==='delete'){e.preventDefault();removeBlock(s.id,b.id)}
  }
  window.addEventListener('keydown',onKey)
  return()=>window.removeEventListener('keydown',onKey)
 },[])
 function pageAction(action:'new'|'duplicate'|'delete'){
  if(!site||!page)return
  setMenu(false)
  if(action==='delete'){
   if(!page.slug){setMessage('トップページは削除できません');return}
   if(!window.confirm('このページを削除しますか？'))return
   useStudio.getState().change(s=>{s.pages=s.pages.filter(p=>p.id!==page.id)})
   useStudio.setState({pageId:site.pages[0].id,selection:{kind:'page'}})
   return
  }
  const id=uid('page')
  const root=action==='duplicate'?(page.slug||'home')+'-copy':'page'
  let slug=root,n=2
  while(site.pages.some(p=>p.slug===slug))slug=root+'-'+n++
  const newPage:Page=action==='duplicate'?{...structuredClone(page),id,slug,title:page.title+' のコピー'}:{id,slug,title:'新しいページ',seo:{description:'',ogImage:'assets/ogp-home.png',noindex:false},sections:[]}
  useStudio.getState().change(s=>s.pages.push(newPage))
  useStudio.setState({pageId:id,selection:{kind:'page'}})
 }
 if(!site||!page)return <div className="studio-loading"><img src="/assets/favicon.png" alt=""/><span>{message||'スタジオを読み込み中…'}</span></div>
 return <div className={`studio ${mobilePanel?'panel-'+mobilePanel:''}`}>
  <header className="studio-header">
   <div className="studio-logo"><img src="/assets/favicon.png" alt="" width="34" height="34"/><div><strong>るふ スタジオ</strong><small>サイトビルダー</small></div></div>
   <div className="header-page">
    <FileText size={15}/><select aria-label="ページを切り替え" value={page.id} onChange={e=>useStudio.setState({pageId:e.target.value,selection:{kind:'page'}})}>{site.pages.map(p=><option key={p.id} value={p.id}>{p.slug?p.title:'トップページ'}</option>)}</select>
    <button className="icon-button" aria-label="ページ操作" aria-expanded={menu} onClick={()=>setMenu(v=>!v)}><Plus size={16}/></button>
    {menu&&<div className="page-menu"><button onClick={()=>pageAction('new')}><Plus size={14}/>ページを追加</button><button onClick={()=>pageAction('duplicate')}><Copy size={14}/>ページを複製</button><button onClick={()=>pageAction('delete')}><Trash2 size={14}/>ページを削除</button><button onClick={()=>{setMenu(false);useStudio.setState({selection:{kind:'page'}})}}><Settings2 size={14}/>ページ設定</button></div>}
   </div>
   <div className="header-tools"><button className="icon-button" title="元に戻す (Ctrl+Z)" aria-label="元に戻す" disabled={!past.length} onClick={undo}><Undo2 size={17}/></button><button className="icon-button" title="やり直す (Ctrl+Shift+Z)" aria-label="やり直す" disabled={!future.length} onClick={redo}><Redo2 size={17}/></button></div>
   <div className="device-switch" aria-label="編集する端末">{modes.map(([id,label,Icon])=><button key={id} aria-label={label} aria-pressed={device===id} className={device===id?'active':''} onClick={()=>useStudio.setState({device:id})}><Icon size={16}/><span>{label}</span></button>)}</div>
   <div className="header-actions"><button className="icon-button mobile-open" aria-label="パーツを開く" onClick={()=>setMobilePanel(v=>v==='left'?null:'left')}><PanelLeft size={17}/></button><button className="icon-button mobile-open" aria-label="設定を開く" onClick={()=>setMobilePanel(v=>v==='right'?null:'right')}><PanelRight size={17}/></button><button className="secondary-button" aria-label="プレビュー" disabled={previewBusy} onClick={()=>void preview()}><Eye size={16}/><span>プレビュー</span></button><button className="secondary-button save-button" disabled={busy||publishing} onClick={()=>void save()}><Save size={15}/><span>保存</span></button><button className="primary-button" disabled={busy||publishing} onClick={()=>void publish()}><Upload size={15}/><span>{publishing?'公開中…':'公開'}</span></button></div>
  </header>
  <div className="studio-body"><Sidebar page={page} device={device} media={media}/><Canvas key={page.id} site={site} page={page} device={device} media={media}/><Inspector site={site} page={page} device={device} media={media}/></div>
  <footer className="studio-status"><span className={dirty?'status-dot dirty':'status-dot'}/><strong>{dirty?'未保存の変更あり':'保存済み'}</strong><span className="status-divider"/><span>{page.sections.length} セクション</span><span>{page.sections.reduce((n,s)=>n+s.blocks.length,0)} ブロック</span><span className="status-spacer"/><span><Command size={13}/> Ctrl+S で保存</span><a href="/README.md" target="_blank" rel="noreferrer">使い方 <ArrowUpRight size={12}/></a></footer>
  {(message||media.error)&&<div className="toast" role="status"><Check size={16}/><div>{message||media.error}{publishResult&&<div className="publish-links"><a href={publishResult.actions} target="_blank" rel="noreferrer">公開状況</a><a href={publishResult.url} target="_blank" rel="noreferrer">公開サイト</a></div>}</div>{message&&<button aria-label="通知を閉じる" onClick={()=>{setMessage('');setPublishResult(null)}}>×</button>}</div>}
  <MediaDialog media={media}/>
  {previewUrl&&<dialog className="studio-site-preview" ref={previewDialog} aria-label="公開プレビュー" onClose={()=>setPreviewUrl('')}>
   <header>
    <strong>公開プレビュー</strong>
    <div className="device-switch" aria-label="プレビューの端末幅">{modes.map(([id,label,Icon])=><button key={id} type="button" aria-label={label} aria-pressed={previewDevice===id} className={previewDevice===id?'active':''} onClick={()=>setPreviewDevice(id)}><Icon size={16}/><span>{label}</span></button>)}</div>
    <button className="icon-button" type="button" aria-label="プレビューを閉じる" onClick={()=>previewDialog.current?.close()}><X size={18}/></button>
   </header>
   <div className="studio-site-preview-viewport"><iframe src={previewUrl} title="公開時のページ" style={{width:widths[previewDevice]}}/></div>
  </dialog>}
  {draft&&<div className="dialog-backdrop"><div className="dialog-card" role="dialog" aria-label="下書きの復元"><h2>下書きを復元しますか？</h2><p>保存ファイルより新しい下書きが見つかりました。</p><div className="dialog-actions"><button className="secondary-button" onClick={()=>{localStorage.removeItem(draftKey);setDraft(null);setDraftReady(true)}}>ファイルを開く</button><button className="primary-button" onClick={()=>{useStudio.getState().load(draft.value,original||draft.value);setDraft(null);setDraftReady(true)}}>下書きを復元</button></div></div></div>}
 </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
