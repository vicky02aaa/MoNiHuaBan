// Capture real World Tour locations at fixed distances along the same demo.
// Run from the repo root. The native WebGL canvas omits the separate HUD.
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {tourRegions} from '../src/tour/route.js'

const {chromium}=createRequire(import.meta.url)('playwright')
const dir=process.argv[2]||'dist/atlas'
const width=960,height=540,url='http://127.0.0.1:8765/'
const positions=[61,112,217,327,423,535]
const source=readFileSync('dist/疾光.html'),hash=createHash('sha256').update(source).digest('hex')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
 args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
mkdirSync(dir,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width,height},locale:'zh-CN'})
 const errors=[],results=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error'||/CONTEXT_LOST|WebGL: INVALID/.test(e.text()))errors.push(e.text().slice(0,180))})
 await page.addInitScript(({width,height})=>{
  window.renderTest={w:width,h:height,start({game,sea,paint,playDemo}){
   window.landmark=z=>{
    let n=0
    while(game.z<z){
     playDemo()
     game.step(1/120)
     if(++n>9000)throw Error('Unable to reach '+z)
    }
    paint(game.time)
    return {id:game.route.regionAt(game.z).id,position:game.z,hits:game.obstacleHits,
     time:game.time,image:sea.toDataURL('image/webp',.9)}
   }
  }}
 },{width,height})
 await page.route(url,r=>r.fulfill({body:source,contentType:'text/html'}))
 await page.goto(url+'#tour-demo')
 await page.waitForFunction(()=>!!window.landmark,null,{timeout:120000})
 for(const area of tourRegions){
  for(const offset of positions){
   const {image,...entry}=await page.evaluate(z=>landmark(z),area.start+offset)
   assert.equal(entry.id,area.id)
   assert.equal(entry.hits,0)
   assert(entry.position-(area.start+offset)<.4)
   assert.match(image,/^data:image\/webp;base64,/)
   const bytes=Buffer.from(image.split(',')[1],'base64')
   assert(bytes.length>4096)
   const file=area.id+'-'+offset+'.webp'
   writeFileSync(join(dir,file),bytes)
   results.push({...entry,file,sha256:createHash('sha256').update(bytes).digest('hex')})
   assert.deepEqual(errors,[])
  }
  console.log(area.index+1,area.id,area.name,results.length)
 }
 writeFileSync(join(dir,'atlas.json'),JSON.stringify({hash,width,height,positions,results},null,2))
 console.log('PASS',tourRegions.length,'regions',results.length,'frames')
}finally{await browser.close()}
