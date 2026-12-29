// CHROMIUM=/path/to/chrome node tests/browser/benchmark100.cjs [file] [hash] [seconds] [width]
// Unmodified game HTML. Set SOFTWARE_GL=0 on a hardware-accelerated desktop.
// Use QUALITY=high for a full resolution v10 run. Leave unset for defaults.
// Do not use this alongside a second renderer for comparisons.
const {chromium}=require('playwright')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const [file='dist/疾光.html',hash='#tour',seconds='80',width='960']=process.argv.slice(2)
const source=fs.readFileSync(file),uri='http://127.0.0.1:8765/benchmark'
const software=process.env.SOFTWARE_GL!=='0',quality=process.env.QUALITY
assert(!quality||['auto','high','medium','low'].includes(quality))
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
  args:['--disable-background-timer-throttling',...(software?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[])]})
 try{
  const viewport={width:Number(width),height:Math.round(width*9/16)}
  const page=await browser.newPage({viewport,locale:'zh-CN'})
  page.setDefaultTimeout(120000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error'||/CONTEXT_LOST/.test(e.text()))errors.push(e.text().slice(0,240))})
  await page.route('**/*',r=>r.request().url()===uri?r.fulfill({body:source,contentType:'text/html'}):r.abort())
  await page.addInitScript(quality=>{
   if(quality)localStorage.setItem('shiomi.display.v1',JSON.stringify({quality}))
   // Make the initial route reproducible while keeping real input, timers and rendering.
   let seed=3101,calls=0,primitives=0
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   const proto=WebGL2RenderingContext.prototype
   for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const draw=proto[name]
    proto[name]=function(...args){
     const count=args[name.includes('Elements')?1:2]*(name.endsWith('Instanced')?args.at(-1):1)
     if(args[0]===4)primitives+=count/3
     calls++
     return draw.apply(this,args)
    }
   }
   const ctx=CanvasRenderingContext2D.prototype,draw=ctx.fillText
   window.metres=0
   ctx.fillText=function(text,x,y,...rest){
    if(y===110&&this.canvas.id==='hud'&&/^[\d.]+ k?m$/.test(text))
     window.metres=Math.round(parseFloat(text)*(text.endsWith(' km')?1000:1))
    return draw.call(this,text,x,y,...rest)
   }
   window.samples=[]
   window.observe=()=>{
    samples.push([performance.now(),calls,primitives])
    calls=primitives=0
    requestAnimationFrame(observe)
   }
  },quality)
  const start=Date.now()
  await page.goto(uri+hash)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden)
  const startupMs=Date.now()-start
  const renderer=await page.evaluate(()=>{
   const gl=document.querySelector('#sea').getContext('webgl2')
   return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
  })
  await page.keyboard.down('w')
  await page.keyboard.down('Shift')
  await page.evaluate(()=>{requestAnimationFrame(observe)})
  await page.waitForTimeout(Number(seconds)*1000)
  const {data,internal,metres}=await page.evaluate(()=>{
   const canvas=document.querySelector('#sea')
   return {data:window.samples,metres:window.metres,internal:[canvas.width,canvas.height]}
  })
  assert.deepEqual(errors,[])
  assert(data.length>2)
  assert(metres>0,'The rider must move during the measurement')
  if(quality==='high')assert.deepEqual(internal,[viewport.width,viewport.height])
  const timings=data.slice(1).map(([t],i)=>t-data[i][0]).sort((a,b)=>a-b)
  const mean=k=>Math.round(data.slice(1).reduce((s,f)=>s+f[k],0)/timings.length)
  const quantile=p=>timings[Math.floor(timings.length*p)]
  const frames=timings.length,span=(data.at(-1)[0]-data[0][0])/1000
  console.log(JSON.stringify({file,sha256:createHash('sha256').update(source).digest('hex'),hash,browser:browser.version(),renderer,
   viewport,internal,metres,quality:quality||'default',startupMs,frames,seconds:span,fps:frames/span,medianMs:quantile(.5),p95Ms:quantile(.95),
   calls:mean(1),triangles:mean(2),errors:errors.length},null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
