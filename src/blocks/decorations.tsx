import type {CSSProperties,PointerEvent} from 'react'
import {devices,type Device} from '../schema'
import type {Decoration} from '../schema/extension'
import {imagePath,type Context} from './shared'
export const stickers={cube:'立方体',tape:'警告テープ',arrow:'矢印',alert:'注意マーク',bubble:'吹き出し',star:'星'}
const paths={cube:'M50 7 88 28v44L50 94 12 72V28zM12 28l38 22 38-22M50 50v44',tape:'M4 29h92v42H4zm13 42 20-42m1 42 20-42m1 42 20-42m0 42 16-32',arrow:'M8 50h80M61 24l27 26-27 26',alert:'M50 7 96 88H4zM50 35v22m0 12v5',bubble:'M9 13h82v58H48L26 91V71H9zm21 28h40',star:'m50 4 13 30 33 3-25 22 8 33-29-18-29 18 8-33L4 37l33-3z'}
export function DecorationLayer({items=[],context,device,edit}:{items?:Decoration[];context:Context;device?:Device;edit?:(id:string,mode:'move'|'size'|'rotate',event:PointerEvent<HTMLElement>)=>void}){
 return <>{items.map(item=>{
  const style=Object.fromEntries(devices.flatMap(d=>{
   const override=item.devices?.[d]
   const pos={...item.position,...override}
   return [[`--${d}-x`,pos.x+'%'],[`--${d}-y`,pos.y+'%'],[`--${d}-w`,pos.width+'%'],[`--${d}-show`,override?.show===false?'none':'block']]
  })) as CSSProperties
  return <div key={item.id} data-decor={item.id} className={`site-decoration ${item.front?'decor-front':'decor-back'}${item.float?' decor-float':''}${edit?' decor-edit':''}`} style={{...style,opacity:item.opacity,'--decor-rotation':item.rotation+'deg',...(device?{'--decor-x':`var(--${device}-x)`,'--decor-y':`var(--${device}-y)`,'--decor-w':`var(--${device}-w)`,'--decor-show':`var(--${device}-show)`}:{})} as CSSProperties} aria-hidden={edit?undefined:true} onPointerDown={e=>edit?.(item.id,'move',e)}>
   <div className="decor-graphic">{item.kind==='label'?<span>{item.value}</span>:item.kind==='image'?(imagePath(item.value)&&<img src={context.asset(item.value)} alt=""/>):<svg viewBox="0 0 100 100" aria-hidden="true"><path d={paths[item.kind]} fill="none" stroke="currentColor" strokeWidth="7" strokeLinejoin="bevel"/></svg>}</div>
   {edit&&<><button className="decor-size" type="button" aria-label="飾りの拡大縮小" onPointerDown={e=>edit(item.id,'size',e)}/><button className="decor-rotate" type="button" aria-label="飾りの回転" onPointerDown={e=>edit(item.id,'rotate',e)}>↻</button></>}
  </div>
 })}</>
}
