import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
test('late lane choice at 3.86km uses the visible branch, with no snap',()=>{
 for(const z of [3860,3865,3869]){
  const g=new Ride(3101)
  Object.assign(g,{z,distance:z,x:4.64,v:15.28,turn:.4,manualLine:true})
  g.press('d');g.press('w');g.step(1/120)
  assert.equal(g.falls,0)
  assert(g.coast)
  assert(Math.abs(g.route.fork(g.z)+g.x-4.64)<.1)
 }
})
test('reverse across an open merge without hitting either lane boundary',()=>{
  const g=new Ride(3101)
  Object.assign(g,{z:3865,distance:3865,x:-1.56,v:15.28,turn:-.4,coast:true,manualLine:true})
  g.press('w');g.press('a')
  for(let i=0;i<32;i++)g.step(1/120)
  assert.equal(g.coast,false);assert.equal(g.falls,0)
})
test('traffic closes, follows, brakes and reacts to a lane incursion',()=>{
 const g=new Ride(3101)
 g.press('w');g.z=30;g.v=16;g.x=2.15
 const car=(z,dir=1)=>({id:z,dir,kind:'sedan',z,x:dir*2.2,v:12,speed:12,len:1.91,width:.88})
 const follower=car(54),lead=car(61),oncoming=car(39,-1)
 g.traffic=[follower,lead,oncoming]
 g.trafficStep(.05)
 assert(follower.v<lead.v&&oncoming.z<39&&lead.z>61)
 g.x=-2.2;g.trafficStep(.05);assert(oncoming.v<12)
 g.traffic=[car(31)];g.x=2.1;g.trafficStep(.01)
 assert(g.scrape>0&&g.v<16)
})
test('downhill, rolling and uphill grade bands repeat smoothly',()=>{
 const {road}=new Ride(12).route
 let down=0,steep=0,climb=0
 for(let z=0;z<10000;z++){
  const grade=road(z)-road(z+1)
  if(grade>.08)down++
  if(grade>.21)steep++
  if(grade<0)climb++
 }
 console.log({down,steep,climb})
 assert(down>7900&&steep>2000&&climb>200)
})
test('3.86 km late turn continues to merge, no phantom shoulder',()=>{
 const g=new Ride(3101)
 Object.assign(g,{z:3860,distance:3860,x:4.64,v:15,turn:.18,manualLine:true})
 g.press('w')
 let branch=false
 for(let i=0;i<1500&&g.z<4001;i++){
  g.step(1/120)
  branch||=g.coast
  assert(!g.falls)
 }
 assert(branch&&!g.coast&&g.z>=4001)
})
