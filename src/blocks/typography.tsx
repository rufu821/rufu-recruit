import type {CSSProperties} from 'react'
import {loadDefaultJapaneseParser} from 'budoux'
import type {Typography} from '../schema/extension'
const parser=loadDefaultJapaneseParser()
export const fontFamily=(name:string)=>name==='heading'?'var(--heading)':name==='body'?'var(--body)':`"${name.replace(/[^\p{L}\p{N} _-]/gu,'')}",sans-serif`
export function textStyle(value:Typography={}):CSSProperties{
 const t=value
 return {
  '--type-family':t.font?fontFamily(t.font):undefined,'--type-weight':t.weight,
  '--type-pc':t.size?.pc?t.size.pc+'px':undefined,'--type-tablet':t.size?.tablet?t.size.tablet+'px':undefined,'--type-sp':t.size?.sp?t.size.sp+'px':undefined,
  '--type-spacing':t.spacing===undefined?undefined:t.spacing+'px','--type-line':t.lineHeight,'--type-color':t.color,
  '--type-stroke':t.stroke?`${t.stroke}px ${t.strokeColor||'#10130f'}`:undefined,
  '--type-shadow':t.shadow?`0 ${t.offset??(t.shadow==='hard'?4:2)}px ${t.blur??(t.shadow==='hard'?0:8)}px ${t.shadowColor||'#141810'}`:undefined
 } as CSSProperties
}
export function Phrase({text}:{text:string}){
 return <>{parser.parse(text).map((part,index)=><span key={index} className="phrase-piece">{index>0&&<wbr/>}{part}</span>)}</>
}
export function phraseHtml(html:string){
 return html.split(/(<[^>]+>|&(?:#[\w]+|[a-z]+);)/gi).map(part=>part.startsWith('<')||part.startsWith('&')?part:parser.parse(part).join('<wbr>')).join('')
}
