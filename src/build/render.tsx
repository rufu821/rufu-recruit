import type {CSSProperties} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'
import config from '../../site.config.json' with {type:'json'}
import {Analytics,Navigation} from '../blocks/navigation'
import {DecorationLayer} from '../blocks/decorations'
import {Background,BlockContent,blocks} from '../blocks'
import {imagePath,safeLink} from '../blocks/shared'
import {columns,compactSection,devices,fitLayout,getLayout,heightRows,mediaBlock,rowPixels,schema,sectionPadding,sectionWidth,widths,type Block,type Device,type Layout,type Page,type Section,type Site} from '../schema'
import {parseYouTube} from '../schema/youtube'
import {themeStyle,tokens} from '../theme'
import {previewFontCss} from '../theme/fonts'
import {runtimeKey} from '../runtime/chunks'
import {sanitize} from '../server/sanitize'

export const basePath=config.basePath.replace(/\/$/,'')
export const asset=(path:string)=>imagePath(path)?basePath+'/'+path:''
export const link=(path:string)=>{
 const value=safeLink(path)
 return value.startsWith('/')?basePath+value:value
}
export const canonical=(slug:string)=>config.baseUrl.replace(/\/$/,'')+'/'+(slug?slug+'/':'')
function ratioValue(value:unknown,fallback:number){
 if(typeof value!=='string'||!/^\d+:\d+$/.test(value))return fallback
 const [width,height]=value.split(':').map(Number)
 return width&&height?width/height:fallback
}
function estimateHeight(block:Block,item:Layout,section:Section,device:Device,imageRatios:Map<string,number>){
 const gap=section.gap[device]
 const props=block.props
 const inner=Math.min(sectionWidth(section),widths[device]-2*sectionPadding(device))
 const width=Math.max(1,(inner+gap)*item.w/columns[device]-gap-2*(block.style.padding||0))
 let pixels=rowPixels(Math.min(item.h,3),gap)
 if(block.type==='image')pixels=width/ratioValue(props.ratio,imageRatios.get(props.src)||16/10)
 if(block.type==='video')pixels=width/ratioValue(props.ratio,imageRatios.get(props.cover||props.poster)||16/9)+(props.caption?26:0)
 if(block.type==='gallery'||block.type==='youtube'){
  const youtube=block.type==='youtube'
  const items=(props.items||[]).filter((item:{src?:string;url?:string})=>youtube?parseYouTube(item.url||''):imagePath(item.src||''))
  const single=youtube&&props.mode==='1本を大きく'
  const slide=youtube&&props.mode==='横スライド'&&items.length>1
  const preferred=props[device]??(device==='pc'?3:device==='tablet'?2:1)
  const count=single||slide?1:Math.max(1,Math.min(preferred,items.length))
  const cardWidth=slide?Math.min(width*.82,360):Math.max(1,(width-(count-1)*12)/count)
  const rows=single||slide?1:Math.max(1,Math.ceil(items.length/count))
  const tall=youtube&&props.shape==='original'&&items.some((item:{url:string})=>parseYouTube(item.url)?.short)
  pixels=rows*(cardWidth/(tall?9/16:youtube?16/9:16/10)+(youtube?28:0))+(rows-1)*12+(slide?40:0)
 }
 if(block.type==='space')pixels=Number(props.height)||0
 return Math.max(item.fixedHeight?item.h:1,heightRows(pixels+2*(block.style.padding||0),gap))
}
export async function readSite(){return sanitize(schema.parse(JSON.parse(await readFile('content/site.json','utf8'))))}
export async function ogMetadata(path:string){
 if(!imagePath(path)||!/[.](png|jpe?g)$/i.test(path))throw Error('OGP画像にはPNGまたはJPEGを指定してください')
 const bytes=await readFile('content/'+path)
 const metadata=await sharp(bytes).metadata()
 if(bytes.length>5*1024*1024||metadata.width!==1200||metadata.height!==630)throw Error('OGP画像は1200×630、5MB以下にしてください')
 return metadata
}
export async function renderPage(site:Site,page:Page,{preview=false,notFound=false,fontCss}:{preview?:boolean;notFound?:boolean;fontCss?:string}={}){
 const t=tokens(site.theme)
 const css:string[]=[]
 const activeTypes=new Set<string>(page.sections.flatMap(section=>section.blocks.filter(block=>!blocks[block.type].empty?.(block.props)).map(block=>block.type)))
 const styles=await readFile('src/runtime/site.css','utf8')
 const recruitmentStyles=page.appearance==='recruitment'
  ?(await readFile('src/runtime/recruitment.css','utf8')).replaceAll('url("/assets/',`url("${basePath}/assets/`)
  :''
 const baseCss=(styles+'\n'+recruitmentStyles).split('\n').flatMap(line=>{
  const marker=line.match(/^\/\* only:([a-z,]+) \*\//)
  return !marker?[line]:marker[1].split(',').some(type=>activeTypes.has(type))?[line.slice(marker[0].length)]:[]
 }).join('\n')
 const pagePath=page.slug?'/'+page.slug+'/':'/'
 const currentPageLink=(path:string)=>!notFound&&path?.startsWith(pagePath+'#')?link(path.slice(pagePath.length)):link(path)
 const context={asset,link:currentPageLink,settings:site.settings}
 const description=page.seo.description
 const ogImage=page.seo.ogImage||'assets/ogp-home.png'
 await ogMetadata(ogImage)
 const pageFonts=fontCss??previewFontCss(site,page,basePath)
 const assets=[...new Set(page.sections.flatMap(s=>s.blocks.flatMap(b=>b.type==='image'?[b.props.src]:b.type==='video'?[b.props.cover||b.props.poster]:[])).filter(imagePath))]
 const imageRatios=new Map(await Promise.all(assets.map(async path=>{
  const size=await sharp('content/'+path).metadata().catch(()=>null)
  return [path,size?.width&&size.height?size.width/size.height:0] as const
 })))
 const sections=page.sections.filter(s=>devices.some(d=>s.visible[d])).map((s,si)=>{
  const recruitmentHero=page.appearance==='recruitment'&&s.anchor==='top'
  const poster=recruitmentHero
   ? s.blocks.find(block=>block.id==='recruit_hero_poster'&&block.type==='image'&&imagePath(block.props.src)&&devices.some(d=>block.visible[d]))
   : undefined
  const stageAvatars=recruitmentHero
   ? s.decorations?.filter(item=>item.kind==='image'&&item.id.startsWith('recruit-avatar-'))
   : undefined
  const hasStage=Boolean(stageAvatars?.length)
  const list=s.blocks.filter(b=>b!==poster&&(!hasStage||b.id!=='recruit_avatar_space')&&!blocks[b.type].empty?.(b.props)&&devices.some(d=>b.visible[d]))
  if(!list.length&&!s.decorations?.length&&!poster)return null
  const sid='section-'+si
  const compact=compactSection(s)
  const blocksById=new Map(list.map(block=>[block.id,block]))
  for(const [di,device] of devices.entries()){
   const media=di===1?'(640px <= width < 1024px)':di===2?'(width < 640px)':'(width >= 1024px)'
   const lines=[s.visible[device]?'':`.${sid}{display:none}`]
   if(poster&&!poster.visible[device])lines.push(`.public .${sid} .recruitment-poster{display:none}.public .${sid} .section-inner{grid-template-columns:minmax(0,1fr)}`)
   const shown=getLayout(s,device).filter(item=>blocksById.has(item.i))
   const fitted=compact?fitLayout(shown,item=>estimateHeight(blocksById.get(item.i)!,item,s,device,imageRatios),true):shown
   const layout=new Map(fitted.map(item=>[item.i,item]))
   const occupied=new Set<number>()
   for(const l of fitted){
    if(compact){occupied.add(l.y);occupied.add(l.y+l.h)}
    else for(let row=l.y;row<l.y+l.h;row++)occupied.add(row)
   }
   const sorted=[...occupied].sort((a,b)=>a-b)
   for(const [i,b] of list.entries()){
    const l=layout.get(b.id)
    if(!l){lines.push(`.${sid} .item-${i}{display:none}`);continue}
    const start=sorted.indexOf(l.y)+1
    const row=compact?`${start}/${sorted.indexOf(l.y+l.h)+1}`:`${start}/span ${l.h}`
    const trailing=compact&&l.y+l.h!==sorted.at(-1)?'padding-block-end:var(--gap);':''
    const original=shown.find(item=>item.i===b.id)
    const minimum=compact&&original?.fixedHeight&&!mediaBlock(b.type)?`min-block-size:${rowPixels(original.h,s.gap[device])}px;`:''
    lines.push(`.${sid} .item-${i}{grid-column:${l.x+1}/span ${l.w};grid-row:${row};${trailing}${minimum}}`)
   }
   css.push(`@media ${media}{${lines.join('')}}`)
  }
  const style=Object.fromEntries(devices.flatMap(d=>[[`--gap-${d}`,s.gap[d]+'px'],[`--pad-${d}`,s.padding[d]+'px']])) as CSSProperties
  const content=<div className={`public-grid${compact?' compact-grid':''}`}>{list.map((b,i)=><div key={b.id} className={`grid-block item-${i}`}><BlockContent block={b} context={context}/></div>)}</div>
  return <section key={s.id} id={s.anchor||undefined} data-section={s.anchor||undefined} className={`site-section ${sid} width-${s.width} ${s.fullHeight?'full-height':''} ${s.anchor==='top'||s.fullHeight&&s.background.type==='video'?'hero-section':''}${poster?' recruitment-hero-with-poster':''}`} style={style}>
   {!hasStage&&!poster&&<Background section={s} context={context}/>}
   <DecorationLayer items={hasStage?s.decorations?.filter(item=>!stageAvatars?.includes(item)):s.decorations} context={context}/>
   <div className="section-inner">
    {s.anchor==='top'&&page.appearance!=='recruitment'&&<div className="hero-kicker">RU.FU / RECRUIT</div>}
    {poster&&<div className="recruitment-poster">
     <figure className="recruitment-poster-frame">
      <img src={asset(poster.props.src)} alt={poster.props.alt??''} fetchPriority="high" decoding="async"/>
     </figure>
     <DecorationLayer items={stageAvatars} context={context}/>
    </div>}
    {s.disclosure?<details className="section-disclosure"><summary><span>{s.disclosure}</span><span className="disclosure-arrow" aria-hidden="true">↓</span></summary><div className="disclosure-content">{content}</div></details>:content}
   </div>
   {hasStage&&!poster&&<div className="recruitment-stage" aria-hidden="true">
    <Background section={s} context={context}/><DecorationLayer items={stageAvatars} context={context}/>
   </div>}
  </section>
 })
 const home=site.pages.find(entry=>entry.slug==='')||site.pages[0]
 const uri=canonical(page.slug)
 const absoluteImage=config.baseUrl.replace(/\/$/,'')+'/'+ogImage
 const document=<html className="public" lang={site.site.lang}><head><meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/><title>{page.title}</title><meta name="description" content={description}/><meta name="theme-color" content={t.bg}/>{(page.seo.noindex||preview||notFound)&&<meta name="robots" content="noindex"/>}<meta property="og:type" content="website"/><meta property="og:title" content={page.title}/><meta property="og:description" content={description}/><meta property="og:url" content={uri}/><meta property="og:image" content={absoluteImage}/><meta property="og:image:width" content="1200"/><meta property="og:image:height" content="630"/><meta name="twitter:card" content="summary_large_image"/><meta name="twitter:title" content={page.title}/><meta name="twitter:description" content={description}/><meta name="twitter:image" content={absoluteImage}/><link rel="canonical" href={uri}/><link rel="icon" href={asset(site.site.favicon)}/><link rel="apple-touch-icon" href={asset(site.site.favicon)}/><style dangerouslySetInnerHTML={{__html:(pageFonts+baseCss).replace(/\n\s*/g,'')+css.join('')}}/><script src={basePath+'/assets/site.'+runtimeKey(page)+'.js'} defer/>{!preview&&<Analytics settings={site.settings}/>}</head><body className="site-scope" data-layout={page.appearance} data-theme={site.theme.preset} data-recruitment={site.settings?.recruitment?.status||'open'} data-deadline={site.settings?.recruitment?.deadline?site.settings.recruitment.deadline+':00+09:00':undefined} data-disable-apply={site.settings?.recruitment?.disable?'yes':undefined} style={themeStyle(site.theme) as CSSProperties}><Navigation site={site} home={home} context={context} root={basePath+'/'}/><main>{notFound?<section className="site-section" style={{paddingBlock:'60px'}}><h1>ページが見つかりません</h1><a href={basePath+'/'}>トップへ戻る</a></section>:sections}</main><footer className="site-footer">© {site.site.name}</footer></body></html>
 return '<!doctype html>'+renderToStaticMarkup(document)
}
