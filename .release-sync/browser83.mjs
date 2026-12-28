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
 window.menuTestText=[];window.playHistory=[]
 const clear=CanvasRenderingContext2D.prototype.clearRect,fill=CanvasRenderingContext2D.prototype.fillText
 CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='hud')window.menuTestText=[];return clear.apply(this,args)}
 CanvasRenderingContext2D.prototype.fillText=function(text,...args){if(this.canvas.id==='hud'){const t=String(text);window.menuTestText.push(t);if(!window.playHistory.includes(t))window.playHistory.push(t)}return fill.call(this,text,...args)}
})
const wait=async(re,history=false)=>{try{await page.waitForFunction(([p,h])=>(h?window.playHistory:window.menuTestText).some(t=>new RegExp(p).test(t)),[re,history],{timeout:45000})}catch(e){console.log('HUD at failure',await page.evaluate(()=>window.menuTestText));throw e}}
const go=async file=>{const r=await page.goto(base+file,{timeout:90000});assert.equal(r.status(),200);await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:90000})}
const snap=async name=>{const data=await page.screenshot({path:path.join(out,name+'.png')});assert(data.length>18000)}
const click=async selector=>{await page.locator(selector).waitFor({state:'visible',timeout:90000});await page.locator(selector).click()}
try {
 await go('old-matrix.html');await snap('old-matrix')
 await go('matrix.html');await wait('^680 m$');await snap('matrix')
 await page.keyboard.down('w');await wait('^68[2-4] m$');await page.keyboard.down('Space')
 await wait('^69[0-2] m$');await page.keyboard.up('Space');await snap('jump')
 await wait('^71[2-6] m$');await page.keyboard.down('c')
 await wait('^72[0-3] m$');await snap('duck');await wait('^72[6-9] m$');await page.keyboard.up('c')
 await wait('^73[2-5] m$');await page.keyboard.down('d');await wait('^74[0-3] m$');await page.keyboard.up('d')
 await wait('连续避障 × 3',true);await snap('cargo');await page.keyboard.up('w')
 console.log('PASS real keyboard jump, duck, side dodge and three consecutive obstacles')
 await go('lift.html');await page.keyboard.down('c');await page.keyboard.down('w');await wait('下蹲穿越升降梁');await snap('lift');await wait('低姿穿越',true);await page.keyboard.up('c');await page.keyboard.up('w')
 console.log('PASS real lowering under moving beam')
 await go('index.html');await click('[data-menu="practice"]');assert.equal(await page.locator('.practice-list button').count(),7);await click('[data-menu="route:street"]')
 await page.keyboard.down('w');await wait('^26[2-4] m$');await page.keyboard.press('Space');await page.keyboard.down('f')
 await wait('接滑中 · 贴墙滑行');await snap('wall')
 await wait('^28[8-9] m$');await page.keyboard.press('Space');await page.keyboard.down('a')
 await wait('接滑中 · 空中换墙');await page.keyboard.up('a');await snap('wall-transfer')
 await page.keyboard.press('Space');await page.keyboard.up('f');await page.keyboard.up('w')
 console.log('PASS real held F wall adhesion, jump and air wall transfer')
 await go('transfer.html');await page.keyboard.down('w');await page.keyboard.press('Space');await page.keyboard.down('f')
 await wait('接滑中 · 花坛滑台');await snap('rail');await wait('^6[89] m$');await page.keyboard.press('Space')
 await wait('接滑中 · 弧形杆');await snap('curve');await wait('^9[23] m$');await page.keyboard.press('Space')
 await wait('接滑中 · 断杆续接');await snap('transfer');await page.keyboard.up('f');await page.keyboard.up('w')
 assert.deepEqual(errors,[])
 console.log('PASS real held F continuous rail chain')
} finally {
 const video=page.video()
 await ctx.close()
 if(video)fs.copyFileSync(await video.path(),path.join(out,'v8.3-actual-play.webm'))
 await browser.close()
}
