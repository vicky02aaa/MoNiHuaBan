import {clamp,mixSeed,smoothTour} from '../math.js'
import {TourStage,makeTourIncident} from './incidents.js'
import {TourSlalom,makeTourSlalom} from './slalom.js'
import {TourLineRide} from './line-ride.js'
import {makeTourBlock,tourFeaturePose,tourNotice} from './obstacles.js'

// Steering response, rolling resistance and landing bite, relative to tarmac.
// These factors never depend on difficulty or the adaptive challenge level.
export const tourSurface={
 asphalt:[1,0,1],stone:[.96,.18,1.04],concrete:[1.04,.06,1],
 metal:[.94,-.15,.92],glass:[.91,-.12,.95],wood:[1.06,.17,1.1],
 ice:[.53,-.24,.67],wet:[.74,.14,.79],snow:[.81,.65,1.12],sand:[.8,1.02,1.23]
}
const tourLoot=['energy','cooldown','magnet','wind','score','spring','duck','guard']
const interactKinds=new Set(['slow','boost','ice','wind','spring','break','ramp'])
export class TourSession{
 constructor(g){
  this.lines=new TourLineRide()
  this.slalom=new TourSlalom()
  this.stage=new TourStage()
  this.next=Math.floor(g.z/160)
  this.origin=g.z
  this.streak=0;this.scrapes=0;this.level=0;this.recoverTo=-1
  this.near=0;this.passSide=1;this.ice=0;this.boost=0;this.bump=0
  this.material='asphalt';this.grip=1;this.drag=0;this.bite=1
  this.boarded=null;this.airDeck=null;this.pitch=0
  this.breaks=0;this.deckCount=0;this.springs=0;this.debris=[]
  this.warned=0;this.collisions=0
  this.stream(g)
 }
 stream(g){
  if(this.next*160>g.z+207)return
  this.next=Math.max(this.next,Math.floor((g.z-25)/160))
  // Timed challenges and pickup buffs use the existing escape systems.
  g.obstacles=g.obstacles.filter(o=>o.z>g.z-42)
  g.pickups=g.pickups.filter(p=>p.z>g.z-36)
  g.boostPads=g.boostPads.filter(p=>p.z>g.z-36)
  while(this.next*160<=g.z+207){
   const n=this.next++,start=n*160,h=mixSeed(g.route.seed,n+1733)
   // Never re-roll an already visible section. Adapt only the next unloaded
   // block, and never raise the speed limit or change the double-strike rule.
   const recovery=start<this.recoverTo
   const flowing=this.streak>=4||this.lines.wins>0&&g.line.count>=3
   this.level=recovery?-1:flowing&&g.v>=16&&g.z-this.origin>240&&n%4!==0?1:0
   const e=n%4===3?makeTourIncident(g.route,n,g.difficultyProfile,this.level):null
   const gates=e?.gates??makeTourBlock(g.route,n,g.difficultyProfile,this.level)
   if(e)this.stage.enqueue(e)
   if(n%4===1)this.slalom.race=makeTourSlalom(g.route,n,gates)
   g.obstacles.push(...gates)
   if(g.pursuit){
    const x=h%2?3.71:-3.71
    g.pickups.push({id:n*2,kind:tourLoot[h%8],z:start+11,x,y:.92,coast:false,collected:false})
    g.pickups.push({id:n*2+1,kind:'prism',z:start+77,x:-x,y:1.97,risk:true,coast:false,collected:false})
    g.boostPads.push({id:n*2,z:start+16,x:-x,w:.96,len:5,coast:false,used:false})
    if(h%2)g.boostPads.push({id:n*2+1,z:start+144,x,w:.96,len:5,coast:false,used:false})
   }
  }
 }
 prepare(g,dt){
  this.stream(g)
  this.lines.prepare(g,dt)
  this.slalom.prepare(g,dt)
  for(const k of ['near','ice','boost','bump'])this[k]=Math.max(0,this[k]-dt)
  if(this.debris.length)this.debris=this.debris.filter(d=>g.time-d.at<1.15)
  const z=g.z,u=z%640,mat=g.route.regionAt(z).material
  this.material=this.ice?'ice':mat
  const a=tourSurface[this.material],b=tourSurface[g.route.regionAt(z+640-u+1).material]
  const mix=smoothTour((u-592)/48)
  this.grip=a[0]+(b[0]-a[0])*mix
  this.drag=a[1]+(b[1]-a[1])*mix
  if(this.slalom.charge>0&&g.keys.has('w')&&!g.keys.has('s')){
   this.drag-=7*this.slalom.charge;this.boost=.32
  }
  this.bite=a[2]+(b[2]-a[2])*mix
  this.stage.prepare(g,dt,this)
  for(const o of g.obstacles){
   if(o.hit||o.resolved||o.z-z>150)continue
   if(o.homeZ-z<42&&o.armed==null){
    o.armed=g.time
    if(o.spec.motion==='avoid')o.yieldSide=g.x<o.baseX?1:-1
   }
   o.prevX=o.x;o.prevZ=o.z;o.prevH=o.h;o.prevBottom=o.bottom
   Object.assign(o,tourFeaturePose(o,g.time+dt,z))
   o.vz=(o.z-o.prevZ)/dt
   o.vx=(o.x-o.prevX)/dt
   if(!o.noticed&&o.z-z<=tourNotice(g.v,-o.vz)){
    o.noticed=true;o.noticeAt=z;o.noticeTime=g.time;this.warned++
   }
  }
 }
 nextObstacle(g,range){
  return g.obstacles.find(o=>!o.resolved&&!o.hit&&o.z+o.depth+.4>=g.z&&o.z-g.z<range&&
   Math.abs(o.x-g.x)<o.w+1.7&&o!==this.boarded)
 }
 // A manually timed tail pop. Estimate the moving front and rear in the
 // rider's metric, then solve y(t)=vy*t-7*t*(t+dt) for a point on the roof.
 // No lateral magnet or mid-flight position correction is applied.
 deckImpulse(g,o){
  if(!o||o.kind!=='deck'||g.air||g.grind||this.boarded||g.v<8||o.hit||o.resolved)return 0
  const speed=g.v*Math.cos(g.turn)
  if(o.z-o.depth-g.z>speed*1.3||o.z-o.depth<=g.z+1)return 0
  let s=g.z,front=null,exit=1.6
  for(let i=1;i<=96;i++){
   const t=i/60
   s+=speed/Math.max(.52,g.route.metric(s,g.x))/60
   const p=tourFeaturePose(o,g.time+t,s)
   if(!front&&p.z-o.depth-.32<s)front={t,h:p.h}
   if(s>=p.z+o.depth){exit=t;break}
  }
  if(!front||front.t<.22||front.t>.87)return 0
  const t=front.t+(exit-front.t)*.46,p=tourFeaturePose(o,g.time+t,s)
  if(Math.abs(p.x-g.x)>o.w-.12)return 0
  const impulse=Math.max((p.h-g.y+.018)/t+7*(t+1/120),
   (front.h-g.y+.075)/front.t+7*(front.t+1/120))
  if(impulse>9.1||impulse/14>=exit-.02||g.y+exit*(impulse-7*exit)>p.h+.035)return 0
  return impulse
 }
 tailPop(g){
  const o=this.nextObstacle(g,45),v=this.deckImpulse(g,o)
  if(!v)return false
  g.launch('jump',v);g.say('借力登顶 · '+o.spec.label,'POP',.48)
  return true
 }
 // Query during the fixed physics step, before completing a landing. Deck
 // contact requires crossing the *top*, including when a platform rises.
 support(g,dt,old,previousX){
  const carried=this.boarded
  this.pitch=0;this.boarded=null
  const platform=this.lines.support(g,dt,old,previousX)
  if(g.grind||platform)return platform
  const stage=this.stage.support(g,dt,this)
  if(stage)return stage
  for(const o of g.obstacles){
   if(o.hit||o.resolved||Math.abs(g.z-o.z)>o.depth||Math.abs(g.x-o.x)>o.w-.04)continue
   if(o.kind==='deck'){
    const oldH=o.prevH??o.h
    const onTop=g.y>=oldH-.035||carried===o
    if(!onTop)continue
    if(!g.air&&carried!==o&&o.h>g.y+.16)continue
    if(!g.air||g.vy<=0&&g.y+(g.vy-14*dt)*dt<=o.h){
     this.boarded=o
     if(!o.ridden){
      o.ridden=true;this.deckCount++
      g.award(this.airDeck&&this.airDeck!==o?'跨车飞跃':o.spec.label+' · 登顶',560,'Perfect',true)
      this.airDeck=null
     }
     if(!g.air){
      g.x+=clamp(o.vx||0,-4,4)*dt
      g.v=Math.max(g.v,o.vz||0)
     }
    }
    return o.h
   }
   if(o.kind==='ramp'||o.kind==='spring'){
    const t=clamp((g.z-o.z+o.depth)/(o.depth*2),0,1)
    const y=o.kind==='ramp'?o.h*t*t:o.h*Math.sin(Math.PI*t)
    const prev=clamp((old-(o.prevZ??o.z)+o.depth)/(o.depth*2),0,1)
    const hy=(o.prevH??o.h)*(o.kind==='ramp'?prev*prev:Math.sin(Math.PI*prev))
    // Wheels can climb the approach or descend onto a ramp. Reaching the
    // vertical flank halfway up must not teleport the whole rider to its top.
    if(g.y<Math.min(y,hy)-.045){
     const side=Math.sign(previousX-(o.prevX??o.x))||1
     const edge=o.x+side*(o.w-.039)
     g.x=clamp(edge,previousX-dt*20,previousX+dt*20)
     if(g.turn*side<0)g.turn=g.vx=0
     continue
    }
    const lip=o.kind==='ramp'?.91:.35
    this.pitch=o.kind==='ramp'?o.h*t/o.depth:o.h*Math.PI*Math.cos(Math.PI*t)/(2*o.depth)
    if((!g.air||g.vy<=0&&g.y<=y+.1)&&g.v>4&&t>=lip&&!o.used){
     o.used=o.near=true;this.springs++
     if(g.air)g.storeMove()
     g.y=Math.max(g.y,y)
     const impulse=o.spec.impulse+clamp((g.v-14)*.09,-1.3,1.25)+g.charge*1.4
     g.launch('jump',impulse)
     g.award(o.spec.label+' · 借力',360,'Clean',true)
    }
    return y
   }
  }
  return 0
 }
 leaveDeck(g){
  this.lines.detach(g)
  const o=this.boarded
  if(!o)return
  g.v=clamp(g.v+clamp(o.vz*.4,-2,3),0,g.speedCeiling())
  g.turn+=clamp(o.vx/Math.max(6,g.v)*.37,-.14,.14)
  this.airDeck=o;this.boarded=null
 }
 debrisAt(g,o){
  this.debris.push({at:g.time,x:o.x,z:o.z,color:o.spec.model==='glass'?0x9beaff:0xffbf71,seed:o.id})
 }
 strike(g,o){
  o.hit=o.resolved=true
  this.debrisAt(g,o)
  if(g.items.buff.guard>0){g.items.buff.guard=0;g.say('缓冲芯片 · 已抵消','PICKUP',.8);return}
  if(g.absorbShield(o.spec.label))return
  g.obstacleHits++;this.collisions++;this.bump=.38
  this.streak=0;this.recoverTo=g.z+380
  g.v*=g.mode==='free'?.75:.62;g.scrape=.4
  g.mistake(o.spec.label,true)
  if(!g.pursuit?.caught)g.say(o.spec.label+' · 减速','BRAKE',.7)
 }
 // Swept intersection in obstacle-relative coordinates including relative
 // station velocity. Sample both entry and exit, even for a thin pane.
 resolve(g,dt,before){
  this.lines.resolve(g)
  this.onLine=this.lines.isLive(g)
  for(const o of g.obstacles){
   if(o.hit||o.resolved||o.z-g.z>16)continue
   const prev=before.z-(o.prevZ??o.z),now=g.z-o.z,half=o.depth+.32
   const a=Math.min(prev,now),b=Math.max(prev,now)
   if(a<=half&&b>=-half){
    const span=now-prev
    const t0=Math.abs(span)<1e-7?0:clamp(((span>0?-half:half)-prev)/span,0,1)
    const t1=Math.abs(span)<1e-7?1:clamp(((span>0?half:-half)-prev)/span,0,1)
    let contact=false
    for(let i=0;i<=3;i++){
     const t=t0+(t1-t0)*i/3
     const lerp=(x,y)=>x+(y-x)*t
     const y=lerp(before.y,g.y),x=lerp(before.x,g.x)-lerp(o.prevX??o.x,o.x)
     const edge=Math.abs(x)-o.w,top=lerp(o.prevH??o.h,o.h)
     const body=1.78-.79*lerp(before.duck,g.duck)
     if(y<1&&edge>=.32&&edge<.85)o.close=true
     if(edge>.32)continue
     o.near=true
     if(o.kind==='duck'){
      const beam=lerp(o.prevBottom??o.bottom,o.bottom)
      if(y<top+.01&&(edge>-.37||y+body>beam-.02))contact=true
     }else if(o.kind==='deck'){
      if(y<top-.037&&!o.ridden&&this.boarded!==o)contact=true
     }else if(y<top+.02)contact=true
    }
    if(contact&&!o.used){
     const k=o.kind
     if(k==='break'){
      o.hit=o.resolved=true;this.breaks++
      this.debrisAt(g,o);g.v*=.975
      g.award('冲破'+o.spec.label,210,'Clean',false,'dodge')
      g.avoided++;this.streak++
     }else if(k==='slow'||k==='wind'||k==='ice'||k==='boost'){
      const spec=o.spec
      if(k==='wind')g.turn=clamp(g.turn+(Math.sign(o.x)||1)*spec.push*dt*.32,-.64,.64)
      if(k==='slow')g.v=Math.max(0,g.v-spec.drag*dt)
      if(k==='ice')this.ice=1.4
      if(k==='boost'&&!g.keys.has('s')){g.v=Math.min(g.speedCeiling(),g.v+spec.force*dt);this.boost=.45}
      if(!o.entered){o.entered=true;g.say(o.name,k==='boost'?'BOOST':'SURFACE',.75)}
     }else if(o.spec.motion==='avoid'){
      // Roll alongside a yielding pedestrian rather than knocking them down.
      const side=o.passSide??=(Math.sign(before.x-(o.prevX??o.x))||-o.yieldSide||1)
      const step=dt*Math.max(12,Math.abs(g.vx))
      g.x=clamp(o.x+side*(o.w+.33),before.x-step,before.x+step)
      if(g.turn*side<0)g.turn=g.vx=0
      if(!o.entered){o.entered=true;g.v*=.88;g.say('礼让行人','BRAKE',.62)}
     }else if(!interactKinds.has(k)){
      this.strike(g,o)
      if(g.pursuit?.caught)return
     }
    }
   }
   if(!o.hit&&now>half){
    o.resolved=true;o.crisisClean=true
    if(o.near||o.close){
     this.streak++
     if(!o.used&&!o.ridden&&!o.entered){
      g.avoided++
      const shave=o.close&&!o.near
      if(shave){this.near=.36;this.passSide=Math.sign(g.x-o.x);this.scrapes++}
      g.award(shave?'贴身掠过':o.kind==='duck'&&g.duck>.4?'低姿穿越':g.air?'凌空越障':'顺势闪避',shave?310:195,'Clean',false,'dodge')
      if(g.pursuit)g.pursuit.evade=Math.max(g.pursuit.evade,.32)
     }
    }
   }
  }
  this.slalom.resolve(g,before)
  this.stage.resolve(g)
  if(!g.air&&!g.grind&&!this.boarded)this.airDeck=null
 }
}
