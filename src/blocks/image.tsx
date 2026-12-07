import type {CSSProperties} from 'react'
import {define,field,Picture,imagePath,photoData} from './shared'
export default define({label:'画像',defaults:{src:'',alt:'',fit:'cover',ratio:'auto',radius:0,href:''},fields:[field('src','画像','asset'),field('alt','代替テキスト'),field('ratio','縦横比','select',['auto','16:9','4:3','1:1','9:16']),field('fit','トリミング','select',['cover','contain']),field('radius','角丸','number'),field('href','リンク','link'),field('zoom','タップで拡大','boolean'),field('sequence','ページ内の画像を続けて見る','boolean'),field('alternate','表情差分画像','asset')],empty:p=>!imagePath(p.src),render(p,c){
 const src=<Picture path={p.src} alt={p.alt} c={c} cover={p.fit==='cover'}/>
 const href=p.zoom?c.asset(p.src):c.link(p.href)
 const pictures=<>{src}{imagePath(p.alternate)&&<span className="alternate-photo"><img src={c.asset(p.alternate)} alt=""/></span>}</>
 const ratio=p.ratio&&p.ratio!=='auto'?p.ratio.replace(':',' / '):undefined
 return <div className="r-image" style={{borderRadius:Number(p.radius)||0,'--image-ratio':ratio} as CSSProperties}>{href?<a href={href} {...(p.zoom?photoData(p.src,c,p.sequence):{})} aria-label={p.zoom?p.alt||'画像を拡大':undefined}>{pictures}</a>:pictures}{p.alternate&&href&&<button type="button" className="alternate-toggle" data-alternate-toggle aria-pressed="false">画像を切り替え</button>}</div>
}})
