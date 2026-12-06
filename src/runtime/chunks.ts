import {readFile} from 'node:fs/promises'
import type {Page} from '../schema'
const chunks=['motion','video','youtube','stats','reveal','gallery','movie','interactions','navigation'] as const
export function runtimeKey(page:Page){
 const features=new Set<string>(['motion','reveal','navigation'])
 for(const section of page.sections){
  if(section.background.type==='video'&&section.background.video?.mp4)features.add('video')
  for(const block of section.blocks){
   if(block.type==='youtube'&&block.props.items?.length)features.add('youtube')
   if((block.type==='gallery'&&block.props.items?.length)||(block.type==='image'&&block.props.zoom))features.add('gallery')
   if(block.type==='video'&&block.props.mp4)features.add('movie')
   if(block.effect?.kind||block.props.alternate)features.add('interactions')
   if(block.type==='stats'&&block.props.items?.some((item:{number?:string})=>/^\d+$/.test(item.number||'')))features.add('stats')
  }
 }
 return chunks.filter(key=>features.has(key)).join('-')
}
export async function runtimeFile(key:string){
 const names=key.split('-')
 if(!names.every(name=>chunks.some(chunk=>chunk===name)))return null
 const source=await readFile('src/runtime/site.js','utf8')
 const match=Array.from(source.matchAll(/^\/\/ chunk:(\w+)\n([\s\S]*?)(?=^\/\/ chunk:|(?![\s\S]))/gm))
 return match.filter(([,name])=>names.includes(name)).map(([,name,code])=>name==='motion'?code:`{\n${code}\n}\n`).join('')
}
