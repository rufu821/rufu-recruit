// chunk:motion
const motion=matchMedia('(prefers-reduced-motion: reduce)')
// chunk:video
const mobile=matchMedia('(max-width: 639px)')
function initVideo(video){
 let visible=false
 function update(){
  if(motion.matches||navigator.connection?.saveData||(mobile.matches&&video.dataset.mobile!=='true')||!visible){
   video.pause()
   video.classList.remove('playing')
   return
  }
  const sources=[...video.querySelectorAll('source[data-src]')]
  if(!sources[0]?.src){for(const source of sources)source.src=source.dataset.src;video.load()}
  video.play().then(()=>video.classList.add('playing')).catch(()=>{})
 }
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(video)
 motion.addEventListener('change',update)
 mobile.addEventListener('change',update)
 navigator.connection?.addEventListener('change',update)
}
document.querySelectorAll('[data-background-video]').forEach(initVideo)
// chunk:youtube
document.querySelectorAll('img[data-fallback]').forEach(img=>{
 function fallback(){
  if(img.dataset.fallback&&img.src!==img.dataset.fallback){img.src=img.dataset.fallback;delete img.dataset.fallback}
  else if(img.naturalWidth===0)img.hidden=true
 }
 img.addEventListener('error',fallback)
 const tooSmall=()=>!img.hasAttribute('data-custom-thumbnail')&&img.naturalWidth<=120
 img.addEventListener('load',()=>{if(tooSmall())fallback()})
 if(img.complete&&(img.naturalWidth===0||tooSmall()))fallback()
})
function createVideoFrame(link){
 const frame=document.createElement('iframe')
 frame.src=link.dataset.embed
 frame.className='video-frame'+(link.classList.contains('short')?' short':'')
 frame.title=link.getAttribute('aria-label')
 frame.referrerPolicy='strict-origin-when-cross-origin'
 frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
 frame.allowFullscreen=true
 return frame
}
function openVideoDialog(link){
 const dialog=document.createElement('dialog')
 dialog.className='youtube-dialog'+(link.classList.contains('short')?' youtube-dialog-short':'')
 dialog.setAttribute('aria-label',link.getAttribute('aria-label'))
 dialog.innerHTML='<div class="youtube-dialog-body"><div class="youtube-dialog-bar"><strong></strong><button type="button" aria-label="動画を閉じる">×</button></div><a target="_blank" rel="noopener noreferrer">YouTubeで開く ↗</a></div>'
 const close=dialog.querySelector('button')
 const source=dialog.querySelector('a')
 dialog.querySelector('strong').textContent=link.getAttribute('aria-label')
 source.href=link.href
 source.before(createVideoFrame(link))
 close.addEventListener('click',()=>dialog.close())
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()})
 dialog.addEventListener('close',()=>{
  dialog.remove()
  document.documentElement.classList.remove('youtube-dialog-open')
  link.focus({preventScroll:true})
 },{once:true})
 document.body.append(dialog)
 dialog.showModal()
 document.documentElement.classList.add('youtube-dialog-open')
 close.focus()
}
document.addEventListener('click',event=>{
 const embed=event.target.closest('[data-embed]')
 if(embed){
  if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
  const dialog=embed.hasAttribute('data-video-dialog')
  if(dialog&&(location.protocol==='file:'||typeof window.HTMLDialogElement?.prototype.showModal!=='function'))return
  event.preventDefault()
  if(dialog){
   openVideoDialog(embed)
  }else{
   const frame=createVideoFrame(embed)
   embed.replaceWith(frame)
   frame.focus()
  }
  return
 }
 const control=event.target.closest('[data-slide]')
 if(control){
  const strip=control.closest('.r-youtube').querySelector('.video-strip')
  strip.scrollBy({left:Number(control.dataset.slide)*(strip.firstElementChild.offsetWidth+16),behavior:motion.matches?'instant':'smooth'})
 }
})
// chunk:stats
const count=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting)continue
  count.unobserve(target)
  const value=Number(target.dataset.count)
  const formatter=new Intl.NumberFormat('ja')
  if(motion.matches){target.textContent=formatter.format(value);continue}
  const start=performance.now()
  function frame(time){
   const progress=Math.min(1,(time-start)/650)
   target.textContent=formatter.format(Math.round(value*(1-(1-progress)**3)))
   if(progress<1)requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 }
})
document.querySelectorAll('[data-count]').forEach(el=>count.observe(el))
// chunk:reveal
if(!motion.matches){
 const reveal=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('reveal-in');reveal.unobserve(entry.target)}
 })
 document.querySelectorAll('.site-section:not(.hero-section) .section-inner').forEach(el=>reveal.observe(el))
}
// chunk:gallery
const dialog=document.createElement('dialog')
dialog.className='lightbox photo-dialog'
dialog.setAttribute('aria-label','画像の拡大表示')
dialog.innerHTML='<div class="photo-stage"><img alt="" draggable="false"></div><menu><button data-step="-1" aria-label="前の画像">←</button><button data-step="1" aria-label="次の画像">→</button><button data-close aria-label="閉じる" autofocus>×</button></menu>'
document.body.append(dialog)
const stage=dialog.querySelector('.photo-stage'), photo=stage.querySelector('img')
let group=[], index=0, origin, start, lastTap=0, zoom=1, x=0, y=0, distance=0, moved=false, downTarget
const points=new Map()
function draw(){
 const maxX=Math.max(0,(photo.offsetWidth*zoom-stage.clientWidth)/2)
 const maxY=Math.max(0,(photo.offsetHeight*zoom-stage.clientHeight)/2)
 x=Math.min(maxX,Math.max(-maxX,x));y=Math.min(maxY,Math.max(-maxY,y))
 photo.style.transform=`translate(${x}px,${y}px) scale(${zoom})`
}
function setZoom(value){zoom=Math.max(1,Math.min(5,value));if(zoom===1)x=y=0;draw()}
function show(step){
 index=(index+step+group.length)%group.length
 const item=group[index]
 photo.src=item.dataset.lightbox||item.href
 photo.alt=item.querySelector('img')?.alt||''
 setZoom(1)
 for(const button of dialog.querySelectorAll('[data-step]'))button.hidden=group.length<2
 if(group.length>1)for(const adjacent of [-1,1]){const item=group[(index+adjacent+group.length)%group.length];new Image().src=item.dataset.lightbox||item.href}
}
const gap=()=>{const [a,b]=points.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
stage.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY/300))},{passive:false})
stage.addEventListener('pointerdown',e=>{
 stage.setPointerCapture(e.pointerId);points.set(e.pointerId,e)
 if(points.size===1){start=e;moved=false;downTarget=e.target}
 if(points.size===2){distance=gap();moved=true}
})
stage.addEventListener('pointermove',e=>{
 const old=points.get(e.pointerId);if(!old)return
 points.set(e.pointerId,e)
 if(points.size===2){const next=gap();if(distance)setZoom(zoom*next/distance);distance=next}
 else if(zoom>1){x+=e.clientX-old.clientX;y+=e.clientY-old.clientY;draw()}
 if(start&&Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>9)moved=true
})
stage.addEventListener('pointerup',e=>{
 points.delete(e.pointerId)
 if(points.size||!start)return
 const dx=e.clientX-start.clientX,dy=e.clientY-start.clientY
 if(zoom===1&&dy>55&&Math.abs(dy)>Math.abs(dx))dialog.close()
 else if(zoom===1&&Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)&&group.length>1)show(dx>0?-1:1)
 else if(!moved&&e.pointerType==='touch'&&downTarget===photo){
  if(performance.now()-lastTap<320){setZoom(zoom>1?1:2.5);lastTap=0}else lastTap=performance.now()
 }
 start=undefined
})
stage.addEventListener('pointercancel',e=>{points.delete(e.pointerId);start=undefined})
stage.addEventListener('dblclick',e=>{if(e.target===photo&&!e.sourceCapabilities?.firesTouchEvents)setZoom(zoom>1?1:2.5)})
dialog.addEventListener('click',e=>{
 if(e.target===dialog||e.target.closest('[data-close]')||e.target===stage&&downTarget===stage&&!moved)dialog.close()
 const step=e.target.closest('[data-step]');if(step)show(Number(step.dataset.step))
})
dialog.addEventListener('keydown',e=>{
 if(group.length>1&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(e.key==='ArrowLeft'?-1:1)}
})
dialog.addEventListener('close',()=>{document.documentElement.classList.remove('modal-open');origin?.focus()})
document.addEventListener('click',event=>{
 const item=event.target.closest('[data-lightbox]')
 if(!item)return
 event.preventDefault();origin=item
 group=item.dataset.sequence==='page'?[...document.querySelectorAll('[data-lightbox]')].filter(a=>a.getClientRects().length):
  [...(item.closest('.r-gallery')?.querySelectorAll('[data-lightbox]')||[item])]
 index=group.indexOf(item);moved=false;lastTap=0;show(0)
 dialog.showModal();document.documentElement.classList.add('modal-open')
})
// chunk:movie
function loadMovie(target){
 if(target.dataset.loaded)return
 for(const source of target.querySelectorAll('source[data-src]'))source.src=source.dataset.src
 target.dataset.loaded='yes'
 target.load()
}
const near=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries)if(isIntersecting){loadMovie(target);near.unobserve(target)}
},{rootMargin:'240px'})
const playing=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting||motion.matches){target.pause();continue}
  loadMovie(target)
  target.muted=true
  target.play().catch(()=>{})
 }
})
document.querySelectorAll('[data-movie]').forEach(video=>{
 const start=Number(video.dataset.start)
 if(start)video.addEventListener('loadedmetadata',()=>{video.currentTime=Math.min(start,video.duration)},{once:true})
 near.observe(video)
 if(video.dataset.auto)playing.observe(video)
})
motion.addEventListener('change',()=>{if(motion.matches)document.querySelectorAll('[data-movie][data-auto]').forEach(video=>video.pause())})
// chunk:interactions
const entered=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries)if(isIntersecting){
  if(!motion.matches){
   target.classList.add('effect-run')
   const cards=target.querySelector(':is(.media-grid,.video-strip,.r-stats,.r-projects,.r-timeline,.r-recruit,.r-faq)')?.children
   if(cards?.length>1&&parseFloat(target.style.getPropertyValue('--fx-stagger'))){
    target.classList.add('effect-staggered')
    Array.from(cards).forEach((card,i)=>{card.style.setProperty('--fx-index',i);card.classList.add('effect-child')})
   }
  }
  entered.unobserve(target)
 }
})
document.querySelectorAll('[data-effect]:not([data-effect=none])').forEach(el=>entered.observe(el))
document.addEventListener('pointerup',e=>{
 if(e.pointerType==='mouse'||motion.matches)return
 const image=e.target.closest('.r-image')
 if(!image?.querySelector('.alternate-photo')||image.querySelector('a'))return
 image.classList.toggle('alternate-active')
})
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-alternate-toggle]')
 if(!button||motion.matches)return
 const active=button.closest('.r-image').classList.toggle('alternate-active')
 button.setAttribute('aria-pressed',String(active))
})
// chunk:navigation
const header=document.querySelector('[data-site-header]')
if(header){
 const menu=header.querySelector('.mobile-menu'), toggle=header.querySelector('.nav-toggle')
 toggle?.addEventListener('click',()=>{menu.showModal();toggle.setAttribute('aria-expanded','true');document.documentElement.classList.add('modal-open')})
 menu?.addEventListener('click',event=>{if(event.target.closest('a,[data-menu-close]')&&!event.target.closest('[aria-disabled=true]'))menu.close()})
 menu?.addEventListener('close',()=>{document.documentElement.classList.remove('modal-open');toggle.setAttribute('aria-expanded','false');toggle.focus({preventScroll:true})})
 const compact=matchMedia('(max-width:639px)')
 compact.addEventListener('change',()=>{if(!compact.matches&&menu?.open)menu.close()})
 let previous=window.scrollY, scheduled=false
 const links=[...header.querySelectorAll('nav a')].flatMap(link=>{
  const current=new URL(link.href)
  if(current.pathname!==location.pathname||!current.hash)return []
  try{return [[link,document.getElementById(decodeURIComponent(current.hash.slice(1)))]]}catch{return []}
 })
 function position(){
  scheduled=false
  const current=window.scrollY
  if(header.dataset.autohide&&Math.abs(current-previous)>3){
   header.classList.toggle('nav-hidden',current>previous&&current>header.offsetHeight&&!menu.open&&!header.querySelector(':focus-visible'))
   previous=current
  }
  let active=null,top=-Infinity
  for(const [,section] of links){
   const offset=section?.getBoundingClientRect().top
   if(offset!==undefined&&offset<=header.offsetHeight+25&&offset>top){top=offset;active=section}
  }
  for(const [link,section] of links){if(active&&active===section)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')}
 }
 addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(position)}},{passive:true})
 position()
}
const recruitment=document.body.dataset.recruitment
if(recruitment){
 const deadline=Date.parse(document.body.dataset.deadline||'')
 const labels={open:'募集中',pending:'準備中',closed:'募集は締め切りました'}
 function update(){
  const remaining=deadline-Date.now()
  const state=remaining<=0?'closed':recruitment
  const minutes=Math.ceil(remaining/60000)
  const days=Math.floor(minutes/1440),hours=Math.floor(minutes/60)%24
  const title=state==='open'&&remaining>0?`締切まであと${Math.max(1,Math.ceil(remaining/86400000))}日`:labels[state]
  document.querySelectorAll('[data-recruit-badge]').forEach(node=>{node.textContent=title;node.dataset.state=state})
  document.querySelectorAll('[data-countdown]').forEach(node=>{node.textContent=state==='closed'?labels.closed:Number.isFinite(remaining)?`${days}日 ${hours}時間 ${minutes%60}分`:'締切日時を設定してください'})
  if(state==='closed'&&document.body.dataset.disableApply==='yes')document.querySelectorAll('[data-apply]').forEach(node=>{node.setAttribute('aria-disabled','true');node.removeAttribute('href');node.tabIndex=-1})
 }
 update();setInterval(update,15000)
}
