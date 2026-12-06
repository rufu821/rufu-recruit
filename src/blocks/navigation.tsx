import type {Page,Site} from '../schema'
import {statusLabels} from './additions'
import type {Context} from './shared'
export function Navigation({site,home,context,root}:{site:Site;home:Page;context:Context;root:string}){
 const menu=site.settings?.menu
 const status=site.settings?.recruitment?.status||'open'
 const entries=menu?.items??[['profile','プロフィール'],['recruit','募集要項'],['apply','応募方法']].filter(([id])=>home.sections.some(s=>s.anchor===id)).map(([id,label])=>({href:'/#'+id,label}))
 const action=menu?.action
 const logo=menu?.logo===undefined?site.site.favicon:menu.logo
 const links=(mobile=false)=><>{entries.map((item,i)=>{
  const href=context.link(item.href)
  return href&&<a key={i} href={href} className={item.href.endsWith('#apply')?'nav-action':undefined}>{item.label}</a>
 })}{action&&context.link(action.href)&&<a className="nav-action" data-apply href={context.link(action.href)}>{action.label||'応募する'}</a>}{mobile&&menu?.badge&&<span className="recruit-badge" data-recruit-badge>{statusLabels[status]}</span>}</>
 return <header className={`site-header${menu?.background==='transparent'?' nav-transparent':''}`} data-site-header data-autohide={menu?.hide?'yes':undefined}>
  <a className="site-brand" href={root}>{logo&&context.asset(logo)&&<img src={context.asset(logo)} alt="" width="31" height="31"/>}{menu?.label||site.site.name}</a>
  {menu?.badge&&<span className="recruit-badge header-badge" data-recruit-badge>{statusLabels[status]}</span>}
  <nav className="site-nav" aria-label="サイト内リンク">{links()}</nav>
  <button type="button" className="nav-toggle" aria-controls="mobile-menu" aria-expanded="false" aria-label="メニューを開く"><svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2"/></svg></button>
  <dialog id="mobile-menu" className="mobile-menu"><div><button type="button" data-menu-close aria-label="メニューを閉じる" autoFocus>×</button><nav aria-label="スマホ用メニュー">{links(true)}</nav></div></dialog>
 </header>
}
export function Analytics({settings}:{settings:Site['settings']}){
 const a=settings?.analytics
 if(!a?.id)return null
 return a.service==='goatcounter'?<script data-goatcounter={`https://${a.id}.goatcounter.com/count`} src="https://gc.zgo.at/count.js" async/>:<script src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({token:a.id})} defer/>
}
