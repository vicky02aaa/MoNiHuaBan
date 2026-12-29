import {clamp} from './math.js'

// Local, non-musical skateboard Foley. A shared noise buffer feeds five
// continuously filtered contacts. No network, microphone or decoded sample.
const rollingTexture={
 // centre frequency, grit, seam interval in metres
 asphalt:[480,.76,0],stone:[630,.9,.75],concrete:[550,.75,2.6],
 ice:[1530,.34,0],snow:[460,.49,0],sand:[1060,.63,0],
 metal:[1320,.72,2],glass:[960,.51,2.2],wet:[915,.82,0],wood:[370,.91,1.35]
}
export function wheelSoundFrame(g){
 const material=g.grind?'metal':g.tour?.material??'asphalt'
 const [f,grit,seam]=rollingTexture[material]??rollingTexture.asphalt
 const v=clamp(g.v/26,0,1.35),on=!g.air&&!g.grind
 return {
  moving:g.started&&!g.paused&&!g.menuOpen&&!g.pursuit?.caught,
  z:g.z,t:g.time,speed:v,air:g.air,rail:!!g.grind,
  hit:g.obstacleHits,breaking:g.tour?.breaks??0,
  wind:v*v*(.5+(g.duck>.6?-.14:0)+(g.air?.27:0)),
  roll:on?v*grit*(1+.09*Math.sin(g.z*5.38)+.06*Math.cos(g.z*17)):0,
  scrape:g.grind?v*1.22:on?v*Math.max(g.skid,.37*g.brake):0,
  rush:g.skill.active==='dash'||g.roadBoost.left>0||(g.tour?.boost??0)>0,
  frequency:f*(.61+.72*v),seam:on&&seam?Math.floor(g.z/seam):-1
 }
}

export function buildWheelMixer(ctx){
 const master=ctx.createGain()
 master.gain.value=0
 master.connect(ctx.destination)
 const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 const data=noise.getChannelData(0)
 let seed=3091
 for(let i=0;i<data.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  data[i]=seed/2147483648-1
 }
 const sources=[]
 function layer(type,q,rate,offset){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  src.buffer=noise;src.loop=true;src.playbackRate.value=rate
  filter.type=type;filter.Q.value=q;gain.gain.value=0
  src.connect(filter);filter.connect(gain);gain.connect(master)
  src.start(0,offset);sources.push(src)
  return (hz,level,time,lag=.056)=>{
   filter.frequency.setTargetAtTime(hz,time,lag)
   gain.gain.setTargetAtTime(level,time,lag)
  }
 }
 const wind=layer('lowpass',-.5,.71,.5)
 const wheel=layer('bandpass',1.15,1.07,.77)
 const grind=layer('bandpass',2.93,1.31,1.92)
 const axle=layer('bandpass',1.91,1.27,.98)
 const pop=layer('bandpass',.91,.94,.11)
 let prev=null
 function update(f,volume,now=ctx.currentTime){
  const moving=f.moving&&volume>0
  if(!moving){
   if(prev)master.gain.setTargetAtTime(0,now,.012)
   prev=null
   return
  }
  master.gain.setTargetAtTime(volume,now,.021)
  const start=!prev||prev.t>f.t||prev.z>f.z+2||f.z-prev.z>6
  const x=f.speed
  wind(195+447*x+(f.rush?530:0),.41*f.wind+(f.rush?.074:0),now,.091)
  wheel(f.frequency,.37*f.roll,now,.026)
  // The hollow deck carries a lower rattle. Rail chatter follows distance
  // along the coping independently of the wind and outgoing wheel contact.
  const chatter=1+.29*Math.sin(f.z*4.19)+.22*Math.cos(f.z*9.7)
  axle(118+192*x,.59*f.roll+.42*f.scrape*chatter,now,.016)
  grind((f.rail?1090:1810)+530*x+.049*f.frequency*chatter,.19*f.scrape*chatter,now,.016)
  const crack=(hz,amplitude,duration)=>{
   pop(hz,amplitude,now,.002)
   pop(hz*.61,0,now+.014,duration)
  }
  if(!start){
   if(f.hit>prev.hit||f.breaking>prev.breaking)crack(f.hit>prev.hit?250:2080,.84,.071)
   else if(!f.air&&prev.air||f.rail&&!prev.rail)crack(f.rail?1230:510,.39+.164*x,.028)
   else if(f.air&&!prev.air)crack(1140,.34,.017)
   else if(f.seam>=0&&prev.seam>=0&&f.seam!==prev.seam&&f.t-prev.t<.11)crack(f.frequency*.72,.14*x,.014)
  }
  prev=f
 }
 return {update,stop(){for(const src of sources)src.stop();master.disconnect()}}
}

// Browsers may require a click even when a player has enabled sound before.
// Never create a context until a gesture, and release it when sound is disabled.
export function createRideSound(display,Context){
 let ctx,mixer
 function stop(){
  if(!ctx)return
  mixer?.stop()
  ctx.close().catch(()=>{})
  ctx=mixer=null
 }
 function unlock(){
  if(display.values.sound==='off'){stop();return}
  if(!Context)return
  try{
   if(!ctx){
    ctx=new Context({latencyHint:'interactive'})
    mixer=buildWheelMixer(ctx)
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }catch{stop()}
 }
 return {
  unlock,stop,
  mute(){mixer?.update({moving:false},0)},
  update(g){if(mixer)mixer.update(wheelSoundFrame(g),display.values.sound==='soft'?.29:.61)}
 }
}
