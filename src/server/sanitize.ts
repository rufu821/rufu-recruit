import DOMPurify from 'isomorphic-dompurify'
import type {Site} from '../schema'
import {safeLink} from '../blocks/shared'
const tags=['p','br','strong','em','b','i','span','a']
DOMPurify.addHook('uponSanitizeAttribute',(_node,event)=>{
 if(event.attrName==='style'){
  const color=event.attrValue.match(/(?:^|;)\s*color:\s*(#[a-f\d]{3,8}|rgba?\([\d., %]+\)|[a-z]+)\s*;?$/i)
  if(color)event.attrValue='color:'+color[1]
  else event.keepAttr=false
 }
 if(event.attrName==='href'&&!safeLink(event.attrValue))event.keepAttr=false
})
export function sanitize(site:Site){
 const copy=structuredClone(site)
 for(const page of copy.pages)for(const section of page.sections)for(const block of section.blocks){
  if(typeof block.props.html==='string')block.props.html=DOMPurify.sanitize(block.props.html,{ALLOWED_TAGS:tags,ALLOWED_ATTR:['style','href'],ALLOW_DATA_ATTR:false})
 }
 return copy
}
