// Migration on one origin. Pass the v9.1 Pages index.html and build v10 first.
// Only the in-memory test copy has its RAF dispatcher replaced by fixed ticks.
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
const {chromium}=require('playwright')
const origin='http://127.0.0.1:8765/'
const key='shiomi.journey.v1'
const old=readFileSync(process.argv[2],'utf8')
assert.equal(createHash('sha256').update(old).digest('hex'),
 '0aa1206666c4e7e4979335ca2687142933470298243210249058b1d22c65ce93','Expected the v9.1 Pages build')
const build=readFileSync('dist/疾光.html','utf8')
const hook='else requestAnimationFrame(loop)'
function instrument(text){
 assert.equal(text.split(hook).length,2)
 return text.replace(hook,`else {
  window.qaRead=()=>({preset:controls.preset,assist:controls.assist,career:career.profile,
   best,z:game.z,air:game.air,canSave:!!storage,area:game.route.regionAt?.(game.z)?.id})
  window.qaTick=n=>{
   for(let i=0;i<n;i++){game.snapAssist=controls.assist;game.step(1/120)}
   paint(game.time)
   return window.qaRead()
  }
 }`)
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 const errors=[],requests=[]
 try{
  let body=instrument(old)
  const page=await browser.newPage({viewport:{width:960,height:540},locale:'zh-CN'})
  page.setDefaultTimeout(120000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error'||/WebGL: INVALID|CONTEXT_LOST/.test(e.text()))errors.push(e.text().slice(0,180))})
  await page.route('**/*',r=>{
   if(r.request().url()===origin)return r.fulfill({body,contentType:'text/html'})
   requests.push(r.request().url().slice(0,90));return r.abort()
  })
  const click=id=>page.locator('[data-menu="'+id+'"]').click()
  const tick=n=>page.evaluate(n=>qaTick(n),n)
  const load=async(first=false)=>{
   if(first)await page.goto(origin)
   else await page.reload()
   await page.waitForFunction(()=>!!window.qaRead||document.querySelector('#loading')?.textContent.includes('无法启动'))
   assert.deepEqual(errors,[])
   assert(await page.locator('#loading').isHidden(),await page.locator('#loading').textContent())
   return page.evaluate(()=>qaRead())
  }
  const saved=()=>page.evaluate(()=>({...localStorage}))
  await load(true)
  // Use the old game to earn the first skin, choose ESDF and rebind jump.
  await click('free')
  await page.keyboard.down('w')
  const first=await tick(1960)
  await page.keyboard.up('w')
  assert(first.z>=100&&first.career.xp>=100)
  await page.keyboard.press('m')
  await click('career');await click('skin:mint');await click('home')
  await click('settings');await click('preset:two');await click('assist:enhanced')
  await page.locator('[data-bind="jump"]').click()
  await page.keyboard.press('KeyZ');await page.keyboard.press('Escape')
  // Seed sentinel scores separately to detect accidental record sharing.
  await page.evaluate(()=>{
   localStorage.setItem('shiomi.endless.best','81721')
   localStorage.setItem('shiomi.escape.best','12345')
   localStorage.setItem('shiomi.escape.best.extreme','44444')
  })
  const before=await saved(),profile=JSON.parse(before[key])
  assert.equal(profile.style,'mint');assert(!Object.hasOwn(profile,'atlas'))
  body=instrument(build)
  const next=await load()
  assert(next.canSave)
  assert.deepEqual(next.career,{...profile,atlas:Array(25).fill(0)})
  assert.equal(next.assist,'enhanced');assert.equal(next.preset,'two')
  assert.equal(next.best,0)
  assert.deepEqual(await saved(),before,'Opening the new menu must not alter the save')
  await click('free');await page.keyboard.down('e')
  const run=await tick(182)
  assert.equal(run.area,'summit');assert(run.z>1)
  await page.keyboard.press('z')
  const jump=await tick(19);assert(jump.air)
  await tick(1050);await page.keyboard.up('e')
  const after=await load()
  const stored=await saved()
  assert.deepEqual(JSON.parse(stored[key]),after.career)
  assert.equal(after.career.style,'mint')
  assert(after.career.stats.distance>profile.stats.distance+20)
  assert.deepEqual(after.career.atlas,[1,...Array(24).fill(0)])
  for(const [name,value] of Object.entries(before))if(name!==key)assert.equal(stored[name],value,name)
  console.log('PASS v9.1 → v10.0',Math.floor(profile.stats.distance),'m →',Math.floor(after.career.stats.distance),
   'm, XP, mint skin, ESDF, Z, enhanced assist, classic scores, atlas')
  // Some browsers refuse all site storage, particularly for local files.
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{
   get(){throw new DOMException('No storage for this origin','SecurityError')}
  }))
  const noSave=await load()
  assert(!noSave.canSave);assert.equal(noSave.career.xp,0)
  await click('free');await page.keyboard.down('w')
  const ephemeral=await tick(1580)
  assert(ephemeral.z>100&&ephemeral.career.stats.distance>100)
  await page.keyboard.up('w')
  assert.equal((await load()).career.xp,0)
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  console.log('PASS unavailable storage, local session still playable, no external resources')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
