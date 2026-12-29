// CHROMIUM=/usr/bin/chromium node tests/browser/watch100.cjs https://site/ [screenshots]
const {chromium}=require('playwright')
const {clips,seconds}=require('../../tools/film-data.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const base=process.argv[2],out=process.argv[3]||'dist/watch-test'
fs.mkdirSync(out,{recursive:true})
const uri=new URL('watch.html',base)
uri.search=new URL(base).search
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},locale:'zh-CN'})
  const errors=[]
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,180))})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  const response=await page.goto(uri.href)
  assert.equal(response.status(),200)
  await page.waitForFunction(()=>document.querySelector('video').readyState>0||document.querySelector('video').error)
  const video=page.locator('video'),buttons=page.locator('ol button')
  const info=await video.evaluate(v=>({duration:v.duration,width:v.videoWidth,height:v.videoHeight,error:v.error?.message||null}))
  assert.equal(info.error,null)
  assert.equal(info.width,1280);assert.equal(info.height,720)
  assert(Math.abs(info.duration-seconds)<.1,'Duration '+info.duration)
  assert.equal(await buttons.count(),clips.length)
  await page.waitForFunction(()=>[...document.images].every(im=>im.complete))
  assert(await page.evaluate(()=>[...document.images].every(im=>im.naturalWidth>=144)))
  const snap=async name=>{
   const bytes=await page.screenshot({path:path.join(out,name+'.jpg'),fullPage:true,quality:90})
   assert(bytes.length>9000)
  }
  for(const [w,h] of [[1366,768],[1024,700],[844,390],[390,844],[320,568]]){
   await page.setViewportSize({width:w,height:h})
   const dims=await page.evaluate(()=>({
    width:document.documentElement.scrollWidth,
    video:document.querySelector('video').getBoundingClientRect().width,
    rows:[...document.querySelectorAll('ol button')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent)
   }))
   assert.equal(dims.width,w);assert(dims.video>280)
   assert.deepEqual(dims.rows,[])
   if(w>840){
    const delta=await page.evaluate(()=>document.querySelector('aside').offsetHeight-document.querySelector('section').offsetHeight)
    assert.equal(delta,0)
    assert(await page.evaluate(()=>document.querySelector('ol').scrollHeight>document.querySelector('ol').offsetHeight))
   }
   if(w===1366||w===390)await snap('watch-'+w)
  }
  await page.setViewportSize({width:1366,height:768})
  await video.evaluate(v=>{v.muted=true;v.textTracks[0].mode='showing'})
  await page.locator('.play').click()
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.2)
  await page.waitForFunction(()=>document.querySelector('video').textTracks[0].cues?.length>0)
  assert.equal(await video.evaluate(v=>v.textTracks[0].cues.length),clips.length*2)
  let time=0
  for(const [i,[id,,sec,area,title]] of clips.entries()){
   const b=buttons.nth(i)
   console.log('Checking',time,area,title)
   await b.click()
   await page.waitForFunction(start=>{
    const v=document.querySelector('video')
    return !v.seeking&&!v.paused&&v.currentTime>=start&&v.currentTime<start+2
   },time)
   assert.equal(await b.getAttribute('aria-current'),'true')
   assert.equal(await page.locator('#current').textContent(),area+' · '+title)
   assert.equal(await page.locator('.practice').getAttribute('href'),'./#tour/'+id)
   if(i===11)await snap('watch-train')
   time+=sec
  }
  await video.evaluate(v=>{v.pause();v.currentTime=1})
  await page.waitForFunction(()=>document.querySelector('ol li:first-child button').hasAttribute('aria-current'))
  await page.goto('about:blank')
  await page.goto(uri.href+'#clip-09')
  await page.waitForFunction(()=>{
   const v=document.querySelector('video')
   return v.readyState>=2&&!v.seeking&&v.currentTime>=47&&v.currentTime<48
  })
  assert(await video.evaluate(v=>v.paused&&v.controls))
  await snap('watch-linked')
  assert.equal(await page.locator('.practice').getAttribute('href'),'./#tour/market')
  assert.equal(await page.locator('#notice').isVisible(),false)
  assert.deepEqual(errors,[])
  console.log('PASS',info,clips.length,'seeks, 32 captions, 5 sizes, linked practice, deep link, no errors')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
