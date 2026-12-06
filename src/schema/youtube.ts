export function parseYouTube(input:string){
 try{
  const url=new URL(input.trim())
  const host=url.hostname.replace(/^www\./,'')
  if(!['youtube.com','m.youtube.com','music.youtube.com','youtu.be'].includes(host)||!['https:','http:'].includes(url.protocol))return null
  const [,kind,pathId]=url.pathname.split('/')
  const id=host==='youtu.be'?kind:kind==='watch'?url.searchParams.get('v')||'':['shorts','embed','live'].includes(kind)?pathId||'':''
  const list=url.searchParams.get('list')||''
  const raw=url.searchParams.get('t')||url.searchParams.get('start')||''
  const clock=raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/)
  const start=/^\d+$/.test(raw)?Number(raw):clock?Number(clock[1]||0)*3600+Number(clock[2]||0)*60+Number(clock[3]||0):0
  if((id&&!/^[\w-]{11}$/.test(id))||(list&&!/^[\w-]{1,100}$/.test(list))||(!id&&!list))return null
  return {url:url.href,id,list,start,short:kind==='shorts'}
 }catch{return null}
}
