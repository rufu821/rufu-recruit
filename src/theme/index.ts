import type {Site} from '../schema'
export {availableFonts as fonts} from './catalog'
export const presets={
 block:{bg:'#171a15',surface:'#22271f',ink:'#f7f7ed',muted:'#aaafa0',accent:'#b2d27a',accent2:'#303c26',border:'#454c3d',radius:'3px',shadow:'0 4px 0 #10140c',heading:'Zen Kaku Gothic New',body:'Noto Sans JP'},
 prank:{bg:'#14130f',surface:'#252219',ink:'#fff9e6',muted:'#d0c599',accent:'#ffdc48',accent2:'#413611',border:'#625624',radius:'2px',shadow:'4px 4px 0 #7b651e',heading:'Dela Gothic One',body:'Noto Sans JP'},
 simple:{bg:'#f7f7f3',surface:'#ffffff',ink:'#222720',muted:'#545d51',accent:'#467047',accent2:'#e5ece0',border:'#d7dbd2',radius:'8px',shadow:'0 3px 12px #19201314',heading:'Zen Kaku Gothic New',body:'Noto Sans JP'}
}
export function tokens(theme:Site['theme']){
 const base={...presets[theme.preset]}
 if(theme.mode==='light'&&theme.preset!=='simple')Object.assign(base,{bg:'#f5f5ec',surface:'#ffffff',ink:'#242820',muted:'#535d4b',border:'#d2dac9',accent2:'#e1ead4'})
 if(theme.mode==='dark'&&theme.preset==='simple')Object.assign(base,{bg:'#191b19',surface:'#252925',ink:'#f5f5ed',muted:'#b7bdb4',border:'#454d44',accent:'#a8ca9e',accent2:'#303c30'})
 for(const key of Object.keys(base) as (keyof typeof base)[]){const value=theme.overrides[key];if(value&&/^[\p{L}\p{N}_#(),.% -]+$/u.test(value))base[key]=value}
 return base
}
export function themeStyle(theme:Site['theme']){
 const t=tokens(theme)
 return Object.fromEntries(Object.entries(t).map(([k,v])=>['--'+k,k==='heading'||k==='body'?'"'+v+'",system-ui,sans-serif':v]).concat([['--hero-heading','"'+heroFont(theme)+'",var(--heading)'],['--row','8px']]))
}
export const heroFont=(theme:Site['theme'])=>theme.preset==='block'&&!theme.overrides.heading?'DotGothic16':tokens(theme).heading
