import test from 'node:test'
import assert from 'node:assert/strict'
import {makeRoute,Ride,crisisPlan} from '../src/ride.js'
import {newPractice} from '../src/menu.js'

test('harbor: the rising loading ramp catches an airborne board without ejecting it beside the truck',()=>{
 for(const v of [15,16,18,22]){
  const g=newPractice('harbor');g.v=v;g.press('w')
  for(let i=0;i<40;i++){
   if(i===4)g.press(' ')
   if(i===8){g.release(' ');g.press('e');g.release('e')}
   if(i===17)g.press('k')
   if(i===24)g.release('k')
   for(let j=0;j<6;j++)g.step(1/120)
   assert(Math.abs(g.x-2.55)<.1)
   assert(g.y+.01>=(g.route.port(g.z,g.x)?.h||0))
  }
  assert.equal(g.falls,0)
 }
})
test('lantern: seeded elevated street has level junctions, alternating laps and an open center',()=>{
 const heights=new Set()
 for(let seed=1;seed<=24;seed++){
  const r=makeRoute(seed),[main,upper]=r.network(210).links
  assert.equal(upper.id,'lantern')
  heights.add(upper.point(240).y-main.point(240).y)
  for(const z of [166,314])assert.deepEqual(main.point(z),upper.point(z))
  for(let z=166;z<314;z+=.5)if(r.pavement(z).joined)assert.equal(r.height(z,true),r.height(z,false))
  assert.equal(r.fork(1520),0)
  assert(r.street(233).every(s=>Math.abs(s.x)>1))
 }
 assert(heights.size>1)
})
test('lantern: steering enters the upper street and merges back without falling',()=>{
 const g=new Ride(3101);g.z=g.distance=165;g.v=18;g.stream();g.idx=g.spots.findIndex(s=>s.z>g.z);g.press('w');g.press('d')
 let high=false
 for(let i=0;i<2000&&g.z<318;i++){
  if(g.z>176)g.release('d')
  g.step(1/120)
  high||=g.coast&&g.route.pavement(g.z).rise>3
 }
 assert(high&&g.z>=318&&!g.coast&&!g.falls)
})

test('lantern: held assist transfers between both elevated rails',()=>{
 const g=newPractice('lantern'),seen=new Set()
 let n=0
 g.press('w')
 for(let i=0;i<780;i++){
  if(g.z>=[206,233][n]){g.release(' ');g.press(' ');g.press('g');n++}
  g.step(1/120)
  if(g.grind)seen.add(g.grind.name)
 }
 assert.deepEqual([...seen],['星灯长杆','星灯续杆'])
 assert.equal(g.falls,0)
})
test('festival diversion uses a validated matrix in the correct district',()=>{
 const r=makeRoute(3101)
 const plan=Array.from({length:32},(_,i)=>crisisPlan(r,1+i*16)).find(p=>p?.kind==='parade')
 assert(plan&&plan.count>=2&&plan.first%2560>=160&&plan.last%2560<320)
})
