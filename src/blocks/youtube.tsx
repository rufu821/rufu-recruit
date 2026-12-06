import type {CSSProperties} from 'react'
import {parseYouTube} from '../schema/youtube'
import {define,field} from './shared'
export default define({label:'YouTube',defaults:{items:[],mode:'カードのグリッド',pc:3,tablet:2,sp:1},fields:[field('items','YouTube URL','youtube'),field('mode','表示形式','select',['1本を大きく','カードのグリッド','横スライド']),field('pc','PC列数','number'),field('tablet','タブレット列数','number'),field('sp','スマホ列数','number')],empty:p=>!p.items?.some((v:any)=>parseYouTube(v.url)),render(p){
 const items=(p.items||[]).flatMap((v:any)=>{const yt=parseYouTube(v.url);return yt?[{...v,...yt}]:[]})
 const slide=p.mode==='横スライド',single=p.mode==='1本を大きく'
 return <div className="r-youtube">{slide&&<div className="slide-controls"><button type="button" data-slide="-1" aria-label="前の動画">←</button><button type="button" data-slide="1" aria-label="次の動画">→</button></div>}<div className={slide?'video-strip':'media-grid'} style={{'--pc':single?1:p.pc,'--tablet':single?1:p.tablet,'--sp':single?1:p.sp} as CSSProperties}>{(single?items.slice(0,1):items).map((v:any,i:number)=>{
 const query=new URLSearchParams({autoplay:'1'})
 if(v.start)query.set('start',String(v.start))
 if(v.list){query.set('list',v.list);if(!v.id)query.set('listType','playlist')}
 const embed=`https://www.youtube-nocookie.com/embed/${v.id||'videoseries'}?${query}`
 const fallback=v.id?`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`:''
 const thumbnail=v.id?`https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`:/^https:\/\/(?:i\.ytimg\.com|img\.youtube\.com)\//.test(v.thumbnail)?v.thumbnail:''
 return <article key={i}><a className={`video-thumb ${v.short?'short':''}`} href={v.url} data-embed={v.blocked?undefined:embed} aria-label={v.title||'YouTubeで再生'}>{thumbnail&&<img src={thumbnail} data-fallback={fallback} width={v.short?360:640} height={v.short?640:360} loading="lazy" alt=""/>}<span aria-hidden="true">▶</span></a><p>{v.title||'YouTube'}{v.blocked&&' · YouTubeで見る'}</p></article>
 })}</div></div>
}})
