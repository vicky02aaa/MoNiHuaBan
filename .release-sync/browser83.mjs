import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const base=process.argv[2],out=process.argv[3]
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']})
const ctx=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:path.join(out,'recordings'),size:{width:1280,height:720}}})
const page=await ctx.newPage()
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.addInitScript(()=>{
 window.menuTestText=[];window.playHistory=[];window.qaFrozen=false;window.qaTarget=null
 // Keep normal WebGL frames and keyboard events, pausing only between evidence captures.
 const raf=window.requestAnimationFrame.bind(window)
 window.requestAnimationFrame=callback=>raf(function frame(t){if(window.qaFrozen)raf(frame);else callback(t)})
 const clear=CanvasRenderingContext2D.prototype.clearRect,fill=CanvasRenderingContext2D.prototype.fillText
 CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='hud')window.menuTestText=[];return clear.apply(this,args)}
 CanvasRenderingContext2D.prototype.fillText=function(text,...args){if(this.canvas.id==='hud'){const t=String(text);window.menuTestText.push(t);if(!window.playHistory.includes(t))window.playHistory.push(t)
 if(window.qaTarget!==null){const target=window.qaTarget,meters=/^([0-9]+) m$/.exec(t);if(typeof target==='number'?meters&&Number(meters[1])>=target:new RegExp(target).test(t)){window.qaFrozen=true;window.qaTarget=null}}}return fill.call(this,text,...args)}
})
const wait=async(re,history=false)=>{try{await page.waitForFunction(([p,h])=>(h?window.playHistory:window.menuTestText).some(t=>new RegExp(p).test(t)),[re,history],{timeout:45000})}catch(e){console.log('HUD at failure',await page.evaluate(()=>window.menuTestText));throw e}}
const hold=async target=>{
 await page.evaluate(t=>{window.qaTarget=t;window.qaFrozen=false},target)
 try{await page.waitForFunction(()=>window.qaFrozen,null,{polling:50,timeout:90000})}catch(e){console.log('Freeze target failed',target,await page.evaluate(()=>window.menuTestText));throw e}
 console.log('Reached',target,await page.evaluate(()=>window.menuTestText.filter(t=>/^[0-9]+ m$|闪避 |碰撞|接滑中|连续避障/.test(t))))
}
const resume=()=>page.evaluate(()=>{window.qaFrozen=false;window.qaTarget=null})
const go=async file=>{const r=await page.goto(base+file,{timeout:90000});assert.equal(r.status(),200);await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:90000})}
const snap=async name=>{const data=await page.screenshot({path:path.join(out,name+'.png')});assert(data.length>18000)}
const click=async selector=>{await page.locator(selector).waitFor({state:'visible',timeout:90000});await page.locator(selector).click()}
try {
 await go('old-matrix.html');await snap('old-matrix')
 await go('matrix.html');await wait('^680 m$');await snap('matrix')
 await page.keyboard.down('w');await hold(683);await page.keyboard.down('Space')
 await hold(691);await page.keyboard.up('Space');await snap('jump')
 await hold(714);await page.keyboard.down('c')
 await hold(722);await snap('duck');await hold(728);await page.keyboard.up('c')
 await hold(734);await page.keyboard.down('d');await hold(742);await page.keyboard.up('d')
 await hold('连续避障 × 3');await snap('cargo');await page.keyboard.up('w')
 assert((await page.evaluate(()=>window.menuTestText)).some(t=>/闪避 3\s+碰撞 0/.test(t)))
 console.log('PASS real keyboard jump, duck, side dodge and three consecutive obstacles')
 await go('lift.html');await page.keyboard.down('c');await page.keyboard.down('w');await hold('下蹲穿越升降梁');await snap('lift');await hold('低姿穿越');await page.keyboard.up('c');await page.keyboard.up('w')
 console.log('PASS real lowering under moving beam')
 await go('index.html');await click('[data-menu="practice"]');assert.equal(await page.locator('.practice-list button').count(),7);await click('[data-menu="route:street"]')
 await page.keyboard.down('w');await hold(263);await page.keyboard.press('Space');await page.keyboard.down('f')
 await hold('接滑中 · 贴墙滑行');await snap('wall')
 await hold(289);await page.keyboard.press('Space');await page.keyboard.down('a')
 await hold('接滑中 · 空中换墙');await page.keyboard.up('a');await snap('wall-transfer')
 await page.keyboard.press('Space');await page.keyboard.up('f');await page.keyboard.up('w')
 console.log('PASS real held F wall adhesion, jump and air wall transfer')
 await go('transfer.html');await page.keyboard.down('w');await page.keyboard.press('Space');await page.keyboard.down('f')
 await hold('接滑中 · 花坛滑台');await snap('rail');await hold(69);await page.keyboard.press('Space')
 await hold('接滑中 · 弧形杆');await snap('curve');await hold(93);await page.keyboard.press('Space')
 await hold('接滑中 · 断杆续接');await snap('transfer');await page.keyboard.up('f');await page.keyboard.up('w')
 assert.deepEqual(errors,[])
 console.log('PASS real held F continuous rail chain')
} finally {
 const video=page.video()
 await ctx.close()
 if(video)fs.copyFileSync(await video.path(),path.join(out,'v8.3-actual-play.webm'))
 await browser.close()
}
