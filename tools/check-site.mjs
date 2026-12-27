import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const base = process.argv[2]
const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try {
  const page = await browser.newPage({viewport:{width:960,height:540}})
  const errors = []
  page.on('pageerror', e=>errors.push(e.message))
  // Observe the live HUD without changing the normal requestAnimationFrame loop.
  await page.addInitScript(()=>{
    const draw=CanvasRenderingContext2D.prototype.fillText
    window.observed=new Set()
    CanvasRenderingContext2D.prototype.fillText=function(label,...args){
      if(this.canvas.id==='hud'){
        const s=String(label)
        if(/^\d+(\.\d+)? (km|m)$/.test(s)) window.metres=parseFloat(s)*(s.endsWith('km')?1000:1)
        if(/[\u4e00-\u9fa5]/.test(s))window.observed.add(s)
      }
      return draw.call(this,label,...args)
    }
  })
  for(const path of ['index.html','harbor.html','demo.html']){
    const response = await page.goto(path==='index.html'?base:base+path,{timeout:90000})
    assert.equal(response.status(),200)
    await page.waitForFunction(()=>document.getElementById('loading')?.hidden,null,{timeout:90000})
    if(path!=='demo.html'){
      await page.keyboard.down('w')
      if(path==='index.html'){
        await page.waitForFunction(()=>window.metres>=1,null,{timeout:90000})
        await page.keyboard.press('Space')
        await page.keyboard.press('q')
        await page.waitForFunction(()=>window.metres>=10,null,{timeout:90000})
      }else{
        await page.waitForFunction(()=>window.metres>=1160,null,{timeout:120000})
        await page.mouse.click(330,220,{button:'right'})
        await page.waitForFunction(()=>window.metres>=1190,null,{timeout:90000})
      }
      await page.keyboard.up('w')
      console.log('HUD',path,await page.evaluate(()=>[window.metres,...window.observed].slice(-24)))
    }else{
      await page.waitForFunction(()=>window.metres>=2,null,{timeout:90000})
    }
    const bytes = await page.screenshot({path:path+'.png',timeout:60000})
    assert(bytes.length>18000)
    console.log('Rendered',path,bytes.length)
  }
  await page.goto(base+'watch.html')
  await page.locator('video').evaluate(v=>{v.muted=true;return v.play()})
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.1)
  assert(await page.locator('video').evaluate(v=>v.duration>70))
  assert.deepEqual(errors,[])
  console.log('Playback OK',base)
} finally {
  await browser.close()
}
