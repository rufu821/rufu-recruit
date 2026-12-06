import {Phrase} from './typography'
import {define,field,safeLink} from './shared'
export default define({label:'ボタン',defaults:{label:'ボタン',href:'',variant:'塗り',size:'標準',icon:'なし'},fields:[field('label','ラベル'),field('apply','応募ボタン','boolean'),field('href','リンク','link'),field('variant','種類','select',['塗り','線','テキスト']),field('size','サイズ','select',['小','標準','大']),field('icon','アイコン','select',['なし','下矢印','右矢印','外部リンク'])],empty:p=>!safeLink(p.href)||!p.label,render(p,c){
 const label=c.inline?.('label',p.label)??(c.phrase?<Phrase text={p.label}/>:p.label)
 const icon=({'下矢印':'M12 4v15m-6-6 6 6 6-6','右矢印':'M4 12h15m-6-6 6 6-6 6','外部リンク':'M7 17 17 7M7 7h10v10'} as Record<string,string>)[p.icon]
 const contents=<>{label}{icon&&<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={icon}/></svg>}</>
 const classes=`r-button ${p.variant==='線'?'outline':p.variant==='テキスト'?'plain':''} ${p.size==='大'?'large':p.size==='小'?'small':''}`
 return c.editing?<span className={classes}>{contents}</span>:<a className={classes} href={c.link(p.href)} data-apply={p.apply||p.href==='#apply'?true:undefined}>{contents}</a>
}})
