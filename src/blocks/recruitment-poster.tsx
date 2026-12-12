import type {Device,Page,Section} from '../schema'
import {DecorationLayer} from './decorations'
import {imagePath,type Context} from './shared'

export function recruitmentPoster(appearance:Page['appearance'],section:Section){
 if(appearance!=='recruitment'||section.anchor!=='top')return undefined
 return section.blocks.find(block=>block.id==='recruit_hero_poster'&&block.type==='image'&&imagePath(block.props.src))
}

export function recruitmentAvatars(section:Section){
 return section.decorations?.filter(item=>item.kind==='image'&&item.id.startsWith('recruit-avatar-'))
}

export function RecruitmentPoster({src,alt,section,context,device}:{src:string;alt:string;section:Section;context:Context;device?:Device}){
 return <div className="recruitment-poster">
  <figure className="recruitment-poster-frame">
   <img src={context.asset(src)} alt={alt} fetchPriority={context.editing?undefined:'high'} decoding="async"/>
  </figure>
  <DecorationLayer items={recruitmentAvatars(section)} context={context} device={device}/>
 </div>
}
