import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import type {Page,Site} from '../schema'
import {catalog,fontVariant} from './catalog'
import {heroFont,tokens} from './index'
const subset=createRequire(import.meta.url)('subset-font') as (font:Buffer,letters:string,options:{targetFormat:string})=>Promise<Buffer>
export const convertFont=(buffer:Buffer,letters:string)=>subset(buffer,letters,{targetFormat:'woff2'})
const entry=(family:string)=>Object.hasOwn(catalog,family)?catalog[family as keyof typeof catalog]:undefined
function bundled(family:string,weight:number){
 const row=entry(family)
 if(!row)return
 const [slug,name]=row
 const variant=fontVariant(family,weight).variant, root=join('node_modules','@expo-google-fonts',slug)
 return {slug,root,file:join(root,variant,`${name}_${variant}.ttf`),weight:Number(variant.slice(0,3))}
}
export function fontRequests(site:Site,page:Page){
 const theme=tokens(site.theme)
 const pairs=new Map<string,{family:string;weight:number}>()
 function add(family:string,weight:number){if(entry(family)||site.settings?.fonts?.some(f=>f.name===family))pairs.set(family+':'+weight,{family,weight})}
 add(theme.body,400)
 add(theme.body,700)
 for(const section of page.sections)for(const block of section.blocks){
  const heading=['heading','stats'].includes(block.type)
  const override=block.typography?.font
  const fallback=block.type==='heading'&&block.props.size==='特大'?heroFont(site.theme):heading?theme.heading:theme.body
  const family=override==='heading'?theme.heading:override==='body'?theme.body:override||fallback
  add(family,block.typography?.weight??(['heading','button','stats','profile','timeline','projects','recruit','faq','tape','badge','countdown'].includes(block.type)?700:400))
  if(block.type==='text'&&/<(?:strong|b)[ >]/.test(block.props.html||''))add(family,700)
 }
 return [...pairs.values()]
}
function face(family:string,weight:number,url:string){return `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:swap;src:url("${url}")}`}
export function previewFontCss(site:Site,page:Page,base:string){
 return fontRequests(site,page).map(({family,weight})=>{
  const custom=site.settings?.fonts?.find(f=>f.name===family)
  return face(family,custom?400:bundled(family,weight)!.weight,custom?base+'/'+custom.src:`/editor-font?name=${encodeURIComponent(family)}&weight=${weight}`)
 }).join('')
}
export function fontSample(name:string,weight:number){return bundled(name,weight)?.file}
export async function subsetStyles(site:Site,page:Page,base:string,write:(filename:string,buffer:Buffer)=>Promise<unknown>){
 const letters=[...new Set(Array.from(JSON.stringify({page,menu:site.settings?.menu})+' © RU.FU / RECRUIT ページが見つかりません トップへ戻る プロフィール 募集要項 応募方法 URLを記入 YouTubeで見る — ← → × 募集中 準備中 募集は締め切りました0123456789日時間分 別タブで開く '+site.site.name))].sort().join('')
 const hash=createHash('sha256').update(letters).digest('hex').slice(0,12)
 const files=new Map<string,Promise<unknown>>()
 const styles=await Promise.all(fontRequests(site,page).map(async({family,weight})=>{
  const custom=site.settings?.fonts?.find(f=>f.name===family)
  const original=bundled(family,weight)
  const input=custom?'content/'+custom.src:original?.file
  if(!input)return ''
  const stem=custom?custom.src.split('/').at(-1)!.replace(/\.[^.]+$/,''):`${original!.slug}-${original!.weight}`
  const name=`${stem}-${hash}.woff2`
  if(!files.has(name))files.set(name,(async()=>{
   if(original&&!custom)await write(original.slug+'.LICENSE',await readFile(join(original.root,'LICENSE_FONT')))
   await write(name,await convertFont(await readFile(input),letters))
  })())
  await files.get(name)
  return face(family,original&&!custom?original.weight:400,`${base}/assets/fonts/${name}`)
 }))
 return [...new Set(styles)].join('')
}
