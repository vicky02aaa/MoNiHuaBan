// npm run build, then node tests/browser/endurance100.cjs [minutes] [width]
// Reads the shipping HTML as-is. Observe actual canvas text and WebGL loss.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {createHash}=require('node:crypto')
const minutes=Number(process.argv[2]||30),width=Number(process.argv[3]||800)
const artifact=path.resolve('dist/疾光.html'),source=fs.readFileSync(artifact)
const uri='http://127.0.0.1:8765/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--enable-precise-memory-info']})
 try{
  const page=await browser.newPage({viewport:{width,height:Math.round(width*9/16)},locale:'zh-CN'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error'||/CONTEXT_LOST/.test(e.text()))errors.push(e.text().slice(0,500))})
  await page.route('**/*',r=>r.request().url()===uri?r.fulfill({body:source,contentType:'text/html'}):r.abort())
  await page.addInitScript(()=>{
   const m=window.readout={frames:0,distance:0,area:'',losses:0}
   document.addEventListener('webglcontextlost',()=>m.losses++,true)
   const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
   proto.fillText=function(...args){
    const [s,,y]=args
    if(y===110&&this.canvas.id==='hud'){
     if(/^[\d.]+ k?m$/.test(s)){
      m.frames++
      m.distance=Math.round(parseFloat(s)*(s.endsWith(' km')?1000:1))
     }else m.area=s
    }
    return draw.apply(this,args)
   }
  })
  await page.goto(uri+'#tour-demo')
  await page.waitForFunction(()=>window.readout?.distance>1,null,{timeout:120000})
  const began=Date.now()
  console.log(JSON.stringify({began:new Date(began),browser:browser.version(),minutes,width,sha256:createHash('sha256').update(source).digest('hex')}))
  const stat=async()=>page.evaluate(()=>({
   ...window.readout,heap:Math.round(performance.memory.usedJSHeapSize/1048576),
   lost:document.querySelector('#sea').getContext('webgl2').isContextLost(),storage:localStorage.length
  }))
  let prev=await stat(),step=0
  do{
   const until=Math.min(minutes*60000,++step*60000)
   await page.waitForTimeout(Math.max(1,until-(Date.now()-began)))
   const m=await stat(),seconds=(Date.now()-began)/1000
   console.log(JSON.stringify({...m,seconds,fps:Math.round(m.frames/seconds*100)/100,errors:errors.length}))
   assert.deepEqual(errors,[])
   assert.equal(m.losses,0);assert(!m.lost)
   assert.equal(m.storage,0)
   assert(m.frames>prev.frames&&m.distance>prev.distance)
   prev=m
  }while(Date.now()-began<minutes*60000)
  console.log('PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
