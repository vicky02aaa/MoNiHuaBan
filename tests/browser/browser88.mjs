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
  if(s&&target&&(target.z!=null?s.z>=target.z:target.grind?s.grind===target.grind:target.landed?!s.air&&s.recovery>0:false)){window.qaFrozen=true;window.qaTarget=null}
 })
})
const state=()=>page.evaluate(()=>window.qaRead())
const go=async f=>{await page.goto(base+f,{timeout:90000});await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:90000});console.log('START',await state());await page.bringToFront()}
const hold=async target=>{await page.evaluate(t=>{window.qaTarget=t;window.qaFrozen=false},target);try{await page.waitForFunction(()=>window.qaFrozen,null,{polling:50,timeout:65000})}catch(e){console.log('checkpoint failure',target,await state(),errors);throw e}const s=await state();console.log('CHECKPOINT',JSON.stringify(target),JSON.stringify(s));return s}
const snap=async n=>{const b=await page.screenshot({path:path.join(out,n+'.png')});assert(b.length>18000)}
try{
 await go('old.html');await snap('old-wall')
 await go('motion.html');await snap('motion-start');await page.keyboard.down('w')
 await hold({z:262});await page.keyboard.press('Space');await page.keyboard.down('f')
 let s=await hold({grind:'wall'});assert(s.view.outerTrack&&s.falls===0);await snap('motion-wall');await page.keyboard.up('f')
 s=await hold({z:277});const x=s.x;await page.keyboard.press('Space');s=await hold({z:282});assert(s.air&&s.x>x);await snap('wall-exit')
 s=await hold({landed:true});assert(s.falls===0&&s.recovery>0&&s.x>x+.4);await snap('landing-recovery');await page.keyboard.up('w')
 console.log('PASS actual wall catch, rebound and landing')
 await go('mountain.html');await page.keyboard.down('w');await hold({z:1460});await page.keyboard.press('Space');await page.keyboard.down('f');s=await hold({grind:'rail'});assert(s.view.outerTrack&&s.falls===0);await snap('mountain-catch');await page.keyboard.up('f');await page.keyboard.up('w')
 console.log('PASS mountain held-F rail catch')
 assert.deepEqual(errors,[])
}finally{const video=page.video();await ctx.close();if(video)fs.copyFileSync(await video.path(),path.join(out,'v8.8-actual-play.webm'));await browser.close()}
