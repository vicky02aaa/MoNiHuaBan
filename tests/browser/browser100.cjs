// CHROMIUM=/path/to/chromium node tests/browser/browser100.cjs [evidence folder]
// Keep the public HTML clean. In this local page only, replace the RAF dispatch
// with explicit fixed ticks. All game inputs still come through Chromium.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const out=process.argv[2]||'dist/browser100'
const base='http://127.0.0.1:8765/'
fs.mkdirSync(out,{recursive:true})
const source=fs.readFileSync('dist/疾光.html','utf8')
const tag='else requestAnimationFrame(loop)'
assert.equal(source.split(tag).length,2)
const fixture=source.replace(tag,`else {
 window.qaRead=()=>({
  mode:game.mode,difficulty:game.difficulty,started:game.started,paused:game.paused,
  z:game.z,x:game.x,v:game.v,t:game.time,y:game.y,keys:[...game.keys],air:game.air,
  action:game.action?.type,station:game.route.regionAt?.(game.z).name,
  practice:practiceMode,departure:game.departure,assist:game.snapAssist,duck:game.duck,
  quality:display.active,settings:display.values,preset:controls.preset,
  challenge:game.tour?.stage.active?.spec.name,hits:game.obstacleHits,
  lines:game.tour?.lines.wins,rings:game.tour?.slalom.wins,pursuit:!!game.pursuit,
  career:career.profile,screen:[sea.width,sea.height],bmp:[hud.width,hud.height]
 })
 window.qaTick=(steps,draw=true)=>{
  for(let n=0;n<steps;n++){
   game.snapAssist=controls.assist
   game.step(1/120)
  }
  sound?.update(game)
  if(draw)paint(game.time)
  return window.qaRead()
 }
}`)
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 const errors=[],requests=[]
 try{
  const page=await browser.newPage({viewport:{width:960,height:540},locale:'zh-CN'})
  page.setDefaultTimeout(120000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error'||/CONTEXT_LOST|WebGL: INVALID/.test(e.text()))errors.push(e.text().slice(0,600))})
  await page.route('**/*',r=>{
   if(r.request().url()===base)return r.fulfill({body:fixture,contentType:'text/html'})
   requests.push(r.request().url().slice(0,64))
   return r.abort()
  })
  await page.addInitScript(()=>{
   const NativeContext=window.AudioContext
   window.contexts=[]
   window.AudioContext=class extends NativeContext{constructor(...a){super(...a);window.contexts.push(this)}}
  })
  const load=async()=>{
   await page.goto(base)
   await page.waitForFunction(()=>!!window.qaTick||document.getElementById('loading').textContent.includes('无法启动'))
   assert(await page.locator('#loading').isHidden(),await page.locator('#loading').textContent())
  }
  const tick=(n=0,draw=true)=>page.evaluate(([n,d])=>window.qaTick(n,d),[n,draw])
  const read=()=>page.evaluate(()=>window.qaRead())
  const click=id=>page.locator('[data-menu="'+id+'"]').click()
  const snap=async name=>{
   const raw=await page.screenshot({path:path.join(out,name+'.jpg'),quality:91})
   assert(raw.length>8000,name)
   assert.deepEqual(errors,[])
  }
  const down=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k),tap=k=>page.keyboard.press(k)
  const saved=()=>page.evaluate(()=>localStorage.getItem('shiomi.journey.v1'))
  await load()
  assert.equal((await read()).departure,'summit')
  await snap('home')
  assert.equal(await page.evaluate(()=>window.contexts.length),0)
  await click('atlas')
  const buttons=await page.locator('[data-menu^="route:tour/"]').evaluateAll(all=>all.map(n=>n.dataset.menu))
  assert.equal(buttons.length,25)
  await click('atlas-info');await snap('guide')
  assert.equal(await page.locator('.atlas-row').count(),125)
  await tap('Escape');await click('maps')
  assert.equal(await page.locator('.map-list button').count(),8)
  await tap('Escape');await click('practice')
  assert.equal(await page.locator('.practice-list button').count(),15)
  await tap('Escape')
  await click('display')
  for(const act of ['quality:low','fov:fixed','blur:soft','shake:off','camera:wide','counter:on','sound:soft'])await click('view:'+act)
  await snap('display')
  await tap('Escape')
  await click('settings');await click('preset:two');await click('assist:enhanced')
  await page.locator('[data-bind="jump"]').click()
  await tap('KeyZ')
  await tap('Escape')
  await load()
  let s=await read()
  assert.equal(s.preset,'two');assert.equal(s.assist,'enhanced')
  assert.equal(s.quality,'low');assert.equal(s.settings.blur,'soft')
  assert.equal(s.settings.fov,'fixed');assert.equal(s.settings.shake,'off')
  assert(s.screen[0]<s.bmp[0]);assert.equal(s.settings.sound,'soft')
  assert.equal(await page.evaluate(()=>window.contexts.length),0)
  console.log('PASS 25+8 direct starts, 15 exercises, all settings survive reload')
  await click('free');await down('e');await down('Shift')
  s=await tick(270);await up('Shift')
  assert(s.z>7&&s.v>7)
  assert.deepEqual(await page.evaluate(()=>window.contexts.map(ctx=>ctx.state)),['running'])
  await down('s');s=await tick(24,false);await up('s')
  assert(s.x<-.53)
  await down('v');s=await tick(49,false);await up('v')
  assert(s.duck>.85)
  await tap('z')
  await page.mouse.click(480,200,{button:'left'})
  s=await tick(12);assert(s.air&&s.y>.2)
  assert.equal(s.action,'heel')
  await snap('flip')
  await tap('Escape')
  const locked=await read()
  assert(locked.paused&&!locked.keys.length)
  assert.equal((await tick(600,false)).z,locked.z)
  await up('e')
  await tap('Escape');assert(!(await read()).paused)
  await down('e');s=await tick(136);assert(s.z>locked.z+3)
  await up('e')
  await tap('Backspace');s=await read();assert.equal(s.z,0)
  assert.equal(s.assist,'enhanced')
  await tap('m');await click('settings');await click('preset:one');await click('assist:standard')
  await tap('Escape');await click('display');await click('view-defaults');await tap('Escape')
  await click('free')
  assert.deepEqual(await page.evaluate(()=>window.contexts.map(ctx=>ctx.state)),['closed'])
  await down('w');s=await tick(214);assert(s.z>6)
  await tap('Space');await page.mouse.move(510,251);await page.mouse.down({button:'right'})
  s=await tick(16);assert.equal(s.action,'grab')
  await page.mouse.up({button:'right'});await snap('grab')
  s=await tick(1200);await up('w')
  assert(s.career.stats.distance>=100&&s.career.xp>=100&&s.career.atlas[0]===1)
  await tap('m');await click('career');await snap('career')
  await click('skin:mint');await click('home')
  const before=await saved()
  assert.equal(JSON.parse(before).style,'mint')
  console.log('PASS ESDF custom Z, WASD, both mouse buttons, pause, restart, career unlock')
  for(let i=0;i<buttons.length;i++){
   const id=buttons[i]
   await click('atlas');await click(id)
   s=await read()
   assert.equal(s.z,640*i,id)
   assert.equal(s.practice,id.slice(6))
   await down('w')
   const draw=[1,3,10,12,13,17,19,23,24].includes(i)
   s=await tick(498,draw);assert(s.z>640*i+10)
   await up('w')
   if(draw)await snap(s.departure)
   await tap('Backspace');assert.equal((await read()).z,640*i,id)
   await tap('m')
  }
  assert.equal(await saved(),before)
  console.log('PASS all 25 practice launches and restarts preserve progress')
  for(const d of ['relaxed','standard','extreme']){
   await click('escape');await click('difficulty:'+d)
   s=await tick(60)
   assert(s.started&&s.pursuit&&s.z>1)
   assert.equal(s.difficulty,d);assert.equal(s.departure,'summit')
   await snap('escape-'+d)
   await tap('m')
  }
  await click('world:classic');await click('free')
  s=await tick(1);assert(!s.departure&&!s.pursuit)
  await down('w');s=await tick(180);await up('w');assert(s.z>2)
  await snap('classic')
  await tap('m');await click('maps');await click('route:harbor')
  s=await tick(0);assert.equal(s.z,1120);assert(!s.departure)
  await tap('m');await click('world:tour');await click('free')
  s=await tick(0);assert.equal(s.departure,'summit')
  assert.equal(s.career.style,'mint')
  await down('w');await tick(120,false)
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  s=await read();assert(s.paused&&!s.keys.length)
  await up('w');await tap('m');await click('home')
  for(const [name,width,height] of [['portrait',390,844],['small',320,568],['landscape',667,375],['laptop',1366,768]]){
   await page.setViewportSize({width,height})
   await page.waitForFunction(w=>document.getElementById('hud').width===w,width)
   await tick(0);await snap(name)
   const layout=await page.locator('.menu-content').evaluate(n=>{
    const buttons=[...n.querySelectorAll('button')]
    return {overrun:n.scrollWidth-n.clientWidth,
     obscured:buttons.filter(b=>{
      const rect=b.getBoundingClientRect()
      const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)
      return !hit||!b.contains(hit)
     }).map(b=>b.dataset.menu),resume:getComputedStyle(n.querySelector('.resume-run')).backgroundColor}
   })
   assert(layout.overrun<=1,JSON.stringify(layout))
   assert.deepEqual(layout.obscured,[],name)
   assert.equal(layout.resume,'rgb(255, 218, 109)')
  }
  console.log('PASS three difficulties, classic interop, focus loss, portrait menu')
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  console.log('PASS no external requests or script/GL errors')
 }finally{
  if(errors.length)console.error('page',errors)
  await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
