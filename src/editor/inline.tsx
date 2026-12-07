import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {EditorContent,useEditor} from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {Color,TextStyle} from '@tiptap/extension-text-style'
import {Bold,Italic,Link2,WrapText} from 'lucide-react'
import DOMPurify from 'dompurify'
import {Phrase,phraseHtml} from '../blocks/typography'
import {safeLink} from '../blocks/shared'
const extensions=[StarterKit.configure({blockquote:false,bulletList:false,orderedList:false,listItem:false,code:false,codeBlock:false,heading:false,horizontalRule:false,strike:false,underline:false,link:{openOnClick:false,autolink:false,linkOnPaste:false,isAllowedUri:url=>!!safeLink(url)}}),TextStyle,Color]
export function Rich({value,onChange,inline=false}:{value:string;onChange:(v:string)=>void;inline?:boolean}){
 const [linkOpen,setLinkOpen]=useState(false)
 const [url,setUrl]=useState('')
 const editor=useEditor({extensions,autofocus:inline?'end':false,content:value,editorProps:{attributes:{'aria-label':'リッチテキスト','data-inline':''}},onUpdate:({editor})=>onChange(editor.getHTML())})
 useEffect(()=>{if(editor&&!editor.isFocused&&editor.getHTML()!==value)editor.commands.setContent(value,{emitUpdate:false})},[editor,value])
 if(!editor)return null
 return <div className={inline?'rich-inline':'rich-field'} onPointerDown={e=>e.stopPropagation()}>
  <div className="rich-toolbar"><button type="button" title="太字" onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().toggleBold().run()}><Bold size={14}/></button><button type="button" title="斜体" onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().toggleItalic().run()}><Italic size={14}/></button><button type="button" title="リンク" onMouseDown={e=>e.preventDefault()} onClick={()=>{setUrl(editor.getAttributes('link').href||'');setLinkOpen(v=>!v)}}><Link2 size={14}/></button><label className="rich-color" title="文字色"><input aria-label="文字色" type="color" defaultValue="#a9cc77" onChange={e=>editor.chain().focus().setColor(e.target.value).run()}/></label><button type="button" title="改行" onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().setHardBreak().run()}><WrapText size={14}/></button></div>
  {linkOpen&&<div className="rich-link"><input aria-label="リンクURL" value={url} onChange={e=>setUrl(e.target.value)}/><button type="button" onClick={()=>{if(url&&safeLink(url))editor.chain().focus().extendMarkRange('link').setLink({href:safeLink(url)}).run();else editor.chain().focus().unsetLink().run();setLinkOpen(false)}}>適用</button></div>}
  <EditorContent editor={editor}/>
 </div>
}
export function Inline({value,change,rich=false,active,activate,finish,phrase=false}:{value:string;change:(v:string)=>void;rich?:boolean;phrase?:boolean;active:boolean;activate:()=>void;finish:()=>void}){
 const editable=useRef<HTMLSpanElement>(null)
 const cancelled=useRef(false)
 useLayoutEffect(()=>{
  const element=editable.current
  if(!active||rich||!element)return
  cancelled.current=false
  element.focus({preventScroll:true})
  const range=document.createRange()
  range.selectNodeContents(element)
  range.collapse(false)
  const selection=window.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)
 },[active,rich])
 if(rich){
  if(active)return <Rich value={value} onChange={change} inline/>
  return <div className="inline-display" tabIndex={0} onClick={e=>{e.stopPropagation();activate()}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();activate()}}} dangerouslySetInnerHTML={{__html:(phrase?phraseHtml:(s:string)=>s)(DOMPurify.sanitize(value||'文字を入力',{ALLOWED_TAGS:['p','br','strong','em','b','i','span','a'],ALLOWED_ATTR:['href','style']}))}}/>
 }
 const display=value||(active?'':'文字を入力')
 return <span ref={editable} key={active?'editing':'reading'} suppressContentEditableWarning contentEditable={active?'plaintext-only':false} tabIndex={0} data-inline={active?'':undefined} className="inline-display" onClick={e=>{e.stopPropagation();if(!active)activate()}} onBlur={e=>{
  if(!active)return
  if(!cancelled.current)change(e.currentTarget.innerText)
  finish()
 }} onKeyDown={e=>{
  if(e.nativeEvent.isComposing)return
  if(e.key==='Escape'&&active){e.stopPropagation();cancelled.current=true;e.currentTarget.blur()}
  if(e.key==='Enter'){e.preventDefault();if(active)e.currentTarget.blur();else activate()}
 }}>{!active&&phrase?<Phrase text={display}/>:display}</span>
}
