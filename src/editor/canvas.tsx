import {useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type PointerEvent,type ReactNode} from 'react'
import GridLayout,{noCompactor,type Layout as GridItems} from 'react-grid-layout'
import {createScaledStrategy} from 'react-grid-layout/core'
import {ArrowDown,ArrowUp,Copy,GripVertical,Layers,Pencil,Plus,Sparkles,Trash2,Type,X} from 'lucide-react'
import {DecorationLayer} from '../blocks/decorations'
import {RecruitmentPoster,recruitmentAvatars,recruitmentPoster} from '../blocks/recruitment-poster'
import {createTemplate,templates,TemplateThumbnail} from './templates'
import {Background,BlockContent,blocks} from '../blocks'
import {imagePath,safeLink} from '../blocks/shared'
import {columns,compactSection,fitLayout,getLayout,heightRows,initialBlockSize,mediaBlock,sectionPadding,sectionWidth,uid,widths,type Block,type Device,type Page,type Section,type Site} from '../schema'
import {themeStyle} from '../theme'
import {Inline} from './inline'
import {sectionNames} from './icons'
import {addBlock,editBlock,editPage,editSection,pasteBlock,removeBlock,reorderBlock,saveLayout,useStudio} from './store'
import {BlockFields} from './inspector'
import {MotionControls,TextControls} from './extensions'
import type {Media} from './assets'
import 'react-grid-layout/css/styles.css'
import 'react-resizable/css/styles.css'

export function insertSection(index:number,template:string){
 const site=useStudio.getState().site
 const section=createTemplate(template,site?.theme.preset||'block')
 if(section.anchor&&site?.pages.find(p=>p.id===useStudio.getState().pageId)?.sections.some(s=>s.anchor===section.anchor))section.anchor+='-'+uid('section').slice(-5)
 editPage(p=>p.sections.splice(index,0,section))
 useStudio.setState({selection:{kind:'section',section:section.id}})
}

function AddSection({index,small=false}:{index:number;small?:boolean}){
 const [open,setOpen]=useState(false)
 const theme=useStudio(s=>s.site?.theme.preset||'block')
 const device=useStudio(s=>s.device)
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{if(open&&!dialog.current?.open)dialog.current?.showModal()},[open])
 const add=(id:string)=>{insertSection(index,id);dialog.current?.close()}
 return <div className={small?'insert-section compact':'insert-section'}>
  <button type="button" onClick={()=>setOpen(true)}><Plus size={14}/>セクション追加</button>
  {open&&<dialog className="template-dialog" ref={dialog} onClose={()=>setOpen(false)}><header><h2>セクションテンプレート</h2><button type="button" aria-label="閉じる" onClick={()=>dialog.current?.close()}>×</button></header><div className="template-list">
  {templates.map(template=><button key={template.id} onClick={()=>add(template.id)}><TemplateThumbnail template={template} theme={theme} device={device}/><strong>{template.name}</strong></button>)}
  <button className="template-empty" onClick={()=>add('empty')}><Plus size={22}/>空のセクション</button></div></dialog>}
 </div>
}

function NaturalSize({id,onSize,children}:{id:string;onSize:(id:string,height:number)=>void;children:ReactNode}){
 const node=useRef<HTMLDivElement>(null)
 useLayoutEffect(()=>{
  if(!node.current)return
  const current=node.current
  const observer=new ResizeObserver(entries=>onSize(id,Math.ceil(entries[0].borderBoxSize?.[0]?.blockSize??current.offsetHeight)))
  observer.observe(current)
  return ()=>observer.disconnect()
 },[id,onSize])
 return <div ref={node} className="natural-size">{children}</div>
}
function SectionCanvas({section,device,scale,index,editContent,appearance}:{section:Section;device:Device;scale:number;index:number;editContent:()=>void;appearance?:Page['appearance']}){
 const selection=useStudio(s=>s.selection)
 const [heights,setHeights]=useState<Record<string,number>>({})
 const [inline,setInline]=useState('')
 const onSize=useMemo(()=>((id:string,height:number)=>setHeights(prev=>prev[id]===height?prev:{...prev,[id]:height})),[])
 const selected=selection&&'section' in selection&&selection.section===section.id
 const grid=useRef<HTMLDivElement>(null)
 const [innerWidth,setInnerWidth]=useState(0)
 useLayoutEffect(()=>{
  if(!grid.current)return
  setInnerWidth(grid.current.clientWidth)
  const observer=new ResizeObserver(([e])=>setInnerWidth(e.contentRect.width))
  observer.observe(grid.current)
  return ()=>observer.disconnect()
 },[])
 const gap=section.gap[device]
 const compact=compactSection(section)
 const sourceItems=useMemo(()=>getLayout(section,device),[section,device])
 const items=useMemo(()=>fitLayout(sourceItems,item=>{
  const block=section.blocks.find(b=>b.id===item.i)
  const measured=heights[item.i]===undefined?undefined:heightRows(heights[item.i],gap)
  const auto=block&&mediaBlock(block.type)||compact
  return Math.max(auto&&!item.fixedHeight?1:item.h,measured??(auto?Math.min(3,item.h):item.h))
 },compact),[section,sourceItems,heights,gap,compact])
 const title=sectionNames[section.anchor]||section.anchor||'セクション'
 const saveGrid=(layout:GridItems,resized?:string)=>{
  const updated=layout.flatMap(({i,x,y,w,h})=>{
   const source=sourceItems.find(item=>item.i===i)
   const block=section.blocks.find(b=>b.id===i)
   if(!source||!block)return []
   const fixedHeight=resized===i&&!mediaBlock(block.type)&&h!==items.find(item=>item.i===i)?.h?true:source.fixedHeight
   return [{...source,x,y,w,h:fixedHeight&&resized===i?h:source.h,fixedHeight}]
  })
  saveLayout(section.id,device,updated)
 }
 const select=()=>{setInline('');useStudio.setState({selection:{kind:'section',section:section.id}})}
 const settings=useStudio(s=>s.site?.settings)
 const poster=recruitmentPoster(appearance,section)
 const avatars=poster?recruitmentAvatars(section):undefined
 function moveDecor(id:string,mode:'move'|'size'|'rotate',event:PointerEvent<HTMLElement>){
  event.preventDefault();event.stopPropagation()
  const item=section.decorations?.find(d=>d.id===id)
  const element=event.currentTarget.closest<HTMLElement>('[data-decor]')
  const rect=element?.closest('section')?.getBoundingClientRect()
  if(!item||!element||!rect||!rect.width||!rect.height)return
  const origin={...item.position,...item.devices?.[device]}
  const start={x:event.clientX,y:event.clientY}
  const center={x:rect.left+rect.width*origin.x/100,y:rect.top+rect.height*origin.y/100}
  const angle=(x:number,y:number)=>Math.atan2(y-center.y,x-center.x)*180/Math.PI
  const initialAngle=angle(start.x,start.y)
  const clamp=(min:number,max:number,value:number)=>Math.min(max,Math.max(min,value))
  let next={...origin},rotation=item.rotation
  function move(e:globalThis.PointerEvent){
   const dx=(e.clientX-start.x)*100/rect!.width,dy=(e.clientY-start.y)*100/rect!.height
   if(mode==='move'){next.x=clamp(0,100,origin.x+dx);next.y=clamp(0,100,origin.y+dy)}
   if(mode==='size')next.width=clamp(1,100,origin.width+dx*2)
   if(mode==='rotate')rotation=((item!.rotation+angle(e.clientX,e.clientY)-initialAngle+540)%360)-180
   element!.style.setProperty('--decor-x',next.x+'%')
   element!.style.setProperty('--decor-y',next.y+'%')
   element!.style.setProperty('--decor-w',next.width+'%')
   element!.style.setProperty('--decor-rotation',rotation+'deg')
  }
  function finish(){
   window.removeEventListener('pointermove',move)
   window.removeEventListener('pointerup',finish)
   window.removeEventListener('pointercancel',finish)
   editSection(section.id,s=>{
    const d=s.decorations?.find(v=>v.id===id)
    if(!d)return
    d.rotation=rotation
    if(device==='pc')d.position={x:next.x,y:next.y,width:next.width}
    else{d.devices??={};d.devices[device]=next}
   })
  }
  window.addEventListener('pointermove',move)
  window.addEventListener('pointerup',finish)
  window.addEventListener('pointercancel',finish)
 }
 const mediaContext={editing:true,device,settings,asset:(p:string)=>imagePath(p)?'/'+p:'',link:safeLink}
 const pad=sectionPadding(device)
 const inlineWidth=sectionWidth(section)
 return <div className={`canvas-section-wrap ${selected?'section-selected':''}`}>
  <div className="canvas-section-toolbar" onClick={select}><span><Layers size={13}/>{title}</span><span className="section-code">セクション {String(index+1).padStart(2,'0')}</span></div>
  <section data-section={section.anchor||undefined} className={`site-section canvas-section ${section.fullHeight?'full-height':''} ${section.anchor==='top'||section.fullHeight&&section.background.type==='video'?'hero-section':''}${poster?' canvas-hero-with-poster':''}`} style={{paddingInline:pad,paddingBlock:section.padding[device],minHeight:section.fullHeight?(device==='sp'?580:525):undefined}} onClick={e=>{if(e.target===e.currentTarget)select()}}>
   {!poster&&<Background section={section} context={mediaContext}/>}
   <DecorationLayer items={section.decorations?.filter(item=>!avatars?.includes(item))} context={mediaContext} device={device} edit={selection?.kind==='section'&&selected?moveDecor:undefined}/>
   <div className="section-inner" ref={grid} style={{maxWidth:Number.isFinite(inlineWidth)?inlineWidth:'none'}}>
    {section.anchor==='top'&&appearance!=='recruitment'&&<div className="hero-kicker">RU.FU / RECRUIT</div>}
    {section.disclosure&&<button type="button" className="disclosure-editor-label" onClick={select}>{section.disclosure}<span aria-hidden="true">↓</span></button>}
    {!section.visible[device]?<button className="hidden-section" onClick={()=>editSection(section.id,s=>{s.visible[device]=true})}>この端末で非表示 · 表示する</button>:
    innerWidth>0&&<GridLayout width={innerWidth} layout={items} gridConfig={{cols:columns[device],rowHeight:8,margin:[gap,gap],containerPadding:[0,0]}} compactor={noCompactor} dragConfig={{handle:'.block-grip',cancel:'[data-inline],input,textarea,a,.rich-toolbar'}} resizeConfig={{handles:['se']}} positionStrategy={createScaledStrategy(scale)} dropConfig={{enabled:true,defaultItem:{w:Math.min(columns[device],3),h:3}}} onDropDragOver={event=>{
     const type=event.dataTransfer?.getData('application/rufu-block') as Block['type']
     return blocks[type]?initialBlockSize(type,device):undefined
    }} onDrop={(layout,item,event)=>{
     const type=(event as DragEvent).dataTransfer?.getData('application/rufu-block') as Block['type']
     if(type&&blocks[type]){if(item){saveGrid(layout);addBlock(section.id,type,item)}else addBlock(section.id,type)}
    }} onDragStop={layout=>saveGrid(layout)} onResizeStop={(layout,_previous,current)=>saveGrid(layout,current?.i)} style={{minHeight:items.length?undefined:64}}>
     {items.map(l=>{
      const b=section.blocks.find(b=>b.id===l.i)!
      const active=selection?.kind==='block'&&selection.block===b.id
      const choose=()=>{if(!active){setInline('');useStudio.setState({selection:{kind:'block',section:section.id,block:b.id}})}}
      const openContent=()=>{choose();editContent()}
      const useInline=(key:string,value:string,rich?:boolean)=><Inline value={value} rich={rich} phrase={b.typography?.phrase??(b.type==='heading'||b.type==='button')} active={active&&inline===b.id+key} activate={()=>{choose();setInline(b.id+key)}} finish={()=>setInline('')} change={text=>editBlock(section.id,b.id,draft=>{draft.props[key]=text})}/>
      const move=(distance:number)=>{
       const i=section.blocks.findIndex(v=>v.id===b.id)
       const target=section.blocks[i+distance]
       if(target)reorderBlock(section.id,b.id,target.id)
      }
      return <div key={b.id} className={`canvas-grid-item ${active?'grid-item-selected':''}`} onClick={e=>{e.stopPropagation();if((e.target as HTMLElement).closest('.block-empty'))openContent();else choose()}} onDoubleClick={e=>{if(!(e.target as HTMLElement).closest('.inline-display,[data-inline],button'))openContent()}}>
       <div className="item-tools"><button className="block-grip" aria-label="ドラッグして移動" onPointerDown={choose}><GripVertical size={15}/></button>{active&&<><span>{blocks[b.type].label}</span><button title="内容を編集" onClick={openContent}><Pencil size={14}/></button><button title="複製" onClick={()=>pasteBlock(section.id,b)}><Copy size={14}/></button><button title="上へ" onClick={()=>move(-1)}><ArrowUp size={14}/></button><button title="下へ" onClick={()=>move(1)}><ArrowDown size={14}/></button><button title="削除" onClick={()=>removeBlock(section.id,b.id)}><Trash2 size={14}/></button></>}</div>
       <NaturalSize id={b.id} onSize={onSize}>{b===poster
        ?<RecruitmentPoster src={b.props.src} alt={b.props.alt??''} section={section} context={mediaContext} device={device}/>
        :<BlockContent block={b} context={{...mediaContext,inline:useInline}}/>}</NaturalSize>
      </div>
     })}
    </GridLayout>}
   </div>
  </section>
 </div>
}
export function Canvas({site,page,device,media}:{site:Site;page:Page;device:Device;media:Media}){
 const frame=useRef<HTMLDivElement>(null),surface=useRef<HTMLDivElement>(null)
 const [available,setAvailable]=useState(760),[height,setHeight]=useState(800)
 const [zoom,setZoom]=useState<number|null>(null)
 const [panel,setPanel]=useState<'content'|'type'|'motion'|null>(null)
 const selection=useStudio(s=>s.selection)
 const selectedSection=selection&&'section' in selection?page.sections.find(section=>section.id===selection.section):undefined
 const selectedBlock=selection?.kind==='block'?selectedSection?.blocks.find(block=>block.id===selection.block):undefined
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{if(panel&&selectedBlock&&!dialog.current?.open)dialog.current?.showModal()},[panel,selectedBlock?.id])
 useEffect(()=>{if(media.trim&&dialog.current?.open)dialog.current.close()},[media.trim])
 function setWidth(fraction:number,edge?:'left'|'right'){
  if(!selectedSection||!selectedBlock)return
  const cols=columns[device]
  const layout=getLayout(selectedSection,device)
  const current=layout.find(item=>item.i===selectedBlock.id)
  if(!current)return
  const w=fraction?Math.max(1,Math.round(cols*fraction)):Math.min(current.w,Math.ceil(cols/2))
  const x=edge==='left'?0:edge==='right'?cols-w:Math.min(current.x,cols-w)
  saveLayout(selectedSection.id,device,layout.map(item=>item===current?{...item,x,w}:item))
 }
 const width=widths[device]
 const scale=zoom??Math.max(.1,Math.min(1,(available-48)/width))
 useLayoutEffect(()=>{
  const watch=new ResizeObserver(([e])=>setAvailable(e.contentRect.width))
  const content=new ResizeObserver(([e])=>setHeight(e.contentRect.height))
  if(frame.current)watch.observe(frame.current)
  if(surface.current)content.observe(surface.current)
  return ()=>{watch.disconnect();content.disconnect()}
 },[])
 return <main className="studio-workspace">
  <div className="workspace-bar"><div className="breadcrumbs"><span>ページ</span><span>/</span><strong>{page.slug?' /'+page.slug:'トップページ'}</strong></div><div className="zoom-controls"><span>{width} px</span><select aria-label="ズーム" value={zoom??'auto'} onChange={e=>setZoom(e.target.value==='auto'?null:Number(e.target.value))}><option value="auto">{Math.floor(scale*100)}% · 自動</option><option value="0.5">50%</option><option value="0.75">75%</option><option value="1">100%</option></select></div></div>
  {selectedSection&&<div className="canvas-quick" aria-label="キャンバス操作">
   {selectedBlock&&<><strong>{blocks[selectedBlock.type].label}</strong><button onClick={()=>setPanel('content')}><Pencil size={14}/>内容を編集</button><button onClick={()=>setPanel('type')}><Type size={14}/>文字</button><button onClick={()=>setPanel('motion')}><Sparkles size={14}/>動き</button><div className="canvas-width-tools" aria-label="ブロックの幅"><button onClick={()=>setWidth(1/3)}>1/3幅</button><button onClick={()=>setWidth(1/2)}>半幅</button><button onClick={()=>setWidth(1)}>全幅</button><button onClick={()=>setWidth(0,'left')}>左寄せ</button><button onClick={()=>setWidth(0,'right')}>右寄せ</button></div></>}
   <button aria-pressed={compactSection(selectedSection)} onClick={()=>editSection(selectedSection.id,section=>{section.compact=!compactSection(section)})}>空白を詰める</button>
  </div>}
  {panel&&selectedSection&&selectedBlock&&<dialog ref={dialog} className="canvas-edit-dialog" onClose={()=>setPanel(null)} aria-label={`${blocks[selectedBlock.type].label}を編集`}>
   <header><h2>{blocks[selectedBlock.type].label}の{panel==='content'?'内容':panel==='type'?'文字スタイル':'エフェクト'}</h2><button aria-label="閉じる" onClick={()=>dialog.current?.close()}><X size={18}/></button></header>
   <div className="canvas-edit-fields">
    {panel==='content'&&<BlockFields key={selectedBlock.id} block={selectedBlock} section={selectedSection.id} media={media}/>}
    {panel==='type'&&<TextControls value={selectedBlock.typography} site={site} phraseDefault={['heading','button'].includes(selectedBlock.type)} change={value=>editBlock(selectedSection.id,selectedBlock.id,block=>{block.typography=value})}/>}
    {panel==='motion'&&<MotionControls block={selectedBlock} change={value=>editBlock(selectedSection.id,selectedBlock.id,block=>{block.effect=value})} beforePreview={()=>dialog.current?.close()}/>}
   </div>
  </dialog>}
  <div className="workspace-scroll" ref={frame}>
   <div className="canvas-frame" style={{width:width*scale,height:Math.ceil(height*scale)}}>
    <div className={`canvas-surface device-${device}`} ref={surface} style={{width,transform:`scale(${scale})`}}>
     <div className="canvas-window"><span/><span/><span/><div>{page.slug?'/'+page.slug+'/':'/'} — {page.title}</div></div>
     <div className="site-scope canvas-site" data-theme={site.theme.preset} data-layout={page.appearance} style={themeStyle(site.theme) as CSSProperties}>
      {page.sections.map((section,index)=><div key={section.id}><SectionCanvas section={section} device={device} scale={scale} index={index} appearance={page.appearance} editContent={()=>setPanel('content')}/><AddSection index={index+1} small={index<page.sections.length-1}/></div>)}
      {!page.sections.length&&<AddSection index={0}/>}
     </div>
    </div>
   </div>
  </div>
 </main>
}
