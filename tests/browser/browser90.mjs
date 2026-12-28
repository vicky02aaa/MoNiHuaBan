import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const [base,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']})
const ctx=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:path.join(out,'recordings'),size:{width:1280,height:720}}})
const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
await page.addInitScript(()=>{window.qaFrozen=false;window.qaTarget=null;const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=callback=>raf(function frame(t){if(window.qaFrozen){raf(frame);return}callback(t);const s=window.qaRead?.();if(s&&window.qaTarget!=null&&s.distance>=window.qaTarget){window.qaFrozen=true;window.qaTarget=null}})})
const go=async f=>{await page.goto(base+f,{timeout:90000});await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:90000});await page.bringToFront()}
const click=id=>page.locator('[data-menu="'+id+'"]').click()
const snap=async n=>assert((await page.screenshot({path:path.join(out,n+'.png')})).length>18000)
const state=()=>page.evaluate(()=>window.qaRead())
const hold=async distance=>{await page.evaluate(d=>{window.qaTarget=d;window.qaFrozen=false},distance);try{await page.waitForFunction(()=>window.qaFrozen,null,{timeout:240000,polling:50})}catch(e){console.log('CHECKPOINT FAILED',await state(),errors);throw e}const s=await state();console.log('CHECKPOINT',JSON.stringify(s));return s}
try{
 await go('old.html');await snap('v89-menu')
 await go('index.html');await click('career');await snap('v90-career');assert(await page.locator('[data-menu="skin:mint"]').isDisabled());assert(await page.locator('[data-menu="skin:night"]').isDisabled())
 await click('home');await click('free');await page.keyboard.down('w');await page.keyboard.down('Shift');let s=await hold(105);await page.keyboard.up('Shift');await page.keyboard.up('w');assert(s.profile.completed>=1&&s.profile.xp>=100&&s.falls===0);await snap('v90-ride')
 await page.keyboard.press('m');await click('career');assert(await page.locator('[data-menu="skin:mint"]').isEnabled());await click('skin:mint');await snap('v90-unlock');assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('shiomi.journey.v1')))).style,'mint')
 await page.reload({timeout:90000});await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:90000});await click('career');assert(await page.locator('[data-menu="skin:mint"]').evaluate(el=>el.classList.contains('selected')));await click('home');await click('free');await page.keyboard.down('w');s=await hold(12);await page.keyboard.up('w');assert.equal(s.skin,'mint');await snap('v90-skin-ride')
 assert.deepEqual(errors,[]);console.log('PASS actual mission, level unlock, saved skin and reload')
}finally{const video=page.video();await ctx.close();if(video)fs.copyFileSync(await video.path(),path.join(out,'v9.0-actual-play.webm'));await browser.close()}
