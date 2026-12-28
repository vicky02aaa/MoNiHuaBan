import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const base=process.argv[2],out=process.argv[3]
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']})
const ctx=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:path.join(out,'recordings'),size:{width:1280,height:720}}})
const page=await ctx.newPage(),errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.addInitScript(()=>{
 window.qaFrozen=false;window.qaTarget=null
 const raf=window.requestAnimationFrame.bind(window)
 window.requestAnimationFrame=callback=>raf(function frame(t){
  if(window.qaFrozen){raf(frame);return}
  callback(t)
  const s=window.qaRead?.(),target=window.qaTarget
  if(s&&target&&(target.z!=null?s.z>=target.z:target.fx?!!s.view?.[target.fx]:s.grind===target.grind)){window.qaFrozen=true;window.qaTarget=null}
 })
})
const go=async f=>{const r=await page.goto(base+f,{timeout:90000});assert.equal(r.status(),200);await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:90000})}
const snap=async n=>{const b=await page.screenshot({path:path.join(out,n+'.png')});assert(b.length>18000)}
const state=()=>page.evaluate(()=>window.qaRead())
const hold=async target=>{
 await page.evaluate(t=>{window.qaTarget=t;window.qaFrozen=false},target)
 try{await page.waitForFunction(()=>window.qaFrozen,null,{polling:50,timeout:90000})}
 catch(e){console.log('checkpoint failure',target,await state());throw e}
 const s=await state();console.log('reached',target,s);return s
}
try{
 await go('old.html');await page.keyboard.down('w');await hold({z:1461});await page.keyboard.press('Space');await page.keyboard.down('f');await hold({grind:'山脊长杆'});await snap('old-mountain');await page.keyboard.up('w');await page.keyboard.up('f');await go('old-roof.html');await page.keyboard.down('w');await hold({z:2035});await snap('old-roof');await page.keyboard.up('w')
 await go('mountain.html');await snap('mountain');await page.keyboard.down('w')
 await hold({z:1461});await page.keyboard.press('Space');await page.keyboard.down('f')
 let s=await hold({grind:'山脊长杆'});assert(s.region==='mountain'&&s.falls===0&&s.view.trails>0&&s.view.outerTrack);await snap('mountain-rail')
 await page.keyboard.press('Space');await page.keyboard.up('f');await page.keyboard.up('w')
 console.log('PASS mountain actual jump and held F rail catch')
 await go('construction.html');await snap('construction');await page.keyboard.down('w')
 await hold({z:1969});await page.keyboard.press('Space');s=await hold({z:1974});assert(s.view.rain);await snap('construction-jump');s=await hold({fx:'landing'});await snap('landing-pulse')
 s=await hold({z:1997});assert(s.gates.some(g=>g.zone==='construction'&&g.z===1974&&g.resolved&&!g.hit),JSON.stringify(s));await page.keyboard.down('c');await hold({z:2005});await snap('construction-duck')
 s=await hold({z:2010});await page.keyboard.up('c')
 assert(s.gates.some(g=>g.zone==='construction'&&g.z===2006&&g.resolved&&!g.hit),JSON.stringify(s))
 assert.equal(s.hits,0);console.log('PASS construction jump then crouch and landing pulse');await page.keyboard.down('Shift');s=await hold({fx:'rush'});await snap('speed-rush');await page.keyboard.up('Shift');await page.keyboard.up('w');console.log('PASS actual speed effect')
 await go('maintenance.html');await page.keyboard.down('c');await page.keyboard.down('w');s=await hold({z:2347});assert(!s.view.rain&&s.view.tunnel&&s.view.trails>0);await snap('maintenance')
 s=await hold({z:2352});await page.keyboard.up('c');await page.keyboard.up('w')
 assert(s.gates.some(g=>g.zone==='maintenance'&&g.resolved&&!g.hit),JSON.stringify(s));assert.equal(s.hits,0)
 console.log('PASS moving maintenance gate real crouch')
 await go('roof.html');await page.keyboard.down('w');s=await hold({z:2035});await snap('roof')
 assert(s.region==='roof'&&s.coast&&Math.abs(s.y-s.roof)<.15&&s.view.outerTrack,JSON.stringify(s))
 s=await hold({z:2045});await snap('roof-exit');await page.keyboard.up('w');assert(s.coast&&s.falls===0&&Math.abs(s.y-s.roof)<.15)
 console.log('PASS roof bridge and continuous supported descent')
 assert.deepEqual(errors,[])
}finally{
 const video=page.video();await ctx.close();if(video)fs.copyFileSync(await video.path(),path.join(out,'v8.6-actual-play.webm'));await browser.close()
}
