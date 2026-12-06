import {blocks} from '../blocks'
import {columns,devices,newSection,uid,visible,type Block,type Device,type Site} from '../schema'
import {presets} from '../theme'
type Cells=[x:number,y:number,w:number,h:number]
type Piece={type:Block['type'];props?:Block['props'];pc:Cells;tablet:Cells;sp:Cells}
const piece=(type:Block['type'],pc:Cells,tablet:Cells,sp:Cells,props?:Block['props']):Piece=>({type,pc,tablet,sp,props})
const title=(text:string,pc:Cells=[0,0,12,3],tablet:Cells=[0,0,8,3],sp:Cells=[0,0,4,3],large=false)=>piece('heading',pc,tablet,sp,{text,size:large?'特大':'大'})
const content=(type:Block['type'],props:Block['props']={},h=5)=>piece(type,[0,3,12,h],[0,3,8,h],[0,3,4,h],props)
const labels=['YouTubeの登録者数','総再生数','活動年数']
const body=(html:string,pc:Cells,tablet:Cells,sp:Cells)=>piece('text',pc,tablet,sp,{html:'<p>'+html+'</p>'})
export const templates=[
 {id:'hero',name:'動画ヒーロー',pieces:[
  title('名前を記入',[0,0,9,6],[0,0,7,5],[0,0,4,5],true),
  body('活動の紹介を記入',[0,6,7,3],[0,5,7,3],[0,5,4,3]),
  piece('button',[0,9,4,3],[0,8,4,3],[0,8,4,3],{label:'募集要項を見る',href:'#recruit'}),
  piece('button',[4,9,4,3],[4,8,4,3],[0,11,4,3],{label:'応募する',href:'#apply',apply:true,variant:'線'})
 ]},
 {id:'portrait',name:'キャラクターヒーロー',pieces:[
  piece('image',[7,0,5,15],[4,0,4,13],[0,6,4,9],{src:'',fit:'contain',alt:'キャラクターの説明を記入'}),
  title('名前を記入',[0,2,7,6],[0,1,4,5],[0,0,4,3],true),
  body('紹介文を記入',[0,8,7,4],[0,6,4,4],[0,3,4,3])
 ]},
 {id:'stats',name:'実績',pieces:[title('実績'),content('stats',{items:labels.map(label=>({label,number:'',unit:''}))})]},
 {id:'timeline',name:'活動歴',pieces:[title('活動歴'),piece('timeline',[2,3,9,7],[1,3,7,7],[0,3,4,7],{items:[{time:'時期を記入',title:'活動名を記入',description:'内容を記入'}]})]},
 {id:'youtube',name:'動画',pieces:[title('動画'),content('youtube',{pc:3,tablet:2,sp:1},8)]},
 {id:'projects',name:'作ったもの',pieces:[title('作ったもの'),content('projects',{items:Array.from({length:3},()=>({src:'',title:'作品名を記入',description:'紹介文を記入',href:''}))},8)]},
 {id:'direction',name:'方向性',pieces:[title('活動の方向性を記入',[1,0,10,4],[0,0,8,4],[0,0,4,4]),body('補足を記入',[2,4,8,4],[1,4,6,4],[0,4,4,4])]},
 {id:'recruit',name:'募集要項',pieces:[title('募集要項',[0,0,4,3],[0,0,3,3],[0,0,4,3]),piece('recruit',[4,0,8,8],[3,0,5,8],[0,3,4,8],{items:['役割','条件','活動ペース'].map(label=>({label,value:'内容を記入'}))})]},
 {id:'faq',name:'FAQ',pieces:[title('よくある質問'),piece('faq',[2,3,9,6],[1,3,7,6],[0,3,4,6],{items:[{question:'質問を記入',answer:'回答を記入'},{question:'質問を記入',answer:'回答を記入'}]})]},
 {id:'apply',name:'応募',pieces:[title('応募方法',[0,0,4,3],[0,0,8,3],[0,0,4,3]),piece('button',[0,3,4,4],[0,3,8,3],[0,3,4,3],{label:'応募する',href:'',apply:true,size:'大'}),piece('form',[4,0,8,12],[0,6,8,10],[0,6,4,10])]},
 {id:'social',name:'SNSリンク',pieces:[title('SNSリンク'),content('social',{items:['YouTube','X','Discord'].map(name=>({name,href:''}))})]}
]
export function createTemplate(id:string,theme:Site['theme']['preset']){
 const section=newSection()
 const template=templates.find(item=>item.id===id)
 if(!template)return section
 section.anchor=template.id
 section.layoutCustomized={tablet:true,sp:true}
 section.padding=theme==='simple'?{pc:84,tablet:64,sp:44}:theme==='prank'?{pc:68,tablet:48,sp:34}:{pc:58,tablet:44,sp:30}
 if(id==='hero'||id==='portrait'){
  section.fullHeight=true
  section.background=id==='hero'?{type:'video',color:'#27311e',video:{mp4:'',webm:'',poster:'assets/hero.webp'},overlay:{color:'#10130f',opacity:.5},videoOnMobile:false}:{type:'color',color:presets[theme].surface}
 }
 if(theme==='prank'&&['stats','recruit','apply'].includes(id))section.decorations=[{id:uid('decor'),kind:'tape',value:'',position:{x:93,y:8,width:12},rotation:-14,opacity:.45,front:false,float:false}]
 if(theme==='block'&&id==='portrait')section.decorations=[{id:uid('decor'),kind:'cube',value:'',position:{x:75,y:44,width:25},rotation:-9,opacity:.15,front:false,float:false}]
 for(const entry of template.pieces){
  const id=uid('block')
  const props={...structuredClone(blocks[entry.type].defaults),...structuredClone(entry.props||{})}
  section.blocks.push({id,type:entry.type,props,visible:{...visible},style:{align:'left'}})
  for(const device of devices){const [x,y,w,h]=entry[device];section.layouts[device].push({i:id,x,y,w,h})}
 }
 return section
}
export function TemplateThumbnail({template,theme,device}:{template:typeof templates[number];theme:Site['theme']['preset'];device:Device}){
 const t=presets[theme]
 return <svg viewBox="0 0 160 84" aria-hidden="true">
  <rect width="160" height="84" fill={t.bg}/>
  {template.id==='hero'&&<path d="M0 77 50 50 70 58 114 22 160 40v44H0z" fill={t.accent2}/>}
  {template.pieces.map((part,i)=>{const [x,y,w,h]=part[device];const cell=144/columns[device];return <rect key={i} x={8+x*cell} y={11+y*4} width={Math.max(5,w*cell-4)} height={Math.min(32,h*4-2)} fill={part.type==='heading'||part.type==='button'?t.accent:part.type==='text'?t.muted:t.surface} rx={theme==='simple'?4:1} stroke={t.border}/>})}
 </svg>
}
