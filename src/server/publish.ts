import {execFile} from 'node:child_process'
import {existsSync} from 'node:fs'
import {relative} from 'node:path'
import {promisify} from 'node:util'
import config from '../../site.config.json' with {type:'json'}

const exec=promisify(execFile)
const git=(...args:string[])=>exec('git',args,{timeout:180_000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}})
const remoteMain='refs/remotes/origin/main'
const buildInputs=['src/','package.json','package-lock.json','site.config.json','.github/workflows/deploy.yml']

function githubRepo(remote:string){
 const match=remote.trim().match(/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w-]+)\/([\w.-]+?)(?:\.git)?\/?$/i)
 return match?{owner:match[1],name:match[2],url:`https://github.com/${match[1]}/${match[2]}`}:null
}

function pagesRepo(){
 const url=new URL(config.baseUrl)
 const owner=url.hostname.match(/^([\w-]+)\.github\.io$/i)?.[1]
 const [name,extra]=url.pathname.split('/').filter(Boolean)
 return url.protocol==='https:'&&owner&&name&&!extra?githubRepo(`https://github.com/${owner}/${name}`):null
}

async function identity(owner:string){
 const setting=async(name:string)=>(await git('config','--get',name).catch(()=>null))?.stdout.trim()
 const [name,email]=await Promise.all([setting('user.name'),setting('user.email')])
 if(name&&email)return {name,email}
 const existing=(await git('log','-1','--format=%an%n%ae',remoteMain)).stdout.trim().split(/\r?\n/)
 const githubEmail=existing[1]?.match(/^(?:\d+\+)?([\w-]+)@users\.noreply\.github\.com$/i)?.[1]
 if(githubEmail?.toLowerCase()===owner.toLowerCase())return {name:name||existing[0]||owner,email:email||existing[1]}
 const response=await fetch(`https://api.github.com/users/${encodeURIComponent(owner)}`,{signal:AbortSignal.timeout(8000)}).catch(()=>null)
 const profile=response?.ok?await response.json().catch(()=>null):null
 if(Number.isSafeInteger(profile?.id)&&profile.login?.toLowerCase()===owner.toLowerCase()){
  return {name:name||owner,email:email||`${profile.id}+${profile.login}@users.noreply.github.com`}
 }
 throw Error('Gitのコミット作成者を確認できませんでした。GitHubに接続できる状態で再試行してください。')
}

export async function publishToGitHub(){
 if(!await git('--version').catch(()=>null))throw Error('Git for Windowsをインストールしてから、スタジオを開き直してください。')
 const root=await git('rev-parse','--show-toplevel').catch(()=>null)
 if(root&&relative(root.stdout.trim(),process.cwd()))throw Error('スタジオ専用のフォルダーを開いて公開してください。')
 if(!root&&existsSync('.git'))throw Error('この作業フォルダーのGit設定を読み込めません。')
 const expected=pagesRepo()
 if(!root){
  if(!expected)throw Error('このフォルダーをGitHubの公開リポジトリに接続してください。')
  await git('init','-b','main')
 }
 const branch=(await git('branch','--show-current')).stdout.trim()
 if(branch!=='main')throw Error('Gitのmainブランチに切り替えてから公開してください。')
 const currentOrigin=await git('remote','get-url','origin').catch(()=>null)
 if(!currentOrigin&&expected)await git('remote','add','origin',expected.url+'.git')
 const destination=currentOrigin?githubRepo(currentOrigin.stdout):expected
 if(!destination||expected&&destination.url.toLowerCase()!==expected.url.toLowerCase())throw Error('Gitの公開先がサイト設定と一致しません。')
 const head=await git('rev-parse','--verify','HEAD').catch(()=>null)
 await git('fetch','--no-tags','origin',`+refs/heads/main:${remoteMain}`)
 if(!head){
  // Seed the index from GitHub without replacing the current editor or its saved files.
  await git('reset','--mixed',remoteMain)
 }else if(!await git('merge-base','--is-ancestor',remoteMain,'HEAD').catch(()=>null)){
  throw Error('GitHub側のmainが更新されています。先に変更を取り込んでから、もう一度公開してください。')
 }
 const buildChanges=await git('status','--porcelain','--untracked-files=all','--',...buildInputs)
 if(buildChanges.stdout.trim()){
  throw Error('プレビューに使われているデザインやビルド設定に未コミットの変更があります。Gitで保存してから公開すると、公開サイトにも同じ見た目が反映されます。')
 }
 const status=await git('status','--porcelain','--','content/')
 if(status.stdout.trim()){
  const author=await identity(destination.owner)
  await git('add','--','content/')
  const date=new Intl.DateTimeFormat('sv-SE',{dateStyle:'short',timeStyle:'short'}).format(new Date())
  await git('-c',`user.name=${author.name}`,'-c',`user.email=${author.email}`,'commit','--only','-m','サイト更新 '+date,'--','content/')
 }
 await git('push','-u','origin','main')
 return {message:'GitHubに送信しました。サイトへの反映は「公開状況」で確認できます。',url:config.baseUrl.replace(/\/$/,'')+'/',actions:destination.url+'/actions'}
}

export function publishError(error:unknown){
 const failure=error as Error&{code?:number|string;stderr?:string;killed?:boolean}
 const detail=(failure.stderr||failure.message||String(error)).replace(/https:\/\/[^\s/@]+@/g,'https://')
 if(failure.killed)return 'GitHubへの接続がタイムアウトしました。ネット接続や認証画面を確認して再試行してください。'
 if(/Could not resolve|Failed to connect|Network is unreachable|Couldn't connect/i.test(detail))return 'GitHubに接続できません。ネットに接続したPCから再試行してください。'
 if(/Authentication failed|Permission denied|could not read Username|credential|returned error: 403/i.test(detail))return 'GitHubへの書き込み認証が必要です。公開時に表示されるログイン画面で、公開先のアカウントにサインインしてください。'
 if(/non-fast-forward|fetch first/i.test(detail))return 'GitHub側のmainが更新されています。先に変更を取り込んでから、もう一度公開してください。'
 return detail.trim()
}
