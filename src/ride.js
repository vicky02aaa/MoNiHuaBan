export const finish=638, edge=14
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const center=z=>8*Math.sin(z*.021)+4*Math.sin(z*.039)-1.5*Math.sin(z*.061)
export const road=z=>-z*.115+1.35*Math.cos(z*.043)
export const floor=z=>road(z)+(z<edge?2.8:0)
export const spots=[
 [13,0,'飞跃露台',' ','drop',1400],
 [65,1.2,'海风压弯','k','slide',2000],
 [111,-1,'水手抓板',' k','grab',3100],
 [159,2.45,'白浪扶栏','k','rail',5400,23],
 [221,0,'坡顶翻板',' j','flip',4600],
 [269,-3.65,'沿墙飞驰','k','wall',25e2,24],
 [338,.4,'越过电车道','jk','spin',13800,0,13],
 [402,-2.35,'商店街长台','k','ledge',5300,26],
 [470,0,'霞光转体','jk','spin',7500,0,11],
 [526,2.55,'港口滑杆','k','rail',6100,28],
 [599,.2,'潮汐大翻板',' j','flip',6800]
].map(([z,x,name,key,type,base,len=0,min=0])=>({z,x,name,key,type,base,len,min}))
export const cars=[[87,-3.25],[136,3.45],[200,-3.05],[248,3.2],[315,3.3],[378,-3.1],[449,3.4],[502,-3.25],[572,3.5],[614,-3.25]].map(([z,x])=>({z,x}))
export const ramps=spots.filter(q=>q.type==='spin')
const onRamp=(s,x)=>Math.abs(s.x-x)<1.65
export function ramp(z,x){
 const s=ramps.find(s=>onRamp(s,x)&&z>=s.z-4&&z<s.z)
 return s?(z-s.z+4)*.18:0
}
const free={flip:'翻板',heel:'跟翻',grab:'抓板',spin:'转体 180°',slide:'横滑',jump:'豚跳'}
export class Ride{
 constructor(){
  Object.assign(this,{keys:new Set,z:0,x:0,v:0,vx:0,y:0,vy:0,time:0,started:false,paused:false,done:false,
   bank:0,combo:0,count:0,hit:0,falls:0,fail:0,idx:0,charge:0,protected:0,msg:'',ttl:0,flash:0,
   action:null,air:false,grind:null,slide:0,land:0,bestChain:0})
 }
 get total(){return this.bank+this.combo}
 prompt(){
  if(!this.started||this.done||this.fail)return null
  let q=this.grind?{...this.grind,z:this.grind.z+this.grind.len,name:'离杆起跳',key:' ',exit:true}:spots[this.idx]
  if(!q||this.v<q.min||Math.abs(q.x-this.x)>2.35||this.air)return null
  if(q.type==='spin'&&!onRamp(q,this.x))return null
  let delta=(q.z-this.z)/Math.max(5,this.v)
  return delta<1.46&&delta>=-.17?{...q,delta}:null
 }
 say(msg,grade='',ttl=1.18){Object.assign(this,{msg,grade,ttl})}
 award(name,n,grade,big=false){
  this.combo+=Math.round(n*(grade==='Perfect'?1.25:grade==='Sketchy'?.6:1))
  this.count++
  if(big)this.hit++
  this.bestChain=Math.max(this.bestChain,this.count)
  let safe=this.count>=4
  if(safe)this.lock()
  this.say(name+(safe?' · 已锁分':''),grade)
  this.flash=.24
 }
 lock(){this.bank+=this.combo;this.combo=this.count=0}
 pause(){this.keys.clear();this.charge=0;this.paused=true}
 press(k){
  if(k==='backspace'){Object.assign(this,new Ride());return}
  if(k==='escape'){if(this.paused)this.paused=false;else if(this.started&&!this.done)this.pause();return}
  if(this.done||this.fail||this.paused||this.keys.has(k))return
  this.keys.add(k)
  if(k==='w')this.started=true
  if(!this.started)return
  let q=this.prompt()
  if(q&&q.delta<=.315&&[...q.key].includes(k)&&[...q.key].every(c=>this.keys.has(c))){
   const grade=Math.abs(q.delta)<.087?'Perfect':Math.abs(q.delta)<.2?'Clean':'Sketchy'
   this.charge=0
   if(q.exit){
    const g=this.grind;this.grind=null;this.launch('jump',4.6,{...g,grade:g.grade==='Sketchy'?g.grade:grade})
   }else{
    this.idx++
    if(q.len){this.grind={...q,grade};this.slide=0;this.say(q.name,'ON LINE',.6)}
    else if(q.type==='slide'){this.slide=.88;this.award(q.name,q.base,grade,true)}
    else this.launch(q.type,q.type==='spin'?8:5.8,{...q,grade})
   }
   return
  }
  if(this.grind)return
  if(k===' '&&!this.air)this.charge=.001
  if((k==='j'||k==='k')&&this.air&&!this.action?.q){
   let both=this.keys.has('j')&&this.keys.has('k')
   if(this.action&&this.action.type!=='jump'&&!both)return
   this.action={type:both?'spin':k==='j'?(this.keys.has('w')?'heel':'flip'):'grab',t:0,duration:both?.48:.39}
  }
  if(!this.air&&k==='k'&&!this.keys.has('j')&&this.v>4&&!this.slide&&!(q?.key.includes('k')&&q.delta<.36)){
   this.slide=.68;this.award(free.slide,110,'Clean')
  }
 }
 release(k){
  this.keys.delete(k)
  if(k===' '&&this.charge&&!this.air&&!this.grind){
   this.launch('jump',4.2+Math.min(1,this.charge/.48)*2.35)
   this.charge=0
  }
 }
 launch(type,vy,q){
  this.air=true;this.vy=vy;this.slide=0;this.charge=0
  this.action={type,t:0,q,duration:q?(type==='spin'?.94:.64):.42}
 }
 crash(msg){
  this.falls++;this.fail=.92;const driving=this.keys.has("w");this.keys.clear();if(driving)this.keys.add("w");this.combo=this.count=this.charge=this.slide=0
  this.grind=this.action=null;this.vx=this.vy=this.y=0;this.air=false;this.say(msg,'摔倒',1.28)
 }
 step(dt){
  if(this.paused||this.done||!this.started)return
  this.time+=dt;this.ttl-=dt;this.flash=Math.max(0,this.flash-dt);this.land=Math.max(0,this.land-dt)
  if(this.fail){
   this.fail=Math.max(0,this.fail-dt)
   if(!this.fail){
    this.z=Math.max(0,this.z-14);this.x=0;this.v=8;this.protected=1.05
   }return
  }
  const input=k=>+this.keys.has(k),dir=input('d')-input('a')
  this.protected=Math.max(0,this.protected-dt)
  this.slide=Math.max(0,this.slide-dt)
  if(this.charge)this.charge+=dt
  const old=this.z
  const gravity=1.65+.65*Math.sin(this.z*.043)
  this.v=clamp(this.v+(this.air?0:gravity+input('w')*6.7-input('s')*12-this.v*this.v*.022-(this.slide?3:0))*dt,0,22)
  this.z+=this.v*dt
  let q=spots[this.idx]
  if(q&&this.z>q.z+Math.max(1,this.v*.17)&&!this.grind){this.idx++;this.say('错过 · '+q.name,'',.83)}
  const target=this.grind?.x??(q?q.x*clamp(1-(q.z-this.z-10)/34,0,1):0)
  this.vx+=((dir*7.8-this.vx)*(this.air?4:8))*dt
  this.x+=this.vx*dt
  if(this.grind||(!dir&&!this.air))this.x+=(target-this.x)*dt*(this.grind?11:2.8)
  if(!this.grind&&!this.air){
   for(const s of spots)if(s.len&&this.z>=s.z&&this.z<s.z+s.len){
    const margin=s.type==='ledge'?.79:.5
    if(Math.abs(this.x-s.x)<margin)this.x=s.x-Math.sign(s.x)*margin
   }
  }
  if(this.grind){
   const g=this.grind,f=clamp((this.z-g.z+2)/6,0,1)
   this.y=f*(g.type==='wall'?1.38:.78)
   if(this.z>g.z+g.len+this.v*.17){
    this.grind=null;this.award(g.name,g.base*.65,'Sketchy',true);this.launch('jump',1)
   }
  }else if(!this.air){
   let h=ramp(this.z,this.x)
   if(this.y>h+.15||old<edge&&this.z>=edge)this.launch('jump',this.y>h+.15?3:0)
   else this.y=h
  }
  if(this.air){
   const a=this.action;a.t+=dt
   if(old<edge&&this.z>=edge)this.y+=2.8
   this.vy-=14*dt;this.y+=this.vy*dt
   if(this.y<=0&&this.vy<=0){
    this.y=this.vy=0;this.air=false;this.land=.23
    if(a.type!=='jump'&&a.type!=='grab'&&a.t<a.duration*.8){this.crash('转体未完成 · 提早出招');return}
    if(a.q)this.award(a.q.name,a.q.base,a.q.grade,true)
    else if(this.v>=3)this.award(free[a.type],a.type==='jump'?75:230,a.t<a.duration?'Sketchy':'Clean')
    this.action=null
   }
  }
  if(!this.protected&&!this.grind){
   if(Math.abs(this.x)>4.65){this.crash('冲出路肩');return}
   for(const c of cars){
    const dx=Math.abs(c.x-this.x)
    if(Math.abs(c.z-this.z)<2.12&&dx<1.21&&this.y<1.42){this.crash('撞到停靠车辆');return}
    if(old<c.z&&this.z>=c.z&&dx>=1.21&&dx<1.72&&this.y<1)this.award('贴身掠过',160,'Clean')
   }
  }
  if(this.z>=finish){this.z=finish;this.lock();this.done=true;this.keys.clear()}
 }
}
