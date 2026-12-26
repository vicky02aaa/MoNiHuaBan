export const blockSize=80, edge=14
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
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
// One seed defines both the visual meshes and the collision course.
export function mixSeed(seed,n){
 let k=(seed^Math.imul(n,0x9e3779b1))>>>0
 k=Math.imul(k^(k>>>16),0x7feb352d)
 k=Math.imul(k^(k>>>15),0x846ca68b)
 return (k^(k>>>16))>>>0
}
const styles=['海滨公路','住宅坡道','潮风商店街','电车沿线']
const pool=[1,2,3,4,5,6,7]
export function makeRoute(seed){
 function profile(z,vertical){
  const n=Math.floor(z/160),u=z/160-n,h=mixSeed(seed,n)
  const original=vertical?1.35*Math.cos(z*.043):8*Math.sin(z*.021)+4*Math.sin(z*.039)-1.5*Math.sin(z*.061)
  if(n<4)return original
  const amp=vertical?1.2+(h%18)*.12:((h>>>9)%5===0?0:6+((h>>>16)%8))
  const sign=h&(vertical?128:256)?-1:1
  const wave=Math.sin(Math.PI*u)**2
  const value=amp*sign*wave*(!vertical&&h%3===0?Math.sin(2*Math.PI*u):1)
  if(n>4)return value
  const fade=u*u*(3-2*u)
  return original*(1-fade)+value*fade
 }
 const center=z=>profile(z,false)
 const road=z=>-z*.115+profile(z,true)
 const floor=z=>road(z)+(z<edge?2.8:0)
 const district=n=>{
  const zone=Math.floor(n/2)
  if(zone<4)return [0,1,2,3][Math.max(0,zone)]
  const part=(zone-4)%4,cycle=Math.floor((zone-4)/4)
  const order=mixSeed(seed,cycle+202)
  return part===0?0:1+((part-1+order%3)*(order&8?1:2))%3
 }
 function section(n){
  const start=n*blockSize,end=start+blockSize,area=district(n),label=styles[area]
  const h=mixSeed(seed,n+13)
  if(n<8)return {spots:spots.filter(s=>s.z>=start&&s.z<end),cars:cars.filter(c=>c.z>=start&&c.z<end),area,label}
  const order=mixSeed(seed,Math.floor(n/7)+53)
  const tmpl=spots[pool[(n%7*(1+order%6)+(order>>>12))%7]]
  const z=start+18+h%17
  let x=tmpl.x
  if(tmpl.type!=='wall'&&h&256)x=-x
  if(tmpl.type==='flip'||tmpl.type==='grab')x=((h>>>13)%25-12)/10
  const trick={...tmpl,x,z,len:tmpl.len?18+((h>>>18)%10):0}
  const car={z:start+59+((h>>>24)%9),x:(x>0?-1:1)*(3.08+((h>>>11)%5)*.12)}
  return {spots:[trick],cars:[car],area,label}
 }
 function landmark(z){
  const n=Math.floor(z/blockSize),area=district(n)
  if(n<1)return ''
  if(area===0)return 'bridge'
  if(area===1)return n%2?'tunnel':'mountain'
  if(area===3)return 'crossing'
  return ''
 }
 const names={bridge:'晴海大桥',mountain:'山樱坡道',tunnel:'白石隧道',crossing:'电车道口'}
 const fork=z=>{
  if(z<640||district(Math.floor(z/blockSize))!==0)return 0
  const d=z%160
  return 14*Math.sin(Math.PI*clamp((Math.min(d,160-d)-6)/112,0,.5))**2
 }
 return {seed,center,road,floor,fork,section,landmark,label:z=>names[landmark(z)]||styles[district(Math.floor(z/blockSize))]}
}
const onRamp=(s,x)=>Math.abs(s.x-x)<1.65
function ramp(z,x,nearby){
 const s=nearby.find(s=>s.type==='spin'&&onRamp(s,x)&&z>=s.z-4&&z<s.z)
 return s?(z-s.z+4)*.18:0
}
const free={flip:'翻板',heel:'跟翻',grab:'抓板',spin:'转体 180°',slide:'横滑',jump:'豚跳'}
export class Ride{
 constructor(seed=(Math.random()*4294967296)>>>0){
  this.route=makeRoute(seed)
  this.distance=0;this.coast=false;this.manualLine=false;this.chain=0;this.pending=[];this.mult=1;this.lastMove="";this.skid=0;this.side=1;this.lastSlide=-10
  this.stroke=0;this.strokes=0;this.impulse=0;this.manual=0;this.lean=0;this.brake=0;this.kick=0;this.scrape=0;this.pop=0;this.turn=0
  this.spots=spots.slice()
  this.cars=cars.slice()
  this.nextBlock=8
  Object.assign(this,{keys:new Set,z:0,x:0,v:0,vx:0,y:0,vy:0,time:0,started:false,paused:false,
   bank:0,combo:0,count:0,hit:0,falls:0,fail:0,idx:0,charge:0,protected:0,msg:'',ttl:0,flash:0,
   action:null,air:false,grind:null,slide:0,land:0,bestChain:0})
 }
 stream(){
  while(this.nextBlock*blockSize<=this.z+160){
   const block=this.route.section(this.nextBlock++)
   this.spots.push(...block.spots)
   this.cars.push(...block.cars)
  }
  while(this.idx>0&&this.spots[0].z<this.z-160){this.spots.shift();this.idx--}
  while(this.cars.length&&this.cars[0].z<this.z-160)this.cars.shift()
 }
 get total(){return this.bank+this.combo}
 prompt(){
  if(!this.started||this.fail||this.coast)return null
  let q=this.grind?{...this.grind,z:this.grind.z+this.grind.len,name:this.grind.type==='wall'?'离墙起跳':'离杆起跳',key:' ',exit:true}:this.spots[this.idx]
  if(!q||this.v<q.min||Math.abs(q.x-this.x)>2.35||this.air)return null
  if(q.type==='spin'&&!onRamp(q,this.x))return null
  let delta=(q.z-this.z)/Math.max(5,this.v)
  return delta<1.46&&delta>=-.17?{...q,delta}:null
 }
 say(msg,grade='',ttl=1.18){Object.assign(this,{msg,grade,ttl})}
 award(name,n,grade,big=false){
  this.mult=this.count&&name!==this.lastMove?Math.min(2.2,this.mult+.2):1
  this.lastMove=name
  this.combo+=Math.round(n*this.mult*(grade==='Perfect'?1.25:grade==='Sketchy'?.6:1))
  this.count++;this.chain++
  if(big)this.hit++
  this.bestChain=Math.max(this.bestChain,this.chain)
  let safe=this.count>=4
  if(safe)this.lock()
  this.say(name+(safe?' · 已锁分':''),grade)
  this.flash=.24
 }
 lock(){this.bank+=this.combo;this.combo=this.count=0}
 canStroke(){return !this.air&&!this.grind&&!this.slide&&!this.charge&&!this.keys.has('s')}
 beginStroke(){
  if(!this.stroke&&this.canStroke()){
   this.stroke=.00001;this.strokes++;this.kick=0
  }
 }
 pause(){this.stroke=this.impulse=0;this.keys.clear();this.charge=0;this.paused=true}
 press(k){
  if(k==='backspace'){Object.assign(this,new Ride());return}
  if(k==='escape'){if(this.paused)this.paused=false;else if(this.started)this.pause();return}
  if(this.fail||this.paused||this.keys.has(k))return
  this.keys.add(k)
  if(k==='a'||k==='d')this.manualLine=true
  if(k==='w'||k==='shift')this.started=true
  if(k==='shift'){this.beginStroke();return}
  if(!this.started)return
  if(this.slide&&k===' '&&!this.air)this.slide=0
  if(this.grind&&k===' '){
   const g=this.grind
   this.grind=null
   const meters=clamp((this.z-g.z)/g.len,0,1)
   this.launch('jump',5.65,{...g,base:g.base*(.36+.64*meters),grade:meters>.92?'Perfect':'Clean'})
   return
  }
  if(k==='k'&&!this.coast&&!this.keys.has('j')&&this.v>4&&!this.grind){
   const rail=this.spots.find(q=>q.len&&this.z>=q.z&&this.z<q.z+q.len-1&&Math.abs(q.x-this.x)<.88)
   if(rail&&(!this.air||(this.vy<=0&&this.y<1.55))){
    if(this.air&&this.action.type!=='grab'&&this.action.type!=='jump'&&this.action.t<this.action.duration*.8)return
    this.storeMove()
    if(this.spots[this.idx]===rail)this.idx++
    this.grind={...rail,grade:'Clean',entry:this.z}
    this.air=false;this.slide=this.charge=this.vy=0;this.action=null
    this.say(rail.name,'ON LINE',.6);return
   }
  }
  let q=this.prompt()
  if(q&&q.delta<=.315&&(!q.len||Math.abs(q.x-this.x)<1.08)&&[...q.key].includes(k)&&[...q.key].every(c=>this.keys.has(c))){
   const grade=Math.abs(q.delta)<.087?'Perfect':Math.abs(q.delta)<.2?'Clean':'Sketchy'
   this.charge=0
   this.idx++
   if(q.len){this.grind={...q,grade};this.slide=0;this.say(q.name,'ON LINE',.6)}
   else if(q.type==='slide'){this.slide=.88;this.award(q.name,q.base,grade,true)}
   else this.launch(q.type,q.type==='spin'?8:5.8,{...q,grade})
   return
  }
  if(this.grind)return
  if(k===' '&&!this.air)this.charge=.001
  if((k==='j'||k==='k')&&this.air){
   let both=this.keys.has('j')&&this.keys.has('k')
   const a=this.action
   if(a.type!=='jump'&&a.t<a.duration&&!(both&&a.t<.105))return
   if(a.type!=='jump'&&a.t>=a.duration){this.storeMove();a.q=null}
   const direction=Number(this.keys.has('d'))-Number(this.keys.has('a'))
   const type=both?'spin':k==='j'?(this.keys.has('w')?'heel':'flip'):'grab'
   this.action={type,t:0,q:a.q,turns:direction||.5,direction,duration:both?(direction?.57:.44):type==='grab'?.34:.39}

  }
  if(!this.air&&k==='k'&&!this.keys.has('j')&&this.v>4&&!this.slide){
   this.slide=.68;if(this.time-this.lastSlide>1.1)this.award(free.slide,110,'Clean');this.lastSlide=this.time
  }
 }
 storeMove(){
  const a=this.action
  if(a&&a.type!=='jump'&&(a.t>=a.duration*.8||a.type==='grab')){
   const name=a.type==='spin'&&Math.abs(a.turns)===1?'转体 360°':a.type==='grab'&&a.direction?'侧抓板':free[a.type]
   this.pending.push([name,a.type==='spin'?380:230])
  }
 }
 settle(){for(const [name,n] of this.pending)this.award(name,n,'Clean');this.pending=[]}
 release(k){
  if(k==='k'&&this.slide>.68)this.slide=.68
  this.keys.delete(k)
  if(k===' '&&this.charge&&!this.air&&!this.grind){
   this.launch('jump',4.2+Math.min(1,this.charge/.48)*2.35)
   this.charge=0
  }
 }
 launch(type,vy,q){
  this.stroke=this.impulse=0;this.pop=.14;this.air=true;this.vy=vy;this.slide=0;this.charge=0
  this.skid=0;this.action={type,t:0,q,duration:q?(type==='spin'?.94:.64):.42}
 }
 crash(msg){
  this.stroke=this.impulse=0;this.chain=0;this.pending=[];this.coast=false;this.falls++;this.turn=this.lean=this.manual=0;this.fail=.92;const driving=this.keys.has("w");this.keys.clear();if(driving)this.keys.add("w");this.combo=this.count=this.charge=this.slide=0
  this.grind=this.action=null;this.vx=this.vy=this.y=0;this.air=false;this.say(msg,'摔倒',1.28)
 }
 step(dt){
  if(this.paused||!this.started)return
  this.time+=dt;this.ttl-=dt;this.flash=Math.max(0,this.flash-dt);this.land=Math.max(0,this.land-dt)
  if(this.fail){
   this.fail=Math.max(0,this.fail-dt)
   if(!this.fail){
    this.z=Math.max(0,this.distance-14);this.x=0;this.v=8;this.protected=1.05
   }return
  }
  const input=k=>+this.keys.has(k),dir=input('d')-input('a')
  this.protected=Math.max(0,this.protected-dt)
  this.slide=Math.max(0,this.slide-dt)
  if(this.slide&&input('k')&&this.v>3)this.slide=Math.max(.24,this.slide)
  if(this.slide&&this.skid<.08)this.side=dir||Math.sign(this.turn)||1
  this.skid+=(Number(!!this.slide)-this.skid)*(1-Math.exp(-dt*(this.slide?14:8)))
  if(this.charge)this.charge+=dt
  const old=this.z
  const smooth=(a,b,rate)=>a+(b-a)*(1-Math.exp(-rate*dt))
  const grade=(this.route.road(old-1)-this.route.road(old+1))*.5
  this.scrape=Math.max(0,this.scrape-dt);this.pop=Math.max(0,this.pop-dt)
  this.manual=dir?1.08:Math.max(0,this.manual-dt)
  this.brake=smooth(this.brake,input('s'),13)
  if(!this.canStroke())this.stroke=0
  else if(input('shift'))this.beginStroke()
  if(this.stroke){
   this.stroke+=dt*(1.52+this.v*.012)
   if(this.stroke>=1)this.stroke=0
  }
  const contact=clamp((this.stroke-.24)/.38,0,1)
  this.impulse=Math.sin(contact*Math.PI)**2
  const boost=this.impulse*34*clamp(1-(this.v/26)**2,.1,1)
  const push=input('w')&&!input('s')&&!this.air&&!this.grind&&!this.slide
  this.kick=push?(this.kick+dt*(1.54+this.v*.022))%1:0
  const thrust=push?(4.4+5.7*Math.max(0,Math.cos((this.kick-.21)*6.283)))*clamp(1.39-this.v*.038,.28,1):0
  const drag=.24+.0122*this.v*this.v+Math.abs(this.turn)*.9
  const force=9.81*grade+thrust+boost-drag-this.brake*14-(this.slide?5.8:0)
  this.v=clamp(this.v+(this.air?0:force)*dt,0,24)
  if(input("s")&&!this.air&&this.v<.04)this.v=0
  this.z+=this.v*Math.cos(this.turn)*dt
  this.distance=Math.max(this.distance,this.z)
  this.stream()
  if(!this.route.fork(old)&&this.route.fork(this.z)&&this.x>1.6&&this.manualLine&&!this.grind){
   this.coast=true;this.say('湖上支线','LAKE',1.2)
  }
  if(this.coast&&!this.route.fork(this.z))this.coast=false
  let q=this.spots[this.idx]
  if(q&&this.z>q.z+Math.max(1,this.v*.17)&&!this.grind){this.idx++;}
  const target=this.grind?.x??(q?q.x*clamp(1-(q.z-this.z-12)/35,0,1):0)
  const assist=this.manualLine||this.manual||this.air?0:clamp((target-this.x)*2.25,-4.9,4.9)
  const angle=dir*(.58-.009*this.v)*(this.slide?1.18:1)
  const desired=this.grind?0:dir?angle:Math.asin(clamp(assist/Math.max(9,this.v),-.54,.54))
  this.turn=smooth(this.turn,desired,this.air?2.6:dir?12.8:8.7)
  this.vx=this.v*Math.sin(this.turn)
  this.x+=this.vx*dt
  if(this.grind)this.x=smooth(this.x,target,15)
  // Keep the board on the street side even during an early dismount.
  if(!this.coast&&this.spots.some(s=>s.type==='wall'&&this.z>=s.z-1&&this.z<=s.z+s.len+1)){
   this.x=Math.max(-3.8,this.x)
  }
  this.lean=smooth(this.lean,clamp(this.turn*2.4,-1,1),11)
  if(!this.coast&&!this.grind&&!this.air){
   for(const s of this.spots)if(s.len&&this.z>=s.z&&this.z<s.z+s.len){
    const margin=s.type==='ledge'?.79:.5
    if(Math.abs(this.x-s.x)<margin)this.x=s.x-Math.sign(s.x)*margin
   }
  }
  if(this.grind){
   const g=this.grind,f=clamp((this.z-g.z+2)/6,0,1)
   if(g.entry!=null)this.y=smooth(this.y,g.type==='wall'?1.38:.78,22)
   else this.y=f*(g.type==='wall'?1.38:.78)
   if(this.z>g.z+g.len+this.v*.17){
    this.grind=null;this.settle();this.award(g.name,g.base*.65,'Sketchy',true);this.launch('jump',1)
   }
  }else if(!this.air){
   let h=this.coast?0:ramp(this.z,this.x,this.spots)
   if(this.y>h+.15||old<edge&&this.z>=edge)this.launch('jump',this.y>h+.15?3:0)
   else this.y=h
  }
  if(this.air){
   const a=this.action;a.t+=dt
   if(old<edge&&this.z>=edge)this.y+=2.8
   this.vy-=14*dt;this.y+=this.vy*dt
   if(this.y<=0&&this.vy<=0){
    this.land=clamp(.12-this.vy*.019,.17,.32)
    this.y=this.vy=0;this.air=false
    if(a.type!=='jump'&&a.type!=='grab'&&a.t<a.duration*.8){this.crash('转体未完成 · 提早出招');return}
    this.settle()
    if(a.q){
     this.award(a.q.name,a.q.base,a.q.grade,true)
     if(a.q.len&&a.type!=='jump')this.award(free[a.type],230,'Clean')
    }
    else if(this.v>=3)this.award(a.type==='spin'&&Math.abs(a.turns)===1?'转体 360°':a.type==='grab'&&a.direction?'侧抓板':free[a.type],a.type==='jump'?75:a.type==='spin'?380:230,a.t<a.duration?'Sketchy':'Clean')
    this.action=null
   }
  }
  if(!this.protected&&!this.grind){
   if(Math.abs(this.x)>4.65){
    if(Math.abs(this.vx)>3.7){this.crash('冲出路肩');return}
    this.x=Math.sign(this.x)*4.49;this.turn=-Math.sign(this.x)*.095
    this.v*=.82;this.scrape=.32;this.say('擦到路肩','',.6)
   }
   if(!this.coast)for(const c of this.cars){
    const dx=Math.abs(c.x-this.x)
    if(Math.abs(c.z-this.z)<2.12&&dx<1.21&&this.y<1.42){if(dx>1.01&&Math.abs(this.vx)<3){
      const side=Math.sign(this.x-c.x)
      this.x=c.x+side*1.27;this.turn=side*.12;this.v*=.7;this.scrape=.38
     }else{this.crash('撞到停靠车辆');return}}
    if(old<c.z&&this.z>=c.z&&dx>=1.21&&dx<1.72&&this.y<1)this.award('贴身掠过',160,'Clean')
   }
  }
 }
}
