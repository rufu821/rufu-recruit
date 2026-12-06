import {define,field,list} from './shared'
export default define({label:'よくある質問',defaults:{items:[{question:'質問を記入',answer:'回答を記入'}]},fields:[list('質問',[field('question','質問'),field('answer','回答','textarea')])],render:p=><div className="r-faq">{(p.items||[]).map((v:any,i:number)=><details key={i}><summary>{v.question}</summary><p>{v.answer}</p></details>)}</div>})
