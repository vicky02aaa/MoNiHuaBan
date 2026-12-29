import {clamp} from '../math.js'
import {tourLineX,tourLineHeight,tourIsRail} from './lines.js'

// Contact and scoring state is local to this run. No spent set is kept for
// past kilometres. A re-entry can earn a trick but cannot restart a lost chain.
export class TourLineRide{
 constructor(){
  this.current=null;this.touched=-1;this.finished=-1;this.wins=0
  this.progress=0;this.best=0;this.links=0;this.pops=0
  this.kick=1;this.ride=null;this.lastPart=null;this.lastPop=null
  this.flash=0;this.off=null;this.bank=0
 }
 prepare(g,dt){
  this.flash=Math.max(0,this.flash-dt)
  const next=g.route.linesAt(g.z).find(l=>l.start-59<=g.z&&l.end+13>=g.z)
  if(this.current!==next){
   this.current=next;this.progress=0;this.touched=-1
   this.lastPart=this.lastPop=this.off=this.ride=null
  }
 }
 isLive(g){return !!(this.current&&this.progress>0&&g.z<this.current.end+2&&Math.abs(g.x-this.current.x)<1.38)}
 touch(g,p){
  if(this.touched>=p.index||!this.current)return
  this.touched=p.index
  this.links++
  if(this.progress===p.index){
   this.progress++
   this.best=Math.max(this.best,this.progress)
   if(this.progress===p.total)this.flash=1.7
  }else this.progress=-1
  this.lastPart=p
 }
 resolve(g){
  const l=this.current
  if(!l)return
  const r=this.ride||g.grind
  if(!r||r.line!==l.id||this.progress!==l.parts.length||this.finished===l.id||g.z-r.z<4)return
  this.wins++;this.finished=l.id;this.flash=1.65
  g.award('全线贯通 · '+l.name,750+this.progress*170,'Perfect',true)
 }
 // A pop from the last painted chevron converts a deep compression into
 // vertical speed. Its only input is Space. A late or early press is a normal ollie.
 transferPower(g,p){
  if(!p||!this.current||p.line!==this.current.id||p.index===p.total-1||
    p.type==='lip'||p.z+p.len-g.z>2.8||g.v<5)return 0
  return 5.9+clamp((13-g.v)*.29,0,1.5)+g.charge*.56
 }
 detach(g){
  if(this.ride?.code==='M'&&!g.air)this.off=.26*1.81*Math.cos(g.time*1.81)
  this.ride=null
 }
 // Manual and assisted catches share the same clearance tests. Manual catches
 // remain available with F hold assist disabled. Never snap up from the street.
 catch(g,manual=false){
  if(!this.current||!g.air||g.grind||g.v<=4||!g.action||g.vy>0||g.wallKick>0)return false
  const a=g.action,enhanced=!manual&&g.snapAssist==='enhanced'
  if(a.type!=='jump'&&a.type!=='grab'&&a.t<a.duration*.8)return false
  const p=this.current.parts.find(p=>tourIsRail(p)&&g.z>=p.z&&g.z<p.z+p.len-1&&p.z!==g.fromRail)
  if(!p)return false
  const dx=tourLineX(p,g.z)-g.x,h=tourLineHeight(p,g.z)
  const dir=Number(g.keys.has('d'))-Number(g.keys.has('a'))
  const reach=manual?.88:enhanced?1.32:1.07
  if(Math.abs(dx)>reach||dir*dx<-.24||g.y<h-.034||g.y>h+(enhanced?.68:.47))return false
  if(g.z+p.len*.03+Math.abs(dx)*g.v/8>=p.z+p.len)return false
  const swap=g.fromRail!=null
  g.storeMove()
  if(g.spots[g.idx]===p)g.idx++
  g.enterRail({...p,h,entry:g.z,assisted:true,settleRate:8.8,grade:'Clean',base:p.base+(swap?260:0)})
  g.air=false;g.action=null;g.wallKick=0;g.vy=g.lift=g.turn=g.vx=g.slide=0
  this.ride=null
  this.touch(g,p)
  g.say((swap?'空中换杆 · ':'')+p.name,manual?'CATCH':'ON LINE',.55)
  return true
 }
 // Smoothly guide a missed landing past the solid front, keeping the
 // line's footprint separate from the unobstructed shoulder at x = ±3.73.
 avoid(g,p,dt,old,previousX){
  const gap=p.z-g.z
  if(gap>8||g.z>=p.z+p.len||g.grind)return
  const h=tourLineHeight(p,g.z,g.x,g.time)
  if(g.y>=h-.049)return
  if(g.air&&g.vy>0){
   // Estimate vertical clearance at the leading edge, including this tick.
   // After reaching it a late pop must clear the side before sliding across.
   const eta=dt+clamp(gap*g.route.metric(g.z,g.x)/Math.max(3,g.v*Math.cos(g.turn)),0,g.vy/14)
   if(g.y+eta*(g.vy-7*(eta+dt))>=tourLineHeight(p,g.z,g.x,g.time+eta-dt)-.045)return
  }
  const center=tourLineX(p,g.z),side=p.side,dx=(g.x-center)*side
  const w=p.type==='wall'?.2:p.w+.26
  const t=clamp(1-gap/8,0,1)
  const outer=dx>.03
  const rim=g.route.pavement(g.z).main-.152-.24*g.skid
  const edge=Math.min(w*t*t*(3-2*t),outer?Math.max(0,rim-Math.abs(center)):w)
  if(Math.abs(dx)>=edge)return
  const normal=side*(outer?1:-1)
  // Resolve towards the nearest face, including the narrow outside verge.
  // A late miss has a bounded lateral response and can slide along the front.
  const step=dt*Math.max(12,Math.abs(g.vx))
  g.x=clamp(center+normal*edge,previousX-step,previousX+step)
  if(g.turn*normal<0)g.turn=g.vx=0
  if(old<p.z&&g.z>=p.z&&Math.abs(g.x-center)<edge-.02){
   g.z=Math.max(old,p.z-.035);g.distance=g.z
  }
 }
 support(g,dt,old=g.z,previousX=g.x){
  const l=this.current,carried=this.ride
  this.ride=null;this.bank=0
  if(!l||g.grind||Math.abs(g.x)<3.92)return 0
  const p=l.parts.find(r=>g.z>=r.z-8&&g.z<=r.z+r.len)
  if(!p)return 0
  if(p!==carried)this.avoid(g,p,dt,old,previousX)
  if(g.z<p.z||tourIsRail(p)||Math.abs(g.x-p.x)>p.w-.025)return 0
  const h=tourLineHeight(p,g.z,g.x,g.time),oldH=tourLineHeight(p,g.z,g.x,g.time-dt)
  if(carried!==p&&g.y<oldH-.045)return 0
  if(g.air&&(g.vy>0||g.y+(g.vy-14*dt)*dt>h))return h
  this.ride=p
  const dh=tourLineHeight(p,g.z+.12,g.x,g.time)-tourLineHeight(p,g.z-.12,g.x,g.time)
  g.tour.pitch=dh/.24
  if(p.code==='B')this.bank=(tourLineHeight(p,g.z,g.x+.06)-tourLineHeight(p,g.z,g.x-.06))/.12
  if(this.lastPart!==p){
   this.touch(g,p)
   if(p.type==='deck')g.award(p.name+' · 跨层落板',p.base,'Clean',true)
  }
  const gap=p.z+p.len-g.z
  if((p.type==='lip'||p.code==='U')&&gap<.56&&g.v>5&&this.lastPop!==p&&!g.air){
   this.lastPop=p;this.pops++
   const power=({A:5.65,B:5.98,S:6.75,U:6.32})[p.code]
   g.y=h
   g.launch('jump',power+Math.min(.8,g.charge*.8))
   g.award(p.name+' · 腾空',280,'Clean',false)
  }
  return h
 }
 cue(g){
  const l=this.current
  if(!l||g.z>=l.end)return null
  const p=l.parts.find(r=>r.z+r.len>=g.z)
  if(!p)return null
  const before=g.z<l.start,active=Math.abs(g.x-l.x)<1.47
  if(!before&&!active)return null
  const exit=this.ride||g.grind
  const next=exit&&l.parts[p.index+1]
  if(exit&&p.type!=='lip'&&p.code!=='U'){
   return {line:l,part:next||p,act:'pop',gap:p.z+p.len-g.z,active}
  }
  const target=next||p
  return {line:l,part:target,act:before?'turn':tourIsRail(target)?'catch':target.type==='deck'?'land':'lip',
   gap:Math.max(0,target.z-g.z),active}
 }
}
