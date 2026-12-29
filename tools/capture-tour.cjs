// Capture the shipping game's existing renderTest canvas hook. No replay poses,
// keyframes, scores or geometry are injected. Physics runs at 120 Hz. Each
// output frame samples five steps so offline rendering has a 24 fps timebase.
// node tools/capture-tour.cjs dist/film [proof|full] [width]
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const dir=process.argv[2]||'dist/film'
const preview=process.argv[3]==='proof'
const width=Number(process.argv[4]||(preview?640:1280)),height=width*9/16
assert(Number.isInteger(height))
const start=Date.now()
const base='http://127.0.0.1:8765/'
const html=fs.readFileSync('dist/疾光.html')
// District, entry station within the district, duration in seconds.
const {script}=require('./film-data.cjs')
const file=n=>path.join(dir,'frame-'+String(n).padStart(5,'0')+'.jpg')
fs.mkdirSync(dir,{recursive:true})
const manifest={width,height,fps:24,physicsHz:120,seed:3101,proof:preview,sha256:createHash('sha256').update(html).digest('hex'),chapters:[]}
const log=path.join(dir,'cuts.json')
if(fs.existsSync(log)){
 const prior=JSON.parse(fs.readFileSync(log,'utf8'))
 for(const key of ['sha256','width','height','fps','physicsHz','seed','proof']){
  assert.equal(prior[key],manifest[key],'Use a fresh output folder when changing '+key)
 }
 assert.deepEqual(prior.script,script,'Cut list changed. Use a fresh output folder.')
}else{
 assert(!fs.readdirSync(dir).some(f=>/^frame-\d+\.jpg$/.test(f)),'Unverified frames in output folder')
}
manifest.script=script
const save=()=>{
 fs.writeFileSync(log+'.tmp',JSON.stringify(manifest,null,2))
 fs.renameSync(log+'.tmp',log)
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling']})
 try{
  const page=await browser.newPage({viewport:{width,height},locale:'zh-CN'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,450))})
  await page.addInitScript(({width,height})=>{
   window.renderTest={w:width,h:height,start({game,paint,sea,hud,playDemo}){
    const c=document.createElement('canvas'),ctx=c.getContext('2d')
    c.width=width;c.height=height
    const step=()=>{playDemo();game.step(1/120)}
    window.seek=(id,offset)=>{
     const destination=game.route.regionAt(0).id
     let count=0
     while(game.route.regionAt(game.z).id!==id||game.z%640<offset){
      step()
      if(++count>132000)throw Error('Marker unreachable '+id+' from '+destination)
     }
     return {area:game.route.regionAt(game.z).name,z:game.z,time:game.time,hits:game.obstacleHits}
    }
    window.capture=(steps,keep)=>{
     for(let i=0;i<steps;i++)step()
     if(!keep)return
     paint(game.time)
     ctx.drawImage(sea,0,0);ctx.drawImage(hud,0,0)
     return c.toDataURL('image/jpeg',.95).split(',')[1]
    }
   }}
  },{width,height})
  await page.route(base,r=>r.fulfill({body:html,contentType:'text/html'}))
  await page.goto(base+'#tour-demo')
  await page.waitForFunction(()=>!!window.capture,null,{timeout:120000})
  let index=0
  for(const [id,offset,seconds] of script){
   const marker=await page.evaluate(([id,u])=>window.seek(id,u),[id,offset])
   assert.equal(marker.hits,0)
   manifest.chapters.push({...marker,id,index,seconds})
   save()
   console.log(id,offset,index,marker.z.toFixed(1),((Date.now()-start)/1e3).toFixed(1)+'s')
   const count=seconds*24,shots=preview?[9,37,69,count-12]:Array.from({length:count},(_,k)=>k)
   // Resume from the beginning of a partial cut. The camera springs and
   // wheel trails require the preceding painted frames, not just game time.
   const missing=shots.some(k=>!fs.existsSync(file(index+k))||fs.statSync(file(index+k)).size<8200)
   let last=0
   if(missing){
    for(const k of shots){
     const dst=file(index+k)
     const bytes=await page.evaluate(n=>window.capture(n,true),(k-last)*5)
     const data=Buffer.from(bytes,'base64')
     assert(data.length>8200)
     fs.writeFileSync(dst+'.part',data)
     fs.renameSync(dst+'.part',dst)
     assert.deepEqual(errors,[])
     last=k
    }
   }else{
    await page.evaluate(n=>window.capture(n,false),shots.at(-1)*5)
   }
   index+=count
  }
  manifest.frames=index;save()
  console.log('PASS',index,'frames',index/24,'seconds',((Date.now()-start)/1e3).toFixed(1)+'s spent')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
