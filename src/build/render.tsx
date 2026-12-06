import type {CSSProperties} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'
import config from '../../site.config.json' with {type:'json'}
import {Analytics,Navigation} from '../blocks/navigation'
import {DecorationLayer} from '../blocks/decorations'
import {Background,BlockContent,blocks} from '../blocks'
import {imagePath,safeLink} from '../blocks/shared'
import {devices,getLayout,schema,type Page,type Site} from '../schema'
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
 const baseCss=(await readFile('src/runtime/site.css','utf8')).split('\n').flatMap(line=>{
  const marker=line.match(/^\/\* only:([a-z,]+) \*\//)
  return !marker?[line]:marker[1].split(',').some(type=>activeTypes.has(type))?[line.slice(marker[0].length)]:[]
 }).join('\n')
 const context={asset,link,settings:site.settings}
 const description=page.seo.description
 const ogImage=page.seo.ogImage||'assets/ogp-home.png'
 await ogMetadata(ogImage)
 const pageFonts=fontCss??previewFontCss(site,page,basePath)
 const sections=page.sections.filter(s=>devices.some(d=>s.visible[d])).map((s,si)=>{
  const list=s.blocks.filter(b=>!blocks[b.type].empty?.(b.props)&&devices.some(d=>b.visible[d]))
  if(!list.length&&!s.decorations?.length)return null
  const sid='section-'+si
  const layout=Object.fromEntries(devices.map(d=>[d,new Map(getLayout(s,d).map(l=>[l.i,l]))]))
  for(const [di,device] of devices.entries()){
   const media=di===1?'(max-width:1023px)':di===2?'(max-width:639px)':'(min-width:1024px)'
   const lines=[s.visible[device]?'':`.${sid}{display:none}`]
   const occupied=new Set<number>()
   for(const b of list){
    const l=layout[device].get(b.id)
    if(l)for(let row=l.y;row<l.y+l.h;row++)occupied.add(row)
   }
   const sorted=[...occupied].sort((a,b)=>a-b)
   for(const [i,b] of list.entries()){
    const l=layout[device].get(b.id)
    lines.push(l?`.${sid} .item-${i}{grid-column:${l.x+1}/span ${l.w};grid-row:${sorted.indexOf(l.y)+1}/span ${l.h}}`:`.${sid} .item-${i}{display:none}`)
   }
   css.push(`@media ${media}{${lines.join('')}}`)
  }
  const style=Object.fromEntries(devices.flatMap(d=>[[`--gap-${d}`,s.gap[d]+'px'],[`--pad-${d}`,s.padding[d]+'px']])) as CSSProperties
  return <section key={s.id} id={s.anchor||undefined} className={`site-section ${sid} width-${s.width} ${s.fullHeight?'full-height':''} ${s.anchor==='top'||s.fullHeight&&s.background.type==='video'?'hero-section':''}`} style={style}><Background section={s} context={context}/><DecorationLayer items={s.decorations} context={context}/><div className="section-inner">{s.anchor==='top'&&<div className="hero-kicker">RU.FU / RECRUIT</div>}<div className="public-grid">{list.map((b,i)=><div key={b.id} className={`grid-block item-${i}`}><BlockContent block={b} context={context}/></div>)}</div></div></section>
 })
 const home=site.pages.find(entry=>entry.slug==='')||site.pages[0]
 const uri=canonical(page.slug)
 const absoluteImage=config.baseUrl.replace(/\/$/,'')+'/'+ogImage
 const document=<html className="public" lang={site.site.lang}><head><meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/><title>{page.title}</title><meta name="description" content={description}/><meta name="theme-color" content={t.bg}/>{(page.seo.noindex||preview||notFound)&&<meta name="robots" content="noindex"/>}<meta property="og:type" content="website"/><meta property="og:title" content={page.title}/><meta property="og:description" content={description}/><meta property="og:url" content={uri}/><meta property="og:image" content={absoluteImage}/><meta property="og:image:width" content="1200"/><meta property="og:image:height" content="630"/><meta name="twitter:card" content="summary_large_image"/><meta name="twitter:title" content={page.title}/><meta name="twitter:description" content={description}/><meta name="twitter:image" content={absoluteImage}/><link rel="canonical" href={uri}/><link rel="icon" href={asset(site.site.favicon)}/><link rel="apple-touch-icon" href={asset(site.site.favicon)}/><style dangerouslySetInnerHTML={{__html:(pageFonts+baseCss).replace(/\n\s*/g,'')+css.join('')}}/><script src={basePath+'/assets/site.'+runtimeKey(page)+'.js'} defer/>{!preview&&<Analytics settings={site.settings}/>}</head><body className="site-scope" data-theme={site.theme.preset} data-recruitment={site.settings?.recruitment?.status||'open'} data-deadline={site.settings?.recruitment?.deadline?site.settings.recruitment.deadline+':00+09:00':undefined} data-disable-apply={site.settings?.recruitment?.disable?'yes':undefined} style={themeStyle(site.theme) as CSSProperties}><Navigation site={site} home={home} context={context} root={basePath+'/'}/><main>{notFound?<section className="site-section" style={{paddingBlock:'60px'}}><h1>ページが見つかりません</h1><a href={basePath+'/'}>トップへ戻る</a></section>:sections}</main><footer className="site-footer">© {site.site.name}</footer></body></html>
 return '<!doctype html>'+renderToStaticMarkup(document)
}
