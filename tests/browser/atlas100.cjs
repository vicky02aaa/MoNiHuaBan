// CHROMIUM=/path/to/chromium node tests/browser/atlas100.cjs https://site/ [screenshots]
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const [base,out='dist/atlas-test']=process.argv.slice(2)
const offline=process.argv.includes('--offline')
const game=offline?'index.html':'./'
const uri=new URL('atlas.html',base)
uri.search=new URL(base).search
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const {areas}=await import('../../tools/atlas-data.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},locale:'zh-CN'})
  const errors=[]
  page.setDefaultTimeout(90000)
  if(offline)await page.route('**/*',r=>{
   if(new URL(r.request().url()).origin===uri.origin)return r.continue()
   errors.push('Unexpected external request in offline bundle')
   return r.abort()
  })
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,180))})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  const snap=async name=>page.screenshot({path:path.join(out,name+'.jpg'),fullPage:true,quality:90})
  const check=async n=>{
   const a=areas[n]
   await page.waitForFunction(id=>document.querySelector('#scene').src.endsWith('/'+id+'.webp')&&
    Array.from(document.images).every(im=>im.complete),a.id)
   const data=await page.evaluate(()=>{
    const q=s=>document.querySelector(s)
    return {
     n:q('#area').textContent,s:q('#surface').textContent,guide:q('#advice').textContent,
     fixture:q('#fixtures').textContent,lines:q('#lines').textContent,events:q('#events').textContent,
     images:[...document.images].map(i=>[i.naturalWidth,i.naturalHeight]),
     practice:q('#practice').getAttribute('href'),demo:q('#demo').getAttribute('href'),
     current:['.stop','.group','.mini'].map(s=>[...document.querySelectorAll(s)]
      .flatMap((v,i)=>v.getAttribute('aria-pressed')==='true'?[i]:[])),
     overflow:[...document.querySelectorAll('header,.group,.mini span,article,.actions a,#surface')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent)
    }
   })
   assert.deepEqual(data.overflow,[])
   assert.deepEqual(data.current,[[n],[Math.floor(n/5)],[n%5]])
   assert.deepEqual(data.images,Array(6).fill([960,540]))
   assert.equal(data.n,a.name);assert(data.s.includes(a.surface)&&data.s.includes(' '+a.drop+' m'))
   assert.deepEqual([data.fixture,data.lines,data.events],[a.fixtures,a.lines,a.events].map(v=>v.join('、')))
   assert.equal(data.guide,a.advice)
   assert.equal(data.practice,game+'#tour/'+a.id)
   assert.equal(data.demo,game+'#tour-demo/'+a.id)
   assert.deepEqual(errors,[])
  }
  const response=await page.goto(uri.href)
  assert.equal(response.status(),200)
  if(offline){
   assert(await page.evaluate(()=>[...document.links].every(a=>a.origin===location.origin)))
   assert.equal(await page.locator('nav a').first().getAttribute('href'),'index.html#tour-demo')
  }
  const stops=page.locator('.stop'),groups=page.locator('.group'),mini=page.locator('.mini')
  assert.equal(await stops.count(),25);assert.equal(await groups.count(),5)
  await check(0);await snap('summit')
  for(let n=0;n<25;n++){
   await stops.nth(n).click()
   await check(n)
  }
  console.log('PASS 25 stops and photos, 50 practice and demo links, terrain and advice')
  await page.keyboard.press('ArrowRight');await check(0)
  await page.locator('#prev').click();await check(24)
  await page.locator('#next').click();await check(0)
  await page.keyboard.press('ArrowLeft');await check(24)
  for(let i=0;i<5;i++){
   await groups.nth(i).click();await check(i*5)
   await mini.nth(2).click();await check(i*5+2)
  }
  for(const [width,height] of [[1280,720],[1024,700],[844,390],[768,1024],[390,844],[320,568]]){
   await page.setViewportSize({width,height})
   await groups.nth(3).click();await mini.nth(2).click()
   await check(17)
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
   if(width===1280||width===320)await snap('rail-'+width)
  }
  await page.setViewportSize({width:390,height:844})
  await page.goto('about:blank');await page.goto(uri.href+'#reef');await check(23)
  await snap('reef-mobile')
  assert.deepEqual(errors,[])
  console.log('PASS 5 chapters, wraparound, arrows, 7 viewport sizes, #reef on a fresh load')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
