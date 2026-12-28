import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const base=process.argv[2],out=process.argv[3]
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{
  window.menuTestText=[]
  const clear=CanvasRenderingContext2D.prototype.clearRect,fill=CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='hud')window.menuTestText=[];return clear.apply(this,args)}
  CanvasRenderingContext2D.prototype.fillText=function(text,...args){if(this.canvas.id==='hud')window.menuTestText.push(String(text));return fill.call(this,text,...args)}
 })
 const visible=async selector=>page.locator(selector).waitFor({state:'visible',timeout:90000})
 const click=async selector=>{await visible(selector);await page.locator(selector).click()}
 const hudText=async re=>page.waitForFunction(p=>window.menuTestText.some(t=>new RegExp(p).test(t)),re,{timeout:90000})
 const launch=async()=>{
  const response=await page.goto(base+'index.html',{timeout:90000});assert.equal(response.status(),200)
  await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:90000})
  await visible('.mode-grid')
 }
 const snap=async filename=>{const bytes=await page.screenshot({path:path.join(out,filename)});assert(bytes.length>18000)}
 await launch();await snap('menu.png')
 assert.equal(await page.locator('.mode-card').count(),3)
 await click('[data-menu="settings"]');await snap('settings.png')
 await click('[data-bind="w"]');await page.keyboard.press('s')
 await visible('.binding-message');assert.match(await page.locator('.binding-message').innerText(),/冲突/)
 await page.keyboard.press('t');await page.waitForFunction(()=>document.querySelector('[data-bind="w"]').textContent==='T')
 await click('[data-bind="j"]');await page.mouse.click(15,15,{button:'middle'})
 await page.waitForFunction(()=>document.querySelector('[data-bind="j"]').textContent==='鼠标中键')
 await click('[data-bind="s"]');await page.keyboard.press('Escape');assert.match(await page.locator('.binding-message').innerText(),/取消/)
 const mapped=await page.evaluate(()=>JSON.parse(localStorage.getItem('shiomi.controls.v1')))
 assert.equal(mapped.w,'KeyT');assert.equal(mapped.j,'Mouse1')
 await launch();await click('[data-menu="settings"]')
 assert.equal(await page.locator('[data-bind="w"]').innerText(),'T')
 assert.equal(await page.locator('[data-bind="j"]').innerText(),'鼠标中键')
 await click('[data-menu="back"]');await click('[data-menu="free"]')
 await hudText('按住滑行出发');await hudText('^T$')
 await page.keyboard.press('w');await page.waitForTimeout(400);await hudText('按住滑行出发')
 await page.keyboard.down('t');await page.waitForTimeout(1200);await page.keyboard.up('t')
 await hudText('^[1-9][0-9]* m$')
 await page.keyboard.press('Escape');await visible('[data-menu="resume"]')
 await click('[data-menu="settings"]');await click('[data-menu="reset"]')
 assert.equal(await page.locator('[data-bind="w"]').innerText(),'W')
 assert.equal(await page.locator('[data-bind="j"]').innerText(),'鼠标左键')
 await click('[data-menu="back"]');await click('[data-menu="resume"]')
 await page.keyboard.press('m');await visible('.mode-grid');await click('[data-menu="escape"]')
 await hudText('追捕中')
 await page.keyboard.press('m');await click('[data-menu="practice"]');await snap('practice.png')
 assert.equal(await page.locator('.practice-list button').count(),5)
 await click('[data-menu="route:street"]');await hudText('^253 m$')
 await page.keyboard.down('w');await page.waitForTimeout(1000);await page.keyboard.up('w')
 await page.keyboard.press('Backspace');await hudText('^253 m$')
 await page.keyboard.press('m');await click('[data-menu="practice"]');await click('[data-menu="route:train"]')
 await hudText('海湾地铁站');await snap('train.png')
 assert.deepEqual(errors,[])
 console.log('PASS: loading menu, conflicts, keyboard and mouse remap, persistence, old binding disabled, pause, reset, escape, practice restart and train route')
}finally{await browser.close()}
