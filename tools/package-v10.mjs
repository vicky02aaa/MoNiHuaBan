// node build.mjs && node tools/package-v10.mjs [--game-only|--offline-only]
// Stage the changed files only. Overlay site/ on a clean gh-pages checkout
// so existing links, old media and the history of the branch survive.
import assert from 'node:assert/strict'
import {copyFileSync as copy,cpSync,mkdirSync as mkdir,readFileSync as read,
 readdirSync,writeFileSync as write,statSync,existsSync,unlinkSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {tourRegions} from '../src/tour/route.js'
import film from './film-data.cjs'
import {fillAtlas} from './atlas-data.mjs'

const version='v10.0',dir=resolve('dist','publish-'+version),site=join(dir,'site')
const release=join(dir,'downloads'),hash=file=>createHash('sha256').update(read(file)).digest('hex')
const files={
 index:'',demo:'实时演示','tour-demo':'巡游演示',lantern:'星灯高街练习',harbor:'海港练习',
 train:'双线列车练习',extreme:'极限捷径练习',transfer:'接滑练习',matrix:'障碍矩阵练习',
 lift:'动态升降梁练习',mountain:'云岭练习',construction:'施工练习',maintenance:'检修练习',
 roof:'天台练习',crisis:'动态危机练习',motion:'极限动势练习',line:'极限连线练习'
}
const assets=new Set()
function add(from,name){
 assert(!assets.has(name))
 copy(from,join(release,name));assets.add(name)
}
for(const path of [site,release])mkdir(path,{recursive:true})
for(const [file,title] of Object.entries(files)){
 const input=title?'dist/疾光-'+version+'-'+title+'.html':'dist/疾光.html'
 const content=read(input,'utf8')
 assert(content.includes('10.0</title>')&&content.includes('globalThis.soraGLB=')&&
  content.includes('tourDemoStep')&&content.includes('世界巡游'),input)
 assert(!content.includes('src/main.js')&&!content.includes('src/menu.css'),input)
 assert(!/<(?:script|link)\s[^>]*(?:src|href)=["']https?:/i.test(content),input)
 for(const r of tourRegions)assert(content.includes(r.name),r.name)
 copy(input,join(site,file+'.html'))
 add(input,(file==='index'?'skate':file)+'-'+version+'.html')
}
assert.equal(assets.size,17)
copy('LICENSE',join(site,'LICENSE'))
copy('Resources/LICENSE',join(site,'THREE-LICENSE.txt'))
console.log('Staged',assets.size,'standalone games in',site,hash(join(site,'index.html')))
if(process.argv.includes('--game-only'))process.exit(0)

const media='media/'+version
const atlas=read('atlas.html','utf8')
assert.equal(atlas,fillAtlas(atlas),'Rebuild the atlas with tools/select-atlas.mjs')
for(const a of tourRegions)assert(statSync(join(media,'districts',a.id+'.webp')).size>4096,a.id)
// Keep the optional map fully navigable after extraction, where ./ would
// point to the directory rather than the game. The one-file game is unchanged.
const offline='swiftlight-'+version,folder=join(dir,offline)
const offlineMap=atlas.replaceAll('href="./"','href="index.html"')
 .replaceAll("href='./#","href='index.html#")
 .replace('href="watch.html">实机集锦','href="index.html#tour-demo">实时演示')
 .replaceAll('https://github.com/vicky02aaa/MoNiHuaBan/blob/v10.0/docs/v10.0.md','README.txt')
 .replace('完整路线与键位 ↗','离线说明与键位 ↗').replace('打开文字路线表','打开离线说明')
assert(!/href=["'](?:https?:|watch|\.\/)/.test(offlineMap))
assert(offlineMap.includes("href='index.html#tour/'")&&offlineMap.includes("href='index.html#tour-demo/'"))
mkdir(join(folder,media,'districts'),{recursive:true})
for(const file of ['index.html','LICENSE','THREE-LICENSE.txt'])copy(join(site,file),join(folder,file))
copy('docs/离线试玩.txt',join(folder,'README.txt'))
write(join(folder,'atlas.html'),offlineMap)
const filesInZip=['index.html','atlas.html','LICENSE','THREE-LICENSE.txt','README.txt']
for(const area of tourRegions){
 const file=media+'/districts/'+area.id+'.webp'
 copy(file,join(folder,file))
 filesInZip.push(file)
}
const bundle=offline+'-offline.zip'
if(existsSync(join(release,bundle)))unlinkSync(join(release,bundle))
execFileSync('zip',['-q','-X',join(release,bundle),...filesInZip.map(f=>offline+'/'+f)],{cwd:dir})
execFileSync('unzip',['-tq',join(release,bundle)],{stdio:'inherit'})
assets.add(bundle)
if(process.argv.includes('--offline-only'))process.exit(0)

const video='swiftlight-'+version+'.mp4'
assert.equal(read(join(media,'guide.vtt'),'utf8'),film.subtitles)
assert(statSync(join(media,video)).size>1e6)
for(const [i,[id,,,area]] of film.clips.entries()){
 const thumbnail=join(media,'thumbs',String(i+1).padStart(2,'0')+'.jpg')
 assert(statSync(thumbnail).size>1024,thumbnail)
 assert.equal(tourRegions.find(r=>r.id===id).name,area)
}
copy('atlas.html',join(site,'atlas.html'))
copy('watch.html',join(site,'watch.html'))
cpSync(media,join(site,media),{recursive:true})
add(join(media,video),video)
add(join(media,'guide.vtt'),'swiftlight-'+version+'.zh.vtt')
for(const f of ['home','atlas','poster','market','rail','reef'])add(join(media,f+'.jpg'),f+'-'+version+'.jpg')

const source='source-'+version+'.zip'
execFileSync('git',['archive','--format=zip','--prefix=MoNiHuaBan-10.0/','-o',join(release,source),'HEAD'])
assets.add(source)
execFileSync('unzip',['-tq',join(release,source)],{stdio:'inherit'})
const sum='SHA256SUMS.txt'
const names=[...assets].sort()
write(join(release,sum),names.map(f=>hash(join(release,f))+'  '+f+'\n').join(''))
assert.deepEqual(readdirSync(release).sort(),[sum,...names].sort(),'Unexpected file in downloads/')
assert.equal(hash(join(site,'index.html')),hash(join(release,'skate-'+version+'.html')))
console.log('Staged',names.length+1,'assets in',release)
