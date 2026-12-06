export const catalog={
 'Noto Sans JP':['noto-sans-jp','NotoSansJP',true],
 'Zen Kaku Gothic New':['zen-kaku-gothic-new','ZenKakuGothicNew',true],
 'M PLUS Rounded 1c':['m-plus-rounded-1c','MPLUSRounded1c',true],
 'Dela Gothic One':['dela-gothic-one','DelaGothicOne',false],
 DotGothic16:['dotgothic16','DotGothic16',false],
 'Zen Maru Gothic':['zen-maru-gothic','ZenMaruGothic',true],
 'Kaisei Decol':['kaisei-decol','KaiseiDecol',true],
 'RocknRoll One':['rocknroll-one','RocknRollOne',false],
 'Mochiy Pop One':['mochiy-pop-one','MochiyPopOne',false],
 'Yusei Magic':['yusei-magic','YuseiMagic',false],
 Inter:['inter','Inter',true],
 Oswald:['oswald','Oswald',true]
} as const
export const availableFonts=Object.keys(catalog)
const variants=['100Thin','200ExtraLight','300Light','400Regular','500Medium','600SemiBold','700Bold','800ExtraBold','900Black']
const supported:Record<string,number[]>={
 'Noto Sans JP':[100,200,300,400,500,600,700,800,900],
 'Zen Kaku Gothic New':[300,400,500,700,900],
 'M PLUS Rounded 1c':[100,300,400,500,700,800,900],
 'Zen Maru Gothic':[300,400,500,700,900],
 'Kaisei Decol':[400,500,700],Inter:[100,200,300,400,500,600,700,800,900],Oswald:[200,300,400,500,600,700]
}
export function fontVariant(family:string,requested:number){
 const weights=supported[family]||[400]
 const weight=weights.reduce((best,current)=>Math.abs(current-requested)<Math.abs(best-requested)?current:best)
 return {weight,variant:variants[weight/100-1]}
}
