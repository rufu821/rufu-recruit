import {phraseHtml} from './typography'
import {define,field} from './shared'
export default define({label:'文章',defaults:{html:'<p>ここに文章を書く</p>'},fields:[field('html','文章','rich')],empty:p=>!p.html,render:(p,c)=><div className="r-text">{c.inline?.('html',p.html,true)??<div dangerouslySetInnerHTML={{__html:c.phrase?phraseHtml(p.html):p.html}}/>}</div>})
