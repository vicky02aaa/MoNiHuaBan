import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
test('passing 638 m preserves motion, held keys, air and unbanked points',()=>{
 const g=new Ride(17);g.press('w');g.z=637.95;g.v=17;g.idx=11;g.count=2;g.combo=500
 g.press(' ');g.release(' ');g.step(1/120)
 assert(g.z>638);assert(g.air&&g.keys.has('w'));assert.equal(g.combo,500);assert.equal(g.count,2)
})
test('100 km, timed tricks, collision coverage and bounded route window',()=>{
 const g=new Ride(3101);g.press('w')
 let maxSpots=0,maxCars=0,types=new Set(),last=0
 for(let i=0;i<800000&&g.z<100000;i++){
  const q=g.prompt()
  if(q&&q.delta<.045){
   if(g.z>640)types.add(q.type)
   for(const k of q.key)g.press(k)
   for(const k of q.key)g.release(k)
  }
  g.step(1/120)
  if(i%120===0){
   maxSpots=Math.max(maxSpots,g.spots.length);maxCars=Math.max(maxCars,g.cars.length)
   assert(g.z>last);last=g.z
   assert(g.spots[g.idx]?.z<g.z+120)
   assert(g.cars.some(c=>c.z>g.z&&c.z<g.z+120))
  }
 }
 console.log({meters:g.z,hit:g.hit,falls:g.falls,score:g.total,maxSpots,maxCars})
 assert(g.z>=100000);assert(g.hit>=1200);assert.equal(g.falls,0);assert.equal(types.size,7)
 assert(maxSpots<19&&maxCars<19);assert.equal(g.distance,g.z)
 g.press('backspace');assert.equal(g.distance,0);assert.equal(g.hit,0)
})
test('crash after first kilometer does not re-count distance or points',()=>{
 const g=new Ride(55);g.press('w')
 for(let i=0;i<8000;i++)g.step(1/120)
 assert(g.z>1000)
 const c=g.cars.find(c=>c.z>g.z+3)
 g.z=c.z-2;g.x=c.x;g.bank=930;g.combo=330;g.step(1/120)
 assert.equal(g.falls,1)
 const before=g.distance
 for(let i=0;i<118;i++)g.step(1/120)
 assert(g.z<before);assert.equal(g.distance,before);assert.equal(g.total,930)
})
test('seeded variation and continuous grades at every district boundary',()=>{
 const a=new Ride(18).route,b=new Ride(19).route
 assert.notDeepEqual(a.section(18),b.section(18))
 assert.notEqual(a.center(1017),b.center(1017))
 for(let z=640;z<100000;z+=80)for(const f of [a.center,a.road]){
  assert(Math.abs(f(z+.01)-f(z-.01))<.018)
  assert(Math.abs(f(z+.01)+f(z-.01)-2*f(z))<.0001)
 }
})
test('a chain of crashes never rewinds behind the retained collision window',()=>{
 const g=new Ride(30);g.press('w')
 for(let i=0;i<9000;i++)g.step(1/120)
 const prior=g.distance
 for(let i=0;i<14;i++){
  g.crash('路肩')
  for(let j=0;j<111;j++)g.step(1/120)
 }
 assert.equal(g.distance,prior)
 assert(g.z>=prior-14)
})
