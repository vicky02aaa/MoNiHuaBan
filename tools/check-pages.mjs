// Compare the entire staged deployment to a live static site. Run after
// package-v10.mjs. A release is only ready when every response body matches.
import {createHash} from 'node:crypto'
import {readdirSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const base=new URL(process.argv[2]||'https://vicky02aaa.github.io/MoNiHuaBan/')
const site='dist/publish-v10.0/site',onlyGames=process.argv.includes('--game-only')
const digest=data=>createHash('sha256').update(data).digest('hex')
function get(name,range=false){
 const uri=new URL(name,base);uri.search=base.search
 const options=['-fsSL','--max-time','180','--retry','3','--connect-timeout','20']
 if(range)options.push('--range','1536-2559')
 return execFileSync('curl',[...options,uri.href],{maxBuffer:75*1024*1024})
}
const files=readdirSync(site,{recursive:true,withFileTypes:true}).filter(f=>f.isFile())
 .map(f=>join(f.parentPath,f.name).slice(site.length+1).replaceAll('\\','/')).sort()
const games=files.filter(n=>n.endsWith('.html')&&!['watch.html','atlas.html'].includes(n))
assert.equal(games.length,17)
if(!onlyGames){
 assert(files.includes('watch.html')&&files.includes('atlas.html'))
 assert.equal(files.filter(f=>f.startsWith('media/v10.0/districts/')).length,25)
 assert(files.includes('media/v10.0/guide.vtt'))
 assert.equal(files.filter(f=>f.startsWith('media/v10.0/thumbs/')).length,16)
}
const entries=['./',...(onlyGames?games:files)]
for(const name of entries){
 const expected=readFileSync(join(site,name==='./'?'index.html':name))
 const sha=digest(expected),live=get(name)
 assert.equal(digest(live),sha,name+' does not match the staged copy')
 if(name.endsWith('.mp4')){
  const range=get(name,true)
  assert.deepEqual(range,expected.subarray(1536,2560),'The host did not return the requested video range')
 }
 console.log('OK',sha.slice(0,12),name)
}
console.log('PASS',entries.length,'routes including the homepage and',games.length,'game files')
