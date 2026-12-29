// Render only the game's speed-dependent wheel, wind, rail and impact sounds.
// node tools/record-foley.cjs dist/film/cuts.json dist/film/wheels.wav
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const cuts=JSON.parse(fs.readFileSync(process.argv[2]||'dist/film/cuts.json','utf8'))
const output=process.argv[3]||'dist/film/wheels.wav'
const rate=48000
assert.equal(cuts.proof,false,'Expected a full recording')
assert.equal(cuts.physicsHz,120)
assert.equal(cuts.fps,24)
assert.equal(cuts.sha256,require('node:crypto').createHash('sha256')
 .update(fs.readFileSync('dist/疾光.html')).digest('hex'),'The captured game build has changed')
;(async()=>{
 const {Ride}=await import('../src/ride.js')
 const {wheelSoundFrame,buildWheelMixer}=await import('../src/ride-sound.js')
 const {tourDemoStep}=await import('../src/tour/showcase.js')
 const g=new Ride(cuts.seed,'free','standard','summit')
 const updates=[]
 let step=0
 for(const marker of cuts.chapters){
  assert.equal(marker.index*60,updates.length*cuts.fps)
  const end=Math.round(marker.time*120)
  assert(end>=step)
  while(step<end){tourDemoStep(g);g.step(1/120);step++}
  assert(Math.abs(marker.z-g.z)<.001,marker.id)
  for(let i=0;i<marker.seconds*120;i++){
   if(i%2===0)updates.push(wheelSoundFrame(g))
   tourDemoStep(g);g.step(1/120);step++
  }
 }
 assert.equal(updates.length,cuts.frames/cuts.fps*60)
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
 try{
  const page=await browser.newPage()
  await page.addScriptTag({content:buildWheelMixer.toString()})
  const meter=await page.evaluate(async({updates,rate})=>{
   const length=updates.length*rate/60,ctx=new OfflineAudioContext(1,length,rate)
   const mixer=buildWheelMixer(ctx)
   updates.forEach((f,i)=>mixer.update(f,.61,i/60))
   mixer.update({moving:false},0,updates.length/60-.12)
   const data=(await ctx.startRendering()).getChannelData(0)
   let peak=0,power=0
   for(const v of data){peak=Math.max(peak,Math.abs(v));power+=v*v}
   const scale=.73/peak
   const pcm=new Int16Array(data.length)
   for(let i=0;i<data.length;i++)pcm[i]=Math.round(data[i]*32767*scale)
   window.raw=new Uint8Array(pcm.buffer)
   return {length,peak,rms:Math.sqrt(power/length),scale}
  },{updates,rate})
  assert(meter.peak>.01&&meter.rms>.001&&Number.isFinite(meter.scale))
  const n=meter.length*2,header=Buffer.alloc(44)
  header.write('RIFF',0);header.writeUInt32LE(36+n,4);header.write('WAVEfmt ',8)
  header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22)
  header.writeUInt32LE(rate,24);header.writeUInt32LE(rate*2,28)
  header.writeUInt16LE(2,32);header.writeUInt16LE(16,34)
  header.write('data',36);header.writeUInt32LE(n,40)
  fs.writeFileSync(output,header)
  for(let a=0;a<n;a+=480000){
   const b64=await page.evaluate(start=>{
    let s=''
    for(let i=start;i<Math.min(start+480000,window.raw.length);i+=12000){
     s+=String.fromCharCode(...window.raw.subarray(i,i+12000))
    }
    return btoa(s)
   },a)
   fs.appendFileSync(output,Buffer.from(b64,'base64'))
  }
  assert.equal(fs.statSync(output).size,n+44)
  console.log('PASS synchronized skateboard Foley',meter)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
