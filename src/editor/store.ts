import {create} from 'zustand'
import {blocks} from '../blocks'
import {columns,getLayout,initialBlockSize,mediaBlock,overlapsColumns,uid,visible,type Block,type Device,type Layout,type Page,type Section,type Site} from '../schema'
export type Selection={kind:'block';section:string;block:string}|{kind:'section';section:string}|{kind:'page'|'theme'}
type State={site:Site|null;past:Site[];future:Site[];saved:string;pageId:string;device:Device;selection:Selection|null;change:(edit:(draft:Site)=>void)=>void;undo:()=>void;redo:()=>void;load:(site:Site,saved?:Site)=>void}
export const useStudio=create<State>((set,get)=>({
 site:null,past:[],future:[],saved:'',pageId:'home',device:'pc',selection:null,
 load(site,saved=site){set({site,saved:JSON.stringify(saved),pageId:site.pages[0].id,selection:site.pages[0].sections[0]?{kind:'section',section:site.pages[0].sections[0].id}:null,past:[],future:[]})},
 change(edit){
  const {site,past}=get()
  if(!site)return
  const copy=structuredClone(site)
  edit(copy)
  if(JSON.stringify(copy)===JSON.stringify(site))return
  set({site:copy,past:[...past.slice(-79),site],future:[]})
 },
 undo(){const {site,past,future}=get();if(site&&past.length)set({site:past.at(-1),past:past.slice(0,-1),future:[site,...future]})},
 redo(){const {site,past,future}=get();if(site&&future.length)set({site:future[0],past:[...past,site],future:future.slice(1)})},
}))
export const currentPage=(site:Site,pageId:string)=>site.pages.find(p=>p.id===pageId)||site.pages[0]
export function editPage(fn:(p:Page)=>void){
 const {change,pageId}=useStudio.getState()
 change(site=>fn(currentPage(site,pageId)))
}
export function editSection(id:string,fn:(s:Section)=>void){
 editPage(p=>{const section=p.sections.find(s=>s.id===id);if(section)fn(section)})
}
export function editBlock(section:string,id:string,fn:(b:Block)=>void){
 editSection(section,s=>{const b=s.blocks.find(b=>b.id===id);if(b)fn(b)})
}
export function saveLayout(section:string,device:Device,layout:Layout[]){
 editSection(section,s=>{
  const ids=new Set(s.blocks.map(b=>b.id))
  const updated=layout.filter(item=>ids.has(item.i))
  const known=new Set(updated.map(item=>item.i))
  const previous=device==='pc'||s.layoutCustomized[device]?s.layouts[device]:getLayout({...s,blocks:s.blocks.map(b=>({...b,visible:{...b.visible,[device]:true}}))},device)
  s.layouts[device]=[...updated,...previous.filter(item=>!known.has(item.i))]
  if(device!=='pc')s.layoutCustomized[device]=true
 })
}
function append(s:Section,b:Block,device:Device,position?:Pick<Layout,'x'|'y'>,origin?:Layout){
 const activeLayout=getLayout(s,device)
 if(position&&device!=='pc'&&!s.layoutCustomized[device]){
  s.layouts[device]=activeLayout
  s.layoutCustomized[device]=true
 }
 s.blocks.push(b)
 for(const d of ['pc','tablet','sp'] as const){
  if(d!=='pc'&&!s.layoutCustomized[d])continue
  const list=s.layouts[d],cols=columns[d]
  const defaults=initialBlockSize(b.type,d)
  const w=Math.min(cols,origin?.w??defaults.w)
  const h=origin?.h??defaults.h
  const end=Math.max(0,...list.map(l=>l.y+l.h))
  const candidate:Layout={i:b.id,x:0,y:end,w,h,fixedHeight:origin?.fixedHeight}
  const free=(x:number,y:number)=>list.every(l=>!overlapsColumns({...candidate,x},l)||y>=l.y+l.h||y+h<=l.y)
  if(d===device&&position){
   const x=Math.max(0,Math.min(cols-w,position.x))
   const y=position.y
   if(free(x,y))Object.assign(candidate,{x,y})
  }else if(mediaBlock(b.type)&&list.length){
   const mediaIds=new Set(s.blocks.filter(block=>mediaBlock(block.type)).map(block=>block.id))
   const last=[...list].sort((a,b)=>b.y-a.y||b.x-a.x).find(l=>mediaIds.has(l.i))
   if(last&&last.y===Math.max(...list.map(l=>l.y)))
    for(let x=0;x<=cols-w;x++)if(free(x,last.y)){Object.assign(candidate,{x,y:last.y});break}
  }
  list.push(candidate)
 }
}
export function addBlock(section:string,type:Block['type'],position?:Pick<Layout,'x'|'y'>){
 const {device}=useStudio.getState()
 const b:Block={id:uid('b'),type,props:structuredClone(blocks[type].defaults),visible:{...visible},style:{align:'left'}}
 editSection(section,s=>append(s,b,device,position))
 useStudio.setState({selection:{kind:'block',section,block:b.id}})
 return b.id
}
export function pasteBlock(section:string,source:Block){
 const {device}=useStudio.getState()
 const b=structuredClone(source)
 b.id=uid('b')
 editSection(section,s=>append(s,b,device,undefined,s.layouts.pc.find(l=>l.i===source.id)))
 useStudio.setState({selection:{kind:'block',section,block:b.id}})
}
export function removeBlock(section:string,id:string){
 editSection(section,s=>{
  s.blocks=s.blocks.filter(b=>b.id!==id)
  for(const device of ['pc','tablet','sp'] as const)s.layouts[device]=s.layouts[device].filter(l=>l.i!==id)
 })
 useStudio.setState({selection:{kind:'section',section}})
}
export function reorderBlock(section:string,from:string,to:string){
 if(from===to)return
 editSection(section,s=>{
  const index=s.blocks.findIndex(b=>b.id===from),target=s.blocks.findIndex(b=>b.id===to)
  if(index<0||target<0)return
  s.blocks.splice(target,0,...s.blocks.splice(index,1))
  for(const device of ['pc','tablet','sp'] as const){
   const existing=new Map(s.layouts[device].map(l=>[l.i,l]))
   let y=0
   s.layouts[device]=s.blocks.flatMap(b=>{
    const l=existing.get(b.id)
    if(!l)return []
    const next={...l,y};y+=l.h
    return [next]
   })
  }
 })
}
export async function api<T=any>(path:string,data?:unknown):Promise<T>{
 const isForm=data instanceof FormData
 const response=await fetch('/api/'+path,data===undefined?undefined:{method:'POST',headers:{'X-Rufu-Editor':'1',...isForm?{}:{'Content-Type':'application/json'}},body:isForm?data:JSON.stringify(data)})
 const result=await response.json()
 if(!response.ok)throw Error(result.error)
 return result
}
