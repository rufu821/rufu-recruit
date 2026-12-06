import type {ReactNode} from 'react'
import type {Settings} from '../schema/extension'
import type {Device} from '../schema'
export type Field={key:string;label:string;type?:'textarea'|'rich'|'asset'|'color'|'number'|'select'|'list'|'youtube'|'link'|'boolean'|'movie'|'signed';options?:string[];fields?:Field[]}
export type Context={asset:(path:string)=>string;link:(path:string)=>string;editing?:boolean;settings?:Settings;phrase?:boolean;device?:Device;inline?:(key:string,value:string,rich?:boolean)=>ReactNode}
export type Definition={label:string;fields:Field[];defaults:Record<string,any>;empty?:(p:Record<string,any>)=>boolean;render:(p:Record<string,any>,c:Context)=>ReactNode}
export const field=(key:string,label:string,type?:Field['type'],options?:string[]):Field=>({key,label,type,options})
export const list=(label:string,fields:Field[]):Field=>({key:'items',label,type:'list',fields})
export const define=(definition:Definition)=>definition
export function safeLink(url:string){
 if(!url||typeof url!=='string'||/[\u0000-\u0020\\]/.test(url))return ''
 if(url.startsWith('#')||(/^\/(?!\/)/.test(url)))return url
 try{return ['https:','http:','mailto:'].includes(new URL(url).protocol)?url:''}catch{return gotRelative(url)?'/'+url:''}
}
function gotRelative(url:string){return /^[\w-]+(?:\/[\w-]+)*\/?(?:#[\w-]+)?$/.test(url)}
export const imagePath=(p:string)=>typeof p==='string'&&/^assets\/[\w./-]+$/.test(p)&&!p.includes('..')?p:''
export function imageSources(path:string,asset:Context['asset']){
 if(path==='assets/hero.webp')return [640,1280,1600].map(w=>`${asset(w===1600?path:`assets/hero-${w}.webp`)} ${w}w`).join(', ')
 if(/_[0-9a-f]{12}\.webp$/.test(path))return [640,1280,1920].map(w=>`${asset(path.replace('.webp',`-${w}.webp`))} ${w}w`).join(', ')
}
export function Picture({path,alt='',c,cover=false}:{path:string;alt?:string;c:Context;cover?:boolean}){
 const source=c.asset(path)

 return <img src={source} srcSet={imageSources(path,c.asset)} sizes="(max-width:639px) 100vw, 65vw" loading="lazy" decoding="async" alt={alt} style={{objectFit:cover?'cover':'contain'}}/>
}
export function SocialIcon({name}:{name:string}){
 const paths:Record<string,string>={YouTube:'M22 7a3 3 0 0 0-2-2c-2-.5-14-.5-16 0a3 3 0 0 0-2 2c-.5 2-.5 8 0 10a3 3 0 0 0 2 2c2 .5 14 .5 16 0a3 3 0 0 0 2-2c.5-2 .5-8 0-10ZM10 8l6 4-6 4Z',X:'M3 3h5l5 7 6-7h2l-7 9 7 9h-5l-5-7-6 7H3l7-9Zm3 2 11 14h1L7 5Z',Discord:'M5 5l4-1 1 2h4l1-2 4 1c2 4 3 8 3 12l-5 3-1-2 2-1c-4 2-8 2-12 0l2 1-1 2-5-3c0-4 1-8 3-12Zm4 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',TikTok:'M14 2h4c0 3 2 5 5 5v4a9 9 0 0 1-5-2v7a6 6 0 1 1-6-6v4a2 2 0 1 0 2 2Z',Twitch:'M4 2h18v12l-5 5h-4l-3 3H7v-3H3V6Zm2 2v13h4v3l3-3h4l3-3V4Zm5 2h2v6h-2Zm5 0h2v6h-2Z'}
 return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d={paths[name]||'M4 4h16v16H4zm2 2v12h12V6zm3 2h7v7h-2v-4l-5 5-1-1 5-5H9z'}/></svg>
}

export function photoData(path:string,c:Context,sequence=false){
 const largest=imageSources(path,c.asset)?.split(', ').at(-1)?.split(' ')[0]||c.asset(path)
 return {'data-lightbox':largest,'data-sequence':sequence?'page':undefined}
}
