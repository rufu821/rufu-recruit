import {parseYouTube} from '../schema/youtube'

const requestOptions=()=>({signal:AbortSignal.timeout(9000)})
const trustedThumbnail=(url:unknown)=>typeof url==='string'&&/^https:\/\/(?:i\.ytimg\.com|img\.youtube\.com)\//.test(url)?url:''

function decode(value:string){
 const entities:Record<string,string>={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'}
 return value.replace(/&(#(?:x[0-9a-f]+|\d+)|amp|quot|apos|lt|gt);/gi,(entity,key:string)=>{
  if(!key.startsWith('#'))return entities[key]||entity
  const hex=key[1]==='x',code=Number.parseInt(key.slice(hex?2:1),hex?16:10)
  return code>0&&code<=0x10ffff?String.fromCodePoint(code):entity
 })
}
async function playlistMetadata(url:string,fetcher:typeof fetch){
 const response=await fetcher(url,requestOptions())
 if(!response.ok||!response.body)return {}
 const reader=response.body.getReader()
 const decodeText=new TextDecoder()
 let head='',length=0
 try{
  while(length<256_000&&!head.includes('</head>')){
   const {done,value}=await reader.read()
   if(done)break
   length+=value.length
   head+=decodeText.decode(value,{stream:true})
  }
 }finally{await reader.cancel().catch(()=>{})}
 const tags=[...head.matchAll(/<meta\s+[^>]+>/gi)].map(([tag])=>Object.fromEntries([...tag.matchAll(/([\w:-]+)=["']([^"']*)["']/g)].map(([,name,value])=>[name.toLowerCase(),decode(value)])))
 const metadata=(name:string)=>tags.find(tag=>tag.property===name||tag.name===name)?.content
 return {title:metadata('og:title')||'',thumbnail:trustedThumbnail(metadata('og:image'))}
}
export async function youtubeMetadata(url:string,fetcher=fetch){
 const video=parseYouTube(url)
 if(!video)throw Error('YouTubeのURLを確認してください')
 const canonical=video.id?'https://www.youtube.com/watch?v='+video.id:'https://www.youtube.com/playlist?list='+video.list
 const endpoint=new URL('https://www.youtube.com/oembed')
 endpoint.search=new URLSearchParams({url:canonical,format:'json'}).toString()
 const result={url:video.url,title:'',thumbnail:video.id?`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`:'',blocked:false,status:0}
 try{
  const response=await fetcher(endpoint,requestOptions())
  result.status=response.status
  result.blocked=[401,403].includes(response.status)
  if(response.ok){
   const data=await response.json()
   result.title=typeof data.title==='string'?data.title:''
   result.thumbnail=trustedThumbnail(data.thumbnail_url)||result.thumbnail
  }else if(!video.id&&!result.blocked){
   const fallback=await playlistMetadata(canonical,fetcher)
   result.title=fallback.title||''
   result.thumbnail=fallback.thumbnail||''
  }
 }catch{}
 return result
}
