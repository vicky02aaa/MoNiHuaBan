import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']})
const page=await browser.newPage({viewport:{width:960,height:540},locale:'zh-CN'})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const click=id=>page.locator('[data-menu="'+id+'"]').click()
const down=k=>page.keyboard.down(k), up=k=>page.keyboard.up(k)
const snap=name=>page.screenshot({path:'evidence/'+name+'.png'})
const frame=()=>page.evaluate(()=>window.qaFrame())
try{
 await page.goto('http://127.0.0.1:8765/')
 await page.waitForFunction(()=>!!window.qaFrame)
 assert((await page.title()).includes('疾光'))
 assert((await page.locator('h1').innerText()).includes('疾光'))
 await snap('home')
 await click('maps')
 assert.equal(await page.locator('.map-list button').count(),8)
 await snap('maps')
 for(const [id,z] of Object.entries({mountain:1452,construction:1962,roof:2032,maintenance:2340,park:517,train:920})){
  await click('route:'+id)
  const s=await frame()
  assert(Math.abs(s.z-z)<2)
  await page.keyboard.press('m');await click('maps')
 }
 for(const id of ['harbor','lantern']){
  await click('route:'+id)
  await down('w')
  fs.mkdirSync(id)
  const rails=new Set()
  let s=await page.evaluate(()=>window.qaRead()),stage=0
  for(let i=0;i<(id==='harbor'?48:94);i++){
   if(id==='harbor'){
    if(i===4)await down('Space')
    if(i===8){await up('Space');await page.keyboard.press('e')}
    if(i===17){await page.mouse.move(490,320);await page.mouse.down({button:'right'})}
    if(i===24)await page.mouse.up({button:'right'})
   }else if(s.z>=[206,233][stage]){
    await up('Space');await down('Space');await down('f');stage++
   }
   s=await frame()
   if(s.rail)rails.add(s.rail)
   if(i%10===0)console.log('FRAME',id,i,s)
   assert.equal(s.falls,0)
   if(id==='harbor')assert(Math.abs(s.x-2.55)<.2)
   await page.screenshot({path:id+'/'+String(i).padStart(3,'0')+'.png'})
   if(i===(id==='harbor'?20:44))await snap(id)
  }
  if(id==='lantern')assert.deepEqual([...rails],['星灯长杆','星灯续杆'])
  else assert(s.z>1155&&s.y>=2.8)
  await up('Space');await up('f');await up('w')
  await page.keyboard.press('m');await click('maps')
  console.log('PASS',id,s,[...rails])
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
