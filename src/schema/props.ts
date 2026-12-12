import {z} from 'zod'
const text=z.string()
const count=z.number().int().min(0).max(10000)
const asset=z.string().refine(value=>!value||(/^assets\/[\w./-]+$/.test(value)&&!value.includes('..')),{message:'素材には assets/ 内のファイルを指定してください'})
const social=z.object({name:text,href:text}).partial()
const entries=(shape:z.ZodRawShape)=>z.array(z.object(shape).partial())
const cols=z.number().int().min(1).max(12)
export const propsSchemas={
 heading:z.object({text,level:z.enum(['h1','h2','h3','h4']),size:text,align:text,decoration:text}).partial(),
 text:z.object({html:text}).partial(),
 image:z.object({src:asset,alt:text,zoom:z.boolean(),sequence:z.boolean(),alternate:asset,fit:z.enum(['cover','contain']),ratio:z.enum(['auto','16:9','4:3','1:1','9:16']),radius:count,href:text}).partial(),
 button:z.object({apply:z.boolean(),label:text,href:text,variant:text,size:text,icon:text}).partial(),
 stats:z.object({items:entries({number:text,unit:text,label:text})}).partial(),
 youtube:z.object({items:entries({url:text,title:text,thumbnail:text,customThumbnail:asset,blocked:z.boolean(),status:count}),mode:text,shape:z.enum(['wide','original']),dialog:z.boolean(),pc:cols,tablet:cols,sp:cols}).partial(),
 gallery:z.object({sequence:z.boolean(),items:entries({src:asset,alt:text}),pc:cols,tablet:cols,sp:cols}).partial(),
 profile:z.object({src:asset,name:text,role:text,bio:text,items:z.array(social)}).partial(),
 timeline:z.object({items:entries({time:text,title:text,description:text})}).partial(),
 projects:z.object({items:entries({src:asset,title:text,description:text,href:text})}).partial(),
 recruit:z.object({items:entries({label:text,value:text})}).partial(),
 faq:z.object({items:entries({question:text,answer:text})}).partial(),
 social:z.object({items:z.array(social)}).partial(),
 space:z.object({height:count}).partial(),
 video:z.object({mp4:asset,webm:asset,poster:asset,cover:asset,ratio:z.enum(['auto','16:9','9:16','1:1','4:5']),controls:z.boolean(),autoplay:z.boolean(),loop:z.boolean(),muted:z.boolean(),start:z.number().min(0),caption:text}).partial(),
 tape:z.object({text,separator:text,speed:z.number().min(1).max(100),direction:z.enum(['left','right']),tilt:z.number().min(-5).max(5),ink:text,bg:text,pattern:z.boolean(),wide:z.boolean()}).partial(),
 badge:z.object({}),
 countdown:z.object({}),
 form:z.object({url:text,pc:count,tablet:count,sp:count}).partial(),
 divider:z.object({variant:text}).partial()
}
