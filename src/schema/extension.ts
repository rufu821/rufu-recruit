import {z} from 'zod'
const n=(min:number,max:number)=>z.number().min(min).max(max)
export const hex=z.string().regex(/^#[0-9a-f]{3,8}$/i)
export const responsive=(value:z.ZodNumber)=>z.object({pc:value.optional(),tablet:value.optional(),sp:value.optional()})
export const typography=z.object({
 font:z.string().max(100),weight:n(100,900),size:responsive(n(8,240)),spacing:n(-5,30),lineHeight:n(.5,4),color:hex,
 stroke:n(0,20),strokeColor:hex,shadow:z.enum(['soft','hard']),shadowColor:hex,offset:n(0,32),blur:n(0,40),phrase:z.boolean()
}).partial()
export const effect=z.object({kind:z.enum(['none','fade','up','down','left','right','scale','pop','focus','drift']),duration:n(.05,5),delay:n(0,5),stagger:n(0,2),hover:z.enum(['none','lift','press','tilt'])}).partial()
export const coordinates=z.object({x:n(0,100),y:n(0,100),width:n(1,100)})
export const decor=z.object({
 id:z.string(),kind:z.enum(['image','label','cube','tape','arrow','alert','bubble','star']),value:z.string(),position:coordinates,
 rotation:n(-180,180),opacity:n(0,1),front:z.boolean(),float:z.boolean(),
 devices:z.object({pc:coordinates.partial().extend({show:z.boolean().optional()}).optional(),tablet:coordinates.partial().extend({show:z.boolean().optional()}).optional(),sp:coordinates.partial().extend({show:z.boolean().optional()}).optional()}).optional()
})
const menuLink=z.object({label:z.string(),href:z.string()})
export const settings=z.object({
 menu:z.object({logo:z.string(),label:z.string(),items:z.array(menuLink),action:menuLink,badge:z.boolean(),hide:z.boolean(),background:z.enum(['solid','transparent'])}).partial(),
 recruitment:z.object({status:z.enum(['open','pending','closed']),deadline:z.string().regex(/^(?:|\d{4}-\d{2}-\d{2}T\d{2}:\d{2})$/),disable:z.boolean()}).partial(),
 analytics:z.object({service:z.enum(['goatcounter','cloudflare']),id:z.string().regex(/^[a-zA-Z0-9-]*$/)}),
 fonts:z.array(z.object({name:z.string().regex(/^[\p{L}\p{N} _-]{1,60}$/u),license:z.string(),src:z.string().regex(/^assets\/font_[a-f0-9]{16}\.(ttf|otf|woff2?)$/)}))
}).partial()
export type Typography=z.infer<typeof typography>
export type Decoration=z.infer<typeof decor>
export type Settings=z.infer<typeof settings>
export function migrate(input:unknown){
 if(input&&typeof input==='object'&&'schemaVersion' in input&&input.schemaVersion===1)return {...input,schemaVersion:2}
 return input
}
