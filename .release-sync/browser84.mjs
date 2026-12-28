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
 window.menuTestText=[];window.qaFrozen=false;window.qaTarget=null
 const raf=window.requestAnimationFrame.bind(window)
 window.requestAnimationFrame=callback=>raf(function frame(t){if(window.qaFrozen)raf(frame);else callback(t)})
 const clear=CanvasRenderingContext2D.prototype.clearRect,fill=CanvasRenderingContext2D.prototype.fillText
 CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='hud'){window.menuTestText=[];window.qaSeenDistance=false}return clear.apply(this,args)}
 CanvasRenderingContext2D.prototype.fillText=function(value,...args){
  if(this.canvas.id==='hud'){const t=String(value);window.menuTestText.push(t)
   const target=window.qaTarget,meters=/^([0-9]+) m$/.exec(t),isProgress=meters&&!window.qaSeenDistance
   if(meters)window.qaSeenDistance=true
   if(target!==null&&(typeof target==='number'?isProgress&&Number(meters[1])>=target:new RegExp(target).test(t))){window.qaFrozen=true;window.qaTarget=null}
  }
  return fill.call(this,value,...args)
 }
})
const click=async s=>{await page.locator(s).waitFor({state:'visible',timeout:90000});await page.locator(s).click()}
const go=async f=>{const r=await page.goto(base+f,{timeout:90000});assert.equal(r.status(),200);await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:90000})}
const snap=async n=>{const b=await page.screenshot({path:path.join(out,n+'.png')});assert(b.length>18000)}
const hold=async target=>{
 await page.evaluate(t=>{window.qaTarget=t;window.qaFrozen=false},target)
 try{await page.waitForFunction(()=>window.qaFrozen,null,{polling:50,timeout:90000})}catch(e){console.log('checkpoint failed',target,await page.evaluate(()=>window.menuTestText));throw e}
 console.log('reached',target,await page.evaluate(()=>window.menuTestText.filter(t=>/^[0-9]+ m$|闪避 |碰撞|追捕中|最高锁分/.test(t))))
}
const difficulties=[['relaxed','休闲',123,27],['standard','进阶',456,25],['extreme','极限',789,24]]
try{
 await go('old.html');await click('[data-menu="escape"]');await page.keyboard.press('m');await snap('old-menu')
 await go('index.html')
 await page.evaluate(()=>{localStorage.setItem('shiomi.escape.best.relaxed','123');localStorage.setItem('shiomi.escape.best','456');localStorage.setItem('shiomi.escape.best.extreme','789')})
 await click('[data-menu="escape"]')
 assert.equal(await page.locator('.difficulty-card').count(),3)
 for(const [id,name] of difficulties){const card=page.locator('[data-menu="difficulty:'+id+'"]');assert.match(await card.innerText(),new RegExp(name));assert.match(await card.innerText(),/第一次失误后/)}
 await snap('difficulty')
 for(let i=0;i<difficulties.length;i++){
  const [id,name,record,z]=difficulties[i]
  await click('[data-menu="difficulty:'+id+'"]')
  await hold('追捕中 · '+name)
  const hud=await page.evaluate(()=>window.menuTestText)
  assert(hud.some(t=>t.includes('最高锁分')&&t.includes(String(record))),JSON.stringify(hud))
  await snap(id)
  await page.keyboard.down('w');await hold(z);await page.keyboard.press('Space');await hold(36)
  const results=await page.evaluate(()=>window.menuTestText)
  assert(results.some(t=>/闪避 1\s+碰撞 0/.test(t)),JSON.stringify(results))
  await snap(id+'-jump');await page.keyboard.up('w')
  await page.keyboard.press('Backspace');await hold('追捕中 · '+name)
  await page.keyboard.press('m')
  if(i<2)await click('[data-menu="escape"]')
  console.log('PASS real selection, separate score, jump clearance and same-difficulty restart',id)
 }
 await click('[data-menu="free"]');await hold('按住滑行出发');await snap('free')
 await page.keyboard.down('w');await hold(8);await page.keyboard.up('w')
 assert(!(await page.evaluate(()=>window.menuTestText)).some(t=>t.includes('追捕中')))
 assert.deepEqual(errors,[])
 console.log('PASS free ride remains independent')
}finally{
 const video=page.video()
 await ctx.close()
 if(video)fs.copyFileSync(await video.path(),path.join(out,'v8.4-actual-play.webm'))
 await browser.close()
}
