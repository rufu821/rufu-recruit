import {z} from 'zod'
import {decor,effect,migrate,settings,typography} from './extension'
import {propsSchemas} from './props'
export const devices=['pc','tablet','sp'] as const
export type Device=typeof devices[number]
export const columns={pc:12,tablet:8,sp:4}
export const widths={pc:1280,tablet:820,sp:390}
export const visible={pc:true,tablet:true,sp:true}
const deviceValues=<T extends z.ZodType>(value:T)=>z.object({pc:value,tablet:value,sp:value})
const names=['heading','text','image','button','stats','youtube','gallery','profile','timeline','projects','recruit','faq','social','space','divider','video','tape','badge','countdown','form'] as const
const id=z.string().regex(/^[a-zA-Z0-9_-]+$/)
const number=z.number().int().min(0).max(10000)
const style=z.object({align:z.string(),bg:z.string().nullish(),radius:number.nullish(),padding:number.nullish(),shadow:z.string().optional(),border:z.string().optional()})
export const blockSchema=z.object({id,type:z.enum(names),props:z.record(z.string(),z.any()),visible:deviceValues(z.boolean()),style,typography:typography.optional(),effect:effect.optional()}).superRefine((block,ctx)=>{
 const result=propsSchemas[block.type].safeParse(block.props)
 if(!result.success)for(const issue of result.error.issues){
  ctx.addIssue({code:'custom',path:[block.id,'props',...issue.path],message:'ブロックの値を確認してください'})
 }
})
const layout=z.object({i:id,x:number,y:number,w:number.min(1),h:number.min(1),fixedHeight:z.boolean().optional()})
const background=z.object({type:z.enum(['none','color','gradient','image','video']),color:z.string().optional(),gradient:z.string().optional(),image:z.string().optional(),video:z.object({mp4:z.string(),webm:z.string(),poster:z.string()}).optional(),overlay:z.object({color:z.string(),opacity:z.number().min(0).max(1)}).optional(),videoOnMobile:z.boolean().optional()})
const section=z.object({id,anchor:z.string().regex(/^[\w-]*$/),visible:deviceValues(z.boolean()),fullHeight:z.boolean(),width:z.enum(['contained','wide','full']),padding:deviceValues(number),gap:deviceValues(number),compact:z.boolean().optional(),disclosure:z.string().trim().max(80).optional(),background,decorations:z.array(decor).optional(),blocks:z.array(blockSchema),layouts:deviceValues(z.array(layout)),layoutCustomized:z.object({tablet:z.boolean(),sp:z.boolean()})})
const page=z.object({id,slug:z.string().regex(/^[a-z0-9-]*$/),title:z.string().min(1),appearance:z.literal('recruitment').optional(),seo:z.object({description:z.string(),ogImage:z.string(),noindex:z.boolean()}),sections:z.array(section)})
const versionTwo=z.object({schemaVersion:z.literal(2),settings:settings.optional(),site:z.object({name:z.string(),baseUrl:z.url(),favicon:z.string(),lang:z.string()}),theme:z.object({preset:z.enum(['block','prank','simple']),mode:z.enum(['dark','light']),overrides:z.record(z.string(),z.string())}),pages:z.array(page).min(1)}).superRefine((data,ctx)=>{
 const check=(ok:boolean,path:(string|number)[],message:string)=>{if(!ok)ctx.addIssue({code:'custom',path,message})}
 check(data.pages.filter(p=>p.slug==='').length===1,['pages'],'トップページを1件設定してください')
 check(new Set(data.pages.map(p=>p.slug)).size===data.pages.length,['pages'],'スラッグが重複しています')
 data.pages.forEach((p,pi)=>p.sections.forEach((s,si)=>{
  check(new Set(s.blocks.map(b=>b.id)).size===s.blocks.length,['pages',pi,'sections',si],'ブロックIDが重複しています')
  devices.forEach(d=>s.layouts[d].forEach(l=>check(l.x+l.w<=columns[d],['pages',pi,'sections',si,'layouts',d,l.i],'ブロックが列幅を超えています')))
 }))
})
export const schema=z.preprocess(migrate,versionTwo)
export type Site=z.infer<typeof schema>
export type Page=z.infer<typeof page>
export type Section=z.infer<typeof section>
export type Block=z.infer<typeof blockSchema>
export type Layout=z.infer<typeof layout>
export const uid=(prefix:string)=>prefix+'_'+globalThis.crypto.randomUUID().slice(0,12)
export const mediaBlock=(type:Block['type'])=>['image','youtube','video','gallery'].includes(type)
export const compactSection=(section:Section)=>section.compact??section.blocks.some(block=>mediaBlock(block.type))
export const sectionPadding=(device:Device)=>Math.round(Math.max(18,Math.min(widths[device]*.05,74)))
export const sectionWidth=(section:Section)=>section.width==='contained'?1056:section.width==='wide'?1280:Infinity
export const heightRows=(pixels:number,gap:number)=>Math.max(1,Math.ceil((pixels+gap)/(8+gap)))
export const rowPixels=(rows:number,gap:number)=>rows*(8+gap)-gap
export function initialBlockSize(type:Block['type'],device:Device){
 const cols=columns[device]
 return {w:mediaBlock(type)?cols/2:type==='button'?Math.ceil(cols/3):cols,h:type==='heading'?4:3}
}
export const overlapsColumns=(a:Layout,b:Layout)=>a.x<b.x+b.w&&a.x+a.w>b.x
export function fitLayout(input:Layout[],contentHeight:(item:Layout)=>number,compact:boolean){
 const fitted:Layout[]=[]
 for(const item of [...input].sort((a,b)=>a.y-b.y||a.x-b.x)){
  const h=contentHeight(item)
  let y=compact?0:item.y
  for(const above of fitted){
   if(overlapsColumns(item,above)&&(compact||y<above.y+above.h&&y+h>above.y))y=Math.max(y,above.y+above.h)
  }
  fitted.push({...item,y,h})
 }
 return fitted
}
export function getLayout(section:Section,device:Device):Layout[]{
 const active=new Set(section.blocks.filter(b=>b.visible[device]).map(b=>b.id))
 const pc=section.layouts.pc.filter(l=>active.has(l.i))
 if(device==='pc'||section.layoutCustomized[device]) return section.layouts[device].filter(l=>active.has(l.i))
 let x=0,y=0,height=0
 const gap=section.gap[device], oldGap=section.gap.pc
 return [...pc].sort((a,b)=>a.y-b.y||a.x-b.x).map(item=>{
  const block=section.blocks.find(block=>block.id===item.i)
  const scaleWidth=device==='tablet'||block&&mediaBlock(block.type)
  const w=scaleWidth?Math.min(columns[device],Math.max(1,Math.round(item.w*columns[device]/columns.pc))):columns[device]
  const h=heightRows(rowPixels(item.h,oldGap),gap)
  if(x+w>columns[device]){x=0;y+=height;height=0}
  const result={...item,x,y,w,h}
  x+=w;height=Math.max(height,h)
  return result
 })
}
export function newSection():Section{return {id:uid('sec'),anchor:'',visible:{...visible},fullHeight:false,width:'contained',padding:{pc:56,tablet:40,sp:28},gap:{pc:12,tablet:10,sp:8},background:{type:'none'},blocks:[],layouts:{pc:[],tablet:[],sp:[]},layoutCustomized:{tablet:false,sp:false}}}
