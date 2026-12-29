import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride,visualWeather} from '../src/ride.js'
import {tourRegions,tourLap,tourLength,tourWidth,makeTourRoute} from '../src/tour/route.js'

test('25 distinct tour starts use the same continuous spine, tangent and light as the long run',()=>{
 const r=makeTourRoute(10)
 assert.equal(new Set(tourRegions.map(a=>a.id)).size,25)
 assert.equal(tourLap,16000)
 for(let i=-1;i<=50;i++){
  const s=i*tourLength
  for(const x of [-tourWidth,0,tourWidth]){
   const a=r.map(s-.001,x),b=r.map(s+.001,x)
   assert(Math.hypot(a.x-b.x,a.z-b.z)<.003)
   assert(Math.abs(a.angle-b.angle)<.0001)
  }
  assert(Math.abs(r.road(s+.001)-r.road(s-.001)+.0002)<.000001)
  assert(Math.abs(r.light(s-.001).night-r.light(s).night)<.0001)
 }
 for(const a of tourRegions){
  const g=new Ride(10,'free','standard',a.id)
  assert.equal(g.route.label(g.z),a.name)
  assert.equal(g.route.road(g.z),r.road(g.z))
  assert.deepEqual(g.route.map(g.z+30),r.map(g.z+30))
  g.press('backspace')
  assert.equal(g.z,a.start)
 }
 assert(visualWeather(r,tourRegions.find(a=>a.id==='rain').start+120).rain>.9)
})
test('sample 100 km of turns, banks and offsets without a cusp, seam or inverted shoulder',()=>{
 for(const seed of [0,13,3101,9999,0xffffffff]){
  const r=makeTourRoute(seed),same=makeTourRoute(seed)
  for(let s=0;s<=100000;s+=2.5){
   if(s%200===0)assert.deepEqual(r.map(s),same.map(s))
   assert(Math.abs(r.road(s+.5)-r.road(s-.5))<.72)
   for(const x of [-tourWidth,tourWidth]){
    const p=r.map(s,x),q=r.map(s+.2,x)
    assert(r.metric(s,x)>.68)
    assert(Math.abs(Math.hypot(q.x-p.x,q.z-p.z)/.2-r.metric(s,x))<.01)
   }
  }
 }
 assert.notDeepEqual(makeTourRoute(5).map(71),makeTourRoute(7).map(71))
})
test('tour does not spawn legacy station vehicles and remains freely steerable',()=>{
 const g=new Ride(11,'free','standard','summit')
 g.press('w')
 for(let i=0;i<450;i++)g.step(1/120)
 g.press('d')
 for(let i=0;i<32;i++)g.step(1/120)
 assert(g.x>0&&g.x<tourWidth)
 g.release('d');g.pause()
 const z=g.z
 g.step(1/120)
 assert.equal(g.z,z)
 const e=new Ride(3101,'escape','relaxed','reef')
 assert.equal(e.pursuit.z,e.z-3.4)
 assert.equal(e.difficultyProfile.warning,5)
 assert.equal(e.train(),null)
 assert.equal(e.cars.length,0)
})
