import {writeFile} from 'node:fs/promises'
import {blocks} from '../blocks'
import {newSection,visible,type Block,type Section,type Site} from '../schema'
let count=0
function section(anchor:string, entries:[Block['type'],Record<string,unknown>,number?,number?,number?][],extra:Partial<Section>={}){
 const s={...newSection(),id:'sec_'+anchor,anchor,...extra}
 let y=0
 for(const [type,props,w=12,h=2,x=0] of entries){
  const id='b_'+anchor+'_'+(++count)
  s.blocks.push({id,type,props:{...blocks[type].defaults,...props},visible:{...visible},style:{align:'left'}})
  s.layouts.pc.push({i:id,x,y:x?Math.max(0,y-h):y,w,h})
  if(!x)y+=h
 }
 return s
}
const title=(text:string):[Block['type'],Record<string,unknown>]=>['heading',{text,size:'大'}]
const sections=[
 section('top',[
  ['heading',{text:'るふ',level:'h1',size:'特大'},12,3],
  ['text',{html:'<p>マイクラ実況・ドッキリ企画｜メンバー募集中</p>'},12,2],
  ['button',{label:'募集要項を見る',href:'#recruit',icon:'下矢印'},3,3],
  ['button',{label:'応募する',href:'#apply',variant:'線',icon:'右矢印'},3,3,3]
 ],{fullHeight:true,width:'wide',padding:{pc:76,tablet:60,sp:28},gap:{pc:8,tablet:10,sp:10},background:{type:'video',color:'#242c1e',video:{mp4:'',webm:'',poster:'assets/hero.webp'},overlay:{color:'#10150e',opacity:.38},videoOnMobile:false}}),
 section('profile',[title('プロフィール'),['profile',{name:'るふ',role:'YouTube @rufudesu',bio:'ここに自己紹介を自分の言葉で書く。',items:[{name:'YouTube',href:'https://www.youtube.com/@rufudesu'}]},12,8]]),
 section('records',[title('実績'),['stats',{items:[{number:'',unit:'',label:'YouTube 登録者数'},{number:'',unit:'',label:'YouTube 総再生数'},{number:'1',unit:'年',label:'TikTok ライブ配信歴（約）'}]},12,5],['timeline',{items:[{time:'時期を記入',title:'YouTube活動',description:'活動内容を記入'},{time:'約1年',title:'TikTokライブ配信',description:''},{time:'時期を記入',title:'マイクラ実況グループ',description:'企画準備を担当（記入例）'}]},12,6]]),
 section('videos',[title('動画'),['youtube',{},12,5]]),
 section('projects',[title('作ったもの'),['projects',{items:Array.from({length:3},()=>({title:'自作データパック',description:'紹介文を記入',src:'',href:''}))},12,5]]),
 section('direction',[title('キャラクター × ドッキリ'),['text',{html:'<p>ここにグループで作りたい企画を書く。</p>'},12,3]]),
 section('recruit',[title('募集要項'),['recruit',{items:['役割','人数','条件','活動ペース'].map(label=>({label,value:'内容を記入'}))},12,8]]),
 section('faq',[title('よくある質問'),['faq',{items:[{question:'質問を記入',answer:'回答を記入'},{question:'質問を記入',answer:'回答を記入'}]},12,5]]),
 section('apply',[title('応募方法'),['button',{label:'X の DM',href:''},4,3],['button',{label:'Discord',href:''},4,3,4],['button',{label:'Googleフォーム',href:''},4,3,8]]),
 section('social',[title('SNSリンク'),['social',{items:[{name:'YouTube',href:'https://www.youtube.com/@rufudesu'},...['X','TikTok','Discord'].map(name=>({name,href:''}))]},12,4]])
]
const site:Site={schemaVersion:2,site:{name:'るふ',baseUrl:'https://USERNAME.github.io/REPO',favicon:'assets/favicon.png',lang:'ja'},theme:{preset:'block',mode:'dark',overrides:{}},pages:[{id:'home',slug:'',title:'るふ｜メンバー募集',seo:{description:'るふのマイクラ実況・ドッキリ企画のメンバー募集。プロフィール、活動歴、募集要項を掲載。',ogImage:'assets/ogp-home.png',noindex:false},sections}]}
await writeFile('content/site.json',JSON.stringify(site,null,2)+'\n')
