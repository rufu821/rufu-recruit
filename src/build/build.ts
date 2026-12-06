import {cp,mkdir,rm,writeFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {join} from 'node:path'
import config from '../../site.config.json' with {type:'json'}
import {basePath,canonical,readSite,renderPage} from './render'
import {subsetStyles} from '../theme/fonts'
import {runtimeFile,runtimeKey} from '../runtime/chunks'
const site=await readSite()
const fontFiles=new Map<string,Buffer>()
const withFonts=async(page:(typeof site.pages)[number],notFound=false)=>{
 const fontCss=await subsetStyles(site,page,basePath,async(name,data)=>{fontFiles.set(name,data)})
 return renderPage(site,page,{fontCss,notFound})
}
const errorPage={...site.pages[0],title:'ページが見つかりません｜'+site.site.name,sections:[]}
const output=await Promise.all(site.pages.map(page=>withFonts(page)))
const missing=await withFonts(errorPage,true)
const runtimes=await Promise.all([...new Set([...site.pages,errorPage].map(runtimeKey))].map(async key=>{
 const source=await runtimeFile(key)
 if(!source)throw Error('公開JavaScriptの生成に失敗しました')
 if(gzipSync(source).length>15*1024)throw Error('公開サイトのJavaScriptが15KBを超えました')
 return {key,source}
}))
await rm('dist',{recursive:true,force:true})
await mkdir('dist',{recursive:true})
await cp('content/assets','dist/assets',{recursive:true,filter:src=>!/[/\\]font_[a-f0-9]{16}\.(?:ttf|otf|woff2?)$/i.test(src)})
await mkdir('dist/assets/fonts',{recursive:true})
await Promise.all([...fontFiles].map(([name,data])=>writeFile(join('dist/assets/fonts',name),data)))
await Promise.all(runtimes.map(({key,source})=>writeFile(`dist/assets/site.${key}.js`,source)))
for(const [i,page] of site.pages.entries()){
 const dir=join('dist',page.slug)
 await mkdir(dir,{recursive:true})
 await writeFile(join(dir,'index.html'),output[i])
}
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
await writeFile('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+site.pages.filter(p=>!p.seo.noindex).map(p=>'<url><loc>'+escape(canonical(p.slug))+'</loc></url>').join('')+'</urlset>')
await writeFile('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: '+canonical('')+'sitemap.xml\n')
await writeFile('dist/404.html',missing)
await writeFile('dist/.nojekyll','')
if(config.cname)await writeFile('dist/CNAME',config.cname+'\n')
console.log(`公開HTMLを ${site.pages.length} ページ生成しました（JS gzip ${Math.max(...runtimes.map(({source})=>gzipSync(source).length))} bytes）`)
