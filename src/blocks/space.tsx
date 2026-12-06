import {define,field} from './shared'
export default define({label:'余白',defaults:{height:24},fields:[field('height','高さ','number')],render:p=><div aria-hidden="true" style={{minHeight:Number(p.height)||0}}/>})
