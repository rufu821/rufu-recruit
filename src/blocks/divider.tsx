import {define,field} from './shared'
export default define({label:'区切り線',defaults:{variant:'線'},fields:[field('variant','種類','select',['線','ドット','ブロック風'])],render:p=><hr className={`r-divider ${p.variant==='ドット'?'dotted':p.variant==='ブロック風'?'pixel':''}`}/>})
