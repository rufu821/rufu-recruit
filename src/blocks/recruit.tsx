import {define,field,list} from './shared'
export default define({label:'募集要項',defaults:{items:[{label:'役割',value:'内容を記入'}]},fields:[list('募集項目',[field('label','項目名'),field('value','内容','textarea')])],render:p=><dl className="r-recruit">{(p.items||[]).map((v:any,i:number)=><div key={i}><dt>{v.label}</dt><dd>{v.value}</dd></div>)}</dl>})
