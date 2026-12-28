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
  if(s&&target&&s.z>=target.z){window.qaFrozen=true;window.qaTarget=null}
 })
})
const go=async f=>{await page.goto(base+f,{timeout:90000});await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:90000})}
const state=()=>page.evaluate(()=>window.qaRead())
const hold=async z=>{await page.evaluate(z=>{window.qaTarget={z};window.qaFrozen=false},z);try{await page.waitForFunction(()=>window.qaFrozen,null,{polling:50,timeout:90000})}catch(e){console.log('checkpoint failure',z,await state(),errors);throw e}const s=await state();console.log('CHECKPOINT',z,JSON.stringify(s));return s}
const snap=async n=>{const b=await page.screenshot({path:path.join(out,n+'.png')});assert(b.length>18000)}
try{
 await go('old.html');console.log('OLD',await state());await snap('old-matrix')
 await go('crisis.html');console.log('NEW',await state());await page.bringToFront();await page.keyboard.down('w')
 let s=await hold(676);assert(s.crisis?.id===4);await snap('crisis-warning')
 await hold(683);await snap('crisis-before');await page.keyboard.press('Space');s=await hold(691.2);assert(s.y>.5&&s.hits===0);await snap('crisis-jump')
 s=await hold(710);assert.equal(s.crisis.progress,1);await page.keyboard.down('c');s=await hold(723);assert(s.duck>.9);await snap('crisis-duck')
 await hold(726);await page.keyboard.up('c')
 s=await hold(740);assert.equal(s.crisis.progress,2);await page.keyboard.down('d');await hold(747);await page.keyboard.up('d')
 s=await hold(756.5);assert.equal(s.wins,1);assert.equal(s.hits,0);assert.equal(s.result.won,true);await snap('crisis-reward')
 await page.keyboard.up('w');console.log('PASS actual jump, crouch, steer and single reward')
 assert.deepEqual(errors,[])
}finally{const video=page.video();await ctx.close();if(video)fs.copyFileSync(await video.path(),path.join(out,'v8.7-actual-play.webm'));await browser.close()}
