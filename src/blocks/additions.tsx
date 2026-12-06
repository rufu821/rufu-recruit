import type {CSSProperties} from 'react'
import {define,field,imagePath} from './shared'
export const video=define({
 label:'動画',defaults:{mp4:'',webm:'',poster:'',cover:'',ratio:'auto',controls:true,autoplay:false,loop:false,muted:false,start:0,caption:''},
 fields:[field('mp4','動画ファイル','movie'),field('cover','サムネイル','asset'),field('ratio','比率','select',['auto','16:9','9:16','1:1','4:5']),field('controls','再生ボタンを表示','boolean'),field('autoplay','ミュートで自動再生','boolean'),field('loop','ループ','boolean'),field('muted','ミュート','boolean'),field('start','開始位置（秒）','number'),field('caption','キャプション')],
 empty:p=>!imagePath(p.mp4),
 render:(p,c)=><figure className="r-movie"><video style={{aspectRatio:p.ratio==='auto'?undefined:p.ratio?.replace(':',' / ')}} data-movie data-auto={p.autoplay?'yes':undefined} data-start={p.start||0} controls={p.controls!==false} muted={p.muted||p.autoplay} loop={p.loop} playsInline preload="none" poster={c.asset(p.cover||p.poster||'')||undefined} aria-label={p.caption||'動画'}>{p.webm&&<source data-src={c.asset(p.webm)} type="video/webm"/>}<source data-src={c.asset(p.mp4)} type="video/mp4"/></video>{p.caption&&<figcaption>{p.caption}</figcaption>}</figure>
})
export const tape=define({
 label:'テープ',defaults:{text:'MEMBER WANTED',separator:' / ',speed:35,direction:'left',tilt:0,ink:'#1e261b',bg:'#afd183',pattern:false,wide:false},
 fields:[field('text','テキスト'),field('separator','区切り記号'),field('speed','速さ','number'),field('direction','向き','select',['left','right']),field('tilt','傾き（度）','signed'),field('ink','文字色','color'),field('bg','背景色','color'),field('pattern','斜めストライプ','boolean'),field('wide','画面幅いっぱい','boolean')],
 render:(p)=><div className={'tape-clip'+(p.wide?' tape-wide':'')}><div className={'r-tape'+(p.pattern?' stripes':'')} style={{'--tape-ink':p.ink,'--tape-bg':p.bg,'--tilt':(p.tilt||0)+'deg','--speed':(1100/Math.max(1,p.speed||35))+'s','--direction':p.direction==='right'?'reverse':'normal'} as CSSProperties}><span className="sr-only">{p.text}</span><div className="tape-track" aria-hidden="true">{[0,1].map(group=><div key={group}>{Array.from({length:12},(_,i)=><span key={i}>{p.text}{p.separator}</span>)}</div>)}</div></div></div>
})
export const statusLabels={open:'募集中',pending:'準備中',closed:'募集は締め切りました'}
export const badge=define({label:'バッジ',defaults:{},fields:[],render:(_,c)=><span className="recruit-badge" data-recruit-badge>{statusLabels[c.settings?.recruitment?.status||'open']}</span>})
export const countdown=define({label:'カウントダウン',defaults:{},fields:[],render:()=> <div className="recruit-countdown" data-countdown>締切日時を設定してください</div>})
export function formUrl(input:string){
 try{
  const url=new URL(input)
  if(url.protocol!=='https:')return null
  if(url.hostname==='forms.gle'&&/^\/[\w-]+\/?$/.test(url.pathname))return {href:url.href,embed:''}
  if(url.hostname!=='docs.google.com'||!/^\/forms\/(?:u\/\d+\/)?d\/(?:e\/)?[\w-]+\/(?:viewform|edit)\/?$/.test(url.pathname))return null
  url.pathname=url.pathname.replace(/\/edit\/?$/,'/viewform')
  const href=url.href
  url.searchParams.set('embedded','true')
  return {href,embed:url.href}
 }catch{return null}
}
export const form=define({
 label:'フォーム',defaults:{url:'',pc:650,tablet:650,sp:700},fields:[field('url','GoogleフォームのURL','link'),field('pc','PCの高さ','number'),field('tablet','タブレットの高さ','number'),field('sp','スマホの高さ','number')],empty:p=>!formUrl(p.url),
 render:(p,c)=>{const url=formUrl(p.url);if(!url)return null;return <div className="r-form" style={{'--pc-height':(p.pc||650)+'px','--tablet-height':(p.tablet||650)+'px','--sp-height':(p.sp||700)+'px'} as CSSProperties}>{url.embed&&!c.editing&&<iframe title="応募フォーム" src={url.embed} loading="lazy"/>}<a className="r-button outline" href={url.href} target="_blank" rel="noopener noreferrer">別タブで開く</a></div>}
})
