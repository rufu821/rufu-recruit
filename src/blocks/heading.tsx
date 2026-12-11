import {Fragment} from 'react'
import {Phrase} from './typography'
import {define,field} from './shared'
export default define({label:'見出し',defaults:{text:'見出し',level:'h2',size:'標準',align:'左',decoration:'なし'},fields:[field('text','テキスト'),field('level','タグ','select',['h1','h2','h3','h4']),field('size','文字サイズ','select',['小','標準','大','特大']),field('align','揃え','select',['左','中央','右']),field('decoration','装飾','select',['なし','下線','ブロック風'])],empty:p=>!p.text,render(p,c){
 const Tag=String(p.level).match(/^h[1-4]$/)?p.level:'h2'
 const content=c.inline?.('text',p.text)??String(p.text).split('\n').map((line,index)=><Fragment key={index}>
  {index>0&&<br/>}{c.phrase?<Phrase text={line}/>:line}
 </Fragment>)
 return <Tag className={`r-heading ${p.size==='特大'?'hero-title':p.size==='大'?'heading-large':p.size==='小'?'heading-small':''} ${p.decoration==='下線'?'heading-line':p.decoration==='ブロック風'?'heading-frame':''}`} style={{textAlign:({'左':'left','中央':'center','右':'right'} as const)[p.align as '左']}}>{content}</Tag>
}})
