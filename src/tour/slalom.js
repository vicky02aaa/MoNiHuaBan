import {clamp,smoothTour} from '../math.js'
import {tourBounds} from './obstacles.js'

// An optional change of line in the open gap between two swept envelopes.
// A straight run is always safe on the shoulders but can't win all three marks.
export function makeTourSlalom(route,n,gates){
 if(n%4!==1||gates.length<2)return null
 let best=0,left,right,a,b
 for(let i=1;i<gates.length;i++){
  const p=tourBounds(gates[i-1]),q=tourBounds(gates[i])
  if(q.from-p.to>best){
   best=q.from-p.to;left=p;right=q;a=gates[i-1];b=gates[i]
  }
 }
 if(best<26)return null
 const side=route.linesAt(n*160)[0].side
 const x=(bound,s)=>s*Math.max(1.92,(s<0?-bound.left:bound.right)+.84)
 const marks=[
  {x:x(left,side),z:a.homeZ},
  {x:(x(left,side)+x(right,-side))*.5,z:(left.to+right.from)*.5},
  {x:x(right,-side),z:b.homeZ}
 ]
 return {id:n,area:a.region,marks,from:left.to+.55,to:right.from-.55,next:0,done:false}
}

export function tourSlalomTarget(race,z){
 const [a,,b]=race.marks
 const u=smoothTour((z-race.from)/(race.to-race.from))
 return a.x+(b.x-a.x)*u
}

export class TourSlalom{
 constructor(){
  this.race=null;this.wins=0;this.flash=0;this.charge=0;this.last=-1
 }
 prepare(g,dt){
  this.flash=Math.max(0,this.flash-dt)
  this.charge=Math.max(0,this.charge-dt)
  if(this.race&&g.z>this.race.marks[2].z+33)this.race=null
 }
 resolve(g,before){
  const p=this.race
  if(!p||p.done||g.z<=before.z)return
  if(p.next>0&&g.obstacleHits!==p.hits){p.done=true;return}
  const mark=p.marks[p.next]
  if(g.z<mark.z)return
  const u=clamp((mark.z-before.z)/(g.z-before.z),0,1)
  const dist=Math.abs(before.x+(g.x-before.x)*u-mark.x)
  const y=before.y+(g.y-before.y)*u
  if(before.z>mark.z||dist>.96||y>2.35||g.grind){p.done=true;return}
  p.hits=g.obstacleHits
  p.next++;this.flash=.31
  if(p.next<3)return
  p.done=true;this.wins++;this.last=p.id;this.charge=1.35
  g.award('追光连穿',720,'Perfect',true,'dodge')
 }
}
