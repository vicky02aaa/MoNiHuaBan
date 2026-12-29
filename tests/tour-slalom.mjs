import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride,difficultyProfiles} from '../src/ride.js'
import {makeTourSlalom,tourSlalomTarget} from '../src/tour/slalom.js'
import {makeTourRoute,tourRegions} from '../src/tour/route.js'
import {makeTourBlock,tourBounds} from '../src/tour/obstacles.js'
import {buildTourSlalom} from '../src/tour/slalom-mesh.js'
import * as T from '../Resources/three.module.min.js'

test('slalom trail crosses only obstruction-free intervals and never rewards a straight shoulder run',()=>{
 const seeds=[3101,0,711,1,103]
 let count=0
 for(const seed of seeds){
  const r=makeTourRoute(seed)
  for(const profile of Object.values(difficultyProfiles))for(let n=1;n<625;n+=4)for(const challenge of [-1,0,1]){
   const obstacles=makeTourBlock(r,n,profile,challenge)
   const p=makeTourSlalom(r,n,obstacles)
   if(!p){assert(challenge!==0);continue}
   count++
   const m=p.marks
   assert(m[0].x*m[2].x<0)
   assert(Math.abs(m[2].x-m[0].x)>=3.8)
   assert(p.to-p.from>24)
   for(const o of obstacles){
    const b=tourBounds(o)
    if(b.to<m[0].z||b.from>m[2].z)continue
    for(const z of [b.from,b.to]){
     const x=tourSlalomTarget(p,z)
     assert(x<b.left-.8||x>b.right+.8)
    }
   }
   for(const mark of m)assert(Math.abs(tourSlalomTarget(p,mark.z)-mark.x)<1e-5)
  }
 }
 console.log({slaloms:count})
})
function rideMarks(seed,d,area){
 const g=new Ride(seed,'escape',d,area.id)
 g.press('w')
 const c=g.tour.slalom,p=c.race,m=p.marks
 g.z=g.distance=m[0].z-24;g.v=g.difficultyProfile.cap;g.x=m[0].x
 g.pursuit.z=g.z-4
 for(let n=0;n<1800&&g.z<m[2].z+8;n++){
  const factor=area.material==='ice'?.153:.103
  const delta=g.v*factor/g.route.metric(g.z,g.x)
  const dx=tourSlalomTarget(p,g.z+delta*1.6)-g.x-g.vx*factor
  for(const [key,side] of [['a',-1],['d',1]])if(dx*side>.08)g.press(key);else g.release(key)
  g.step(1/120)
 }
 assert.equal(c.wins,1,seed+' '+d+' '+area.id)
 assert.equal(g.obstacleHits,0)
 assert.equal(g.pursuit.caught,false)
 assert.equal(p.next,3)
 assert(c.charge>0)
 const charge=c.charge
 g.pause();g.step(1/120)
 assert.equal(c.charge,charge)
}
test('three speed limits and all 25 districts permit riding the marks through normal steering',()=>{
 for(const seed of process.env.LONG==='1'?[3101,0,711,1,103]:[3101]){
  for(const d of Object.keys(difficultyProfiles))for(const area of tourRegions)rideMarks(seed,d,area)
 }
})
test('missing an optional mark is harmless, cannot award twice and releases its guide',()=>{
 const g=new Ride(3101,'free','standard','summit')
 const root=new T.Group(),view=buildTourSlalom(T,root,new T.MeshBasicMaterial())
 const c=g.tour.slalom,p=c.race,m=p.marks
 g.z=g.distance=m[0].z-23;g.v=20;g.x=3.73;g.press('w')
 view.update(g)
 let disposed=false
 root.getObjectByName('追光引导').geometry.addEventListener('dispose',()=>{disposed=true})
 while(g.z<m[2].z+5)g.step(1/120)
 view.update(g)
 assert(disposed)
 assert.equal(c.wins,0);assert.equal(c.charge,0)
 assert(p.done)
 assert.equal(g.x,3.73)
 assert.equal(g.obstacleHits,0)
 assert.equal(c.last,-1)
})
