import type {CSSProperties} from 'react'
import {parseYouTube} from '../schema/youtube'
import {define,field,imagePath} from './shared'
export default define({label:'YouTube',defaults:{items:[],mode:'カードのグリッド',shape:'wide',pc:3,tablet:2,sp:1},fields:[field('items','YouTube URL','youtube'),field('mode','表示形式','select',['1本を大きく','カードのグリッド','横スライド']),field('shape','Shortsカード','select',['wide','original']),field('dialog','拡大プレーヤーで再生','boolean'),field('pc','PC列数','number'),field('tablet','タブレット列数','number'),field('sp','スマホ列数','number')],empty:p=>!p.items?.some((v:any)=>parseYouTube(v.url)),render(p,c){
 const items=(p.items||[]).flatMap((v:any)=>{const yt=parseYouTube(v.url);return yt?[{...v,...yt}]:[]})
 const slide=p.mode==='横スライド'&&items.length>1,single=p.mode==='1本を大きく'
 const limit=(columns:number)=>(single?1:Math.max(1,Math.min(items.length,columns)))
 return <div className="r-youtube">{slide&&<div className="slide-controls"><button type="button" data-slide="-1" aria-label="前の動画">←</button><button type="button" data-slide="1" aria-label="次の動画">→</button></div>}<div className={slide?'video-strip':'media-grid'} style={{'--pc':limit(p.pc??3),'--tablet':limit(p.tablet??2),'--sp':limit(p.sp??1)} as CSSProperties}>{(single?items.slice(0,1):items).map((v:any,i:number)=>{
 const query=new URLSearchParams({autoplay:'1'})
 if(v.start)query.set('start',String(v.start))
 if(v.list){query.set('list',v.list);if(!v.id)query.set('listType','playlist')}
 const embed=`https://www.youtube-nocookie.com/embed/${v.id||'videoseries'}?${query}`
 const fallback=v.id?`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`:''
 const automatic=/^https:\/\/(?:i\.ytimg\.com|img\.youtube\.com)\//.test(v.thumbnail)?v.thumbnail:fallback
 const custom=imagePath(v.customThumbnail)
 const thumbnail=custom?c.asset(custom):automatic
 const short=v.short&&p.shape==='original'
 return <article key={i}>
  <a className={`video-thumb ${short?'short':''}`} href={c.editing?undefined:v.url}
   target={!c.editing&&p.dialog?'_blank':undefined} rel={!c.editing&&p.dialog?'noopener noreferrer':undefined}
   data-embed={c.editing||v.blocked?undefined:embed} data-video-dialog={!c.editing&&p.dialog?true:undefined}
   aria-label={v.title||'YouTubeで再生'}>
   {thumbnail&&<img src={thumbnail} data-fallback={custom?automatic:fallback} data-custom-thumbnail={custom?true:undefined} width={short?360:640} height={short?640:360} loading="lazy" alt=""/>}
   <span aria-hidden="true">▶</span>
  </a>
  <p>{v.title||'YouTube'}{v.blocked&&' · YouTubeで見る'}</p>
 </article>
 })}</div></div>
}})
