import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const [base,out]=process.argv.slice(2)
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
  if(s&&target&&(target.z!=null?s.z>=target.z:target.grind?s.grind===target.grind:target.landed?!s.air&&s.recovery>0:target.line?s.line?.count>=target.line:false)){window.qaFrozen=true;window.qaTarget=null}
 })
})
const state=()=>page.evaluate(()=>window.qaRead())
const go=async f=>{await page.goto(base+f,{timeout:90000});await page.waitForFunction(()=>document.getElementById('loading').hidden&&!!window.qaRead,null,{timeout:90000});await page.bringToFront()}
const hold=async target=>{await page.evaluate(t=>{window.qaTarget=t;window.qaFrozen=false},target);try{await page.waitForFunction(()=>window.qaFrozen,null,{polling:50,timeout:65000})}catch(e){console.log('checkpoint failure',target,await state(),errors);throw e}const s=await state();console.log('CHECKPOINT',JSON.stringify(target),JSON.stringify(s));return s}
const snap=async n=>assert((await page.screenshot({path:path.join(out,n+'.png')})).length>18000)
async function wall(file,flip){
 await go(file);await page.keyboard.down('w');await hold({z:263});await page.keyboard.press('Space');await page.keyboard.down('f')
 let s=await hold({grind:'wall'});assert.equal(s.falls,0);await snap(flip?'line-wall':'v88-wall');await page.keyboard.up('f')
 await hold({z:277});await page.keyboard.press('Space');if(flip)await page.keyboard.press('q')
 s=await hold({landed:true});assert(s.falls===0&&s.recovery>0);await snap(flip?'line-air':'v88-landing')
 if(flip){assert(s.line.count>=2);await page.mouse.move(640,420);await page.mouse.down();await hold({z:s.z+17});await page.mouse.up();s=await hold({line:3});assert(s.line.tier>=2);await snap('line-three')}
 await page.keyboard.up('w')
}
try{await wall('old-motion.html',false);await wall('line.html',true);assert.deepEqual(errors,[]);console.log('PASS v8.8 wall / landing and v8.9 wall → shove → manual')}
finally{const video=page.video();await ctx.close();if(video)fs.copyFileSync(await video.path(),path.join(out,'v8.9-actual-play.webm'));await browser.close()}
