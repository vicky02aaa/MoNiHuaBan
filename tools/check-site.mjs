// Exercise published URLs at normal browser speed. Observe canvas text only.
// CHROMIUM=/path/to/chromium node tools/check-site.mjs https://host/project/ [out] [--game-only]
import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const base=new URL(process.argv[2]),out=process.argv[3]||'dist/live'
const gameOnly=process.argv.includes('--game-only')
const link=route=>{
 const url=new URL(route,base);url.search=base.search
 return url.href
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
 args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling']})
mkdirSync(out,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:960,height:540},locale:'zh-CN'})
 page.setDefaultTimeout(120000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(/CONTEXT_LOST|WebGL: INVALID|Uncaught /.test(e.text()))errors.push(e.text().slice(0,320))})
 page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 await page.addInitScript(()=>{
  window.live={frames:0,metres:0,area:'',pursuit:'',lost:0}
  document.addEventListener('webglcontextlost',()=>live.lost++,true)
  const draw=CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.fillText=function(label,x,y,...args){
   if(this.canvas.id==='hud'){
    const s=String(label)
    if(y===110&&/^[\d.]+ k?m$/.test(s)){live.metres=Math.round(parseFloat(s)*(s.endsWith('km')?1000:1));live.frames++}
    else if(y===110&&/[\u4e00-\u9fff]/.test(s))live.area=s
    if(s.startsWith('追捕中'))live.pursuit=s
   }
   return draw.call(this,label,x,y,...args)
  }
 })
 const snap=async name=>{
  const raw=await page.screenshot({path:join(out,name+'.jpg'),quality:92})
  assert(raw.length>9000,name)
  const state=await page.evaluate(()=>({title:document.title,...window.live}))
  assert.equal(state.lost,0)
  assert.deepEqual(errors,[])
  console.log('PASS',name,JSON.stringify(state))
 }
 const load=async route=>{
  // Force a new document on fragment-only navigation. The hash is a launch
  // option and changing it in a running game must not discard a live run.
  await page.goto('about:blank')
  const res=await page.goto(link(route))
  assert.equal(res.status(),200,route)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden||
   document.querySelector('#loading')?.textContent.includes('无法启动'))
  assert(await page.locator('#loading').isHidden(),await page.locator('#loading').textContent())
  assert.match(await page.title(),/10\.0/)
 }
 const reach=n=>page.waitForFunction(n=>live.metres>=n,n)
 const tap=k=>page.keyboard.press(k),down=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k)
 const button=k=>page.locator('[data-menu="'+k+'"]')
 await load('./')
 assert.equal(await button('world:tour').getAttribute('aria-pressed'),'true')
 await snap('home')
 await button('atlas').click()
 assert.equal(await page.locator('[data-menu^="route:tour/"]').count(),25)
 await snap('atlas')
 await tap('Escape');await button('free').click()
 await down('w');await down('Shift');await reach(4)
 await tap('Space');await page.mouse.click(403,257,{button:'left'})
 await reach(15);await up('Shift')
 await page.waitForFunction(()=>live.area==='霜冠之巅')
 await snap('tour')
 await tap('Escape');await up('w')
 assert(await button('resume').isVisible());await snap('pause')
 await button('resume').click()
 await tap('Backspace');await page.waitForFunction(()=>live.metres===0)
 await down('w');await reach(2);await up('w')
 await snap('restart')
 for(const [url,name,start,area] of [
  ['#chase','chase',4,'霜冠之巅'],['#tour/reef','reef',14730,'鲸落隧道'],
  ['tour-demo.html','tour-demo',5,'霜冠之巅'],['harbor.html','harbor',1160],
  ['demo.html','demo',2]
 ]){
  await load(url)
  const playing=!name.includes('demo')
  if(playing)await down('w')
  await reach(start)
  if(name==='chase')assert.match(await page.evaluate(()=>live.pursuit),/进阶/)
  if(name==='harbor'){await page.mouse.click(330,220,{button:'right'});await reach(1190)}
  if(area)assert.equal(await page.evaluate(()=>live.area),area)
  if(playing)await up('w')
  await snap(name)
 }
 if(!gameOnly){
  await page.goto(link('atlas.html#rail'))
  await page.locator('#demo').click()
  await reach(10886)
  assert.equal(await page.evaluate(()=>live.area),'西湾编组站')
  assert.equal(new URL(page.url()).hash,'#tour-demo/rail')
  assert.match(await page.title(),/10\.0/)
  await snap('rail-demo')
  const res=await page.goto(link('watch.html'))
  assert.equal(res.status(),200)
  await page.locator('video').evaluate(v=>{v.muted=true})
  await page.locator('.play').click()
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.25)
  assert(await page.locator('video').evaluate(v=>Math.abs(v.duration-95)<.1))
  await page.locator('ol button').nth(11).click()
  await page.waitForFunction(()=>document.querySelector('video').currentTime>=65)
  assert.equal(await page.locator('.practice').getAttribute('href'),'./#tour/rail')
  await snap('watch')
 }
 assert.deepEqual(errors,[])
 console.log('PASS live browser',base.href)
}finally{await browser.close()}
