import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride,makeRoute} from '../src/ride.js'
const r=makeRoute(3101)
test('two opposite semicircles reverse world travel and have continuous tangent',()=>{
 for(const [a,b,side] of [[336,436,1],[506,606,-1]]){
  const first=r.map(a,0),last=r.map(b,0)
  assert(Math.abs(last.angle-first.angle-Math.PI*side)<1e-6)
  assert(Math.abs(last.z-first.z)<.01)
  assert(Math.abs(last.x-first.x)>63)
  for(let s=a-8;s<b+8;s+=.25){
   const p=r.map(s,0),q=r.map(s+.25,0)
   assert(Math.abs(Math.hypot(p.x-q.x,p.z-q.z)-.25)<.002)
   assert(Math.abs(p.angle-q.angle)<.009)
  }
 }
})
test('S curves change heading twice and both forks rejoin in 3D',()=>{
 assert(r.map(210,0).angle>.85&&r.map(280,0).angle<-.85)
 for(const s of [320,480,1600,1760]){
  const {links,from,to}=r.network(s)
  assert.equal(links.length,2)
  const [a,b]=links
  for(const z of [from,to])assert.deepEqual(a.world(z),b.world(z))
  const m=s+80,p=a.world(m),q=b.world(m)
  assert(Math.hypot(p.x-q.x,p.z-q.z)>11)
 }
})
test('held right mouse reverses slide smoothly without releasing it',()=>{
 const g=new Ride(3101)
 Object.assign(g,{z:194,idx:4,v:20})
 g.press('w');g.press('d');g.press('k')
 for(let i=0;i<24;i++)g.step(1/120)
 assert(g.bank>0||g.combo>0)
 assert(g.driftSide>.8)
 g.release('d');g.press('a')
 for(let i=0;i<40;i++){
  const prev=g.driftSide
  g.step(1/120)
  assert(Math.abs(prev-g.driftSide)<.24)
 }
 assert(g.slide>0&&g.driftSide<-.8&&g.v>13)
})

function course(seed,fast){
 const g=new Ride(seed);g.press('w');g.press('shift')
 let min=50,hits=0,first=false,second=false,prev=0,clipped=0,drifts=0
 const set=(k,on)=>{if(on&&!g.keys.has(k))g.press(k);else if(!on&&g.keys.has(k))g.release(k)}
 const tick=n=>{while(n-->0){g.step(1/120);if(g.z>185&&g.z<630){min=Math.min(min,g.v);if(g.protected&&!prev)hits++;prev=g.protected
 if(g.z>370&&g.z<430&&g.coast)first=true
 if(g.z>530&&g.z<600&&g.coast)second=true
 if(g.scrape>0)clipped++
 if(g.slide)drifts++
 }}}
 while(g.z<183&&g.time<30)tick(1)
 for(let i=0;i<500&&g.z<641;i++){
  const z=g.z
  const dir=z<209?1:z<280?-1:z<312?1:fast&&z>320&&z<326?1:fast&&z>333&&z<338?-1:z>359&&z<428?1:fast&&z>488&&z<493?1:fast&&z>496&&z<500?-1:z>514&&z<600?-1:0
  set('shift',z>320&&z<346||z>442&&z<510)
  set('a',dir<0);set('d',dir>0)
  set('k',z<310||z>358&&z<428||z>514&&z<600)
  tick(10)
 }
 return {min,hits,first,second,clipped,drifts,falls:g.falls,z:g.z}
}
test('keyboard slalom, both main turns and alternate routes retain speed',()=>{
 for(const fast of [false,true]){
  const run=course(3101,fast)
  assert.equal(run.first,fast);assert.equal(run.second,fast)
  assert(run.z>=641&&run.min>16&&run.drifts>1500)
  assert(!run.hits&&!run.clipped&&!run.falls)
 }
})

import * as T from '../Resources/three.module.min.js'
import {buildWorld} from '../src/world.js'
test('rendered surfaces coincide with both lines through each reversal',()=>{
 const previous=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  const scene=new T.Scene(),world=buildWorld(T,scene)
  let count=0
  for(let block=2;block<=7;block++){
   const station=block*80
   for(let i=0;i<24;i++)world.update(r,station+i/4)
   scene.updateMatrixWorld(true)
   const streets=scene.children.filter(o=>Math.abs(o.userData.street-block)<=1)
   if(block===6){
    // Sample the actual rendered triangles between the old two-metre tile boundaries.
    for(let s=537.25;s<556;s+=.5)for(const x of [-2.86,-1.35,-.72,0,.35,.87,1.94,2.9]){
     const p=r.map(s,r.center(s)+r.fork(s)+x)
     const y=r.height(s,true)+r.park(s,x)
     const ray=new T.Raycaster(new T.Vector3(p.x,y+.24,p.z),new T.Vector3(0,-1,0),0,.32)
     const hit=ray.intersectObjects(streets,true)[0]
     assert(hit&&Math.abs(hit.point.y-y)<.035,'bowl contact '+s+' / '+x)
    }
   }
   if(block===6||block===7){
    for(let s=Math.max(station,518);s<Math.min(station+80,599);s+=2){
     for(const x of s>=587?[1.45]:[-3,-1.6,1.6,3]){
      const p=r.map(s,r.center(s)+r.fork(s)+x)
      const top=r.height(s,true)+r.park(s,x)
      const ray=new T.Raycaster(new T.Vector3(p.x,top+.14,p.z),new T.Vector3(0,-1,0),0,.24)
      assert(ray.intersectObjects(streets,true).length,'park contact '+s+' / '+x)
     }
    }
   }
   for(let s=station;s<station+80;s+=2)for(const link of r.network(s).links){
    const p=link.world(s)
    const ray=new T.Raycaster(new T.Vector3(p.x,p.y+.17,p.z),new T.Vector3(0,-1,0),0,.35)
    assert(ray.intersectObjects(streets,true).length>0,link.id+' missing pavement at '+s)
    count++
   }
  }
  assert.equal(count,480) // 80 additional samples on the lantern deck
 }finally{globalThis.document=previous}
})
