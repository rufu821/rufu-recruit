import type {CSSProperties} from 'react'
import type {Block,Section} from '../schema'
import {imagePath,imageSources,type Context} from './shared'
import heading from './heading'
import text from './text'
import image from './image'
import button from './button'
import stats from './stats'
import youtube from './youtube'
import gallery from './gallery'
import profile from './profile'
import timeline from './timeline'
import projects from './projects'
import recruit from './recruit'
import faq from './faq'
import social from './social'
import space from './space'
import divider from './divider'
import {video,tape,badge,countdown,form} from './additions'
import {textStyle} from './typography'
export const blocks={heading,text,image,button,stats,youtube,gallery,profile,timeline,projects,recruit,faq,social,space,divider,video,tape,badge,countdown,form}
export function BlockContent({block,context}:{block:Block;context:Context}){
 const def=blocks[block.type]
 const props=block.props
 if(def.empty?.(props)){
  if(!context.editing)return null
  if(!['button','heading','text'].includes(block.type))return <div className="block-empty">{block.type==='youtube'?'URLを貼り付け':block.type==='image'||block.type==='gallery'?'画像を選択':'内容を編集'}</div>
 }
 const s=block.style
 const fx=block.effect
 const typography=textStyle(block.typography)
 const textFlags=Object.fromEntries(Object.entries(typography).filter(([,value])=>value!==undefined).map(([key])=>[key.replace('--','data-'),true]))
 const phrase=block.typography?.phrase??(block.type==='heading'||block.type==='button')
 return <div className={`block-content block-${block.type}${phrase?' phrase-text':''}`} {...textFlags} data-block-id={block.id} data-effect={fx?.kind} data-hover={fx?.hover} style={{...typography,...{'--fx-duration':(fx?.duration??.55)+'s','--fx-delay':(fx?.delay??0)+'s','--fx-stagger':(fx?.stagger??0)+'s'} as CSSProperties,textAlign:s.align as CSSProperties['textAlign'],backgroundColor:s.bg||undefined,borderRadius:s.radius??undefined,padding:s.padding??undefined,boxShadow:s.shadow==='強'?'0 8px 0 #0007':s.shadow==='弱'?'var(--shadow)':undefined,border:s.border?`1px solid ${s.border}`:undefined}}>{def.render(props,{...context,phrase})}</div>
}
export function Background({section,context}:{section:Section;context:Context}){
 const b=section.background
 const poster=b.type==='video'?b.video?.poster:b.type==='image'?b.image:''
 const hasVideo=b.type==='video'&&b.video?.mp4&&b.video?.webm
 return <div className="section-background" aria-hidden="true" style={{backgroundColor:b.type==='none'?undefined:b.color,backgroundImage:b.type==='gradient'?b.gradient:undefined}}>
  {poster&&imagePath(poster)&&<img className="section-poster" src={context.asset(poster)} srcSet={imageSources(poster,context.asset)} sizes="100vw" fetchPriority={section.fullHeight?'high':undefined} alt="" loading={section.fullHeight?'eager':'lazy'}/>}
  {hasVideo&&!context.editing&&<video autoPlay muted loop playsInline preload="metadata" poster={poster?context.asset(poster):undefined} data-background-video data-mobile={b.videoOnMobile?'true':'false'}><source data-src={context.asset(b.video!.webm)} type="video/webm"/><source data-src={context.asset(b.video!.mp4)} type="video/mp4"/></video>}
  {b.overlay&&<div className="section-overlay" style={{backgroundColor:b.overlay.color,opacity:b.overlay.opacity}}/>}
 </div>
}
