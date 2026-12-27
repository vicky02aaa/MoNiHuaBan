import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
for(const jump of [true,false])test(jump?'jump to lower roof and exit':'miss roof and continue underneath',()=>{
 const g=Object.assign(new Ride(3101),{z:666,v:19,manualLine:true,coast:true,idx:11})
 g.press('w');g.press('shift')
 let top=false,lower=false,high=0
 for(let i=0;i<1500&&g.z<800;i++){
  if(jump&&g.z>=710&&g.z<712)g.press(' ')
  const prev=g.y
  g.step(1/120)
  assert.ok(Math.abs(g.y-prev)<.2)
  top||=g.z>704&&g.z<709&&!g.air&&g.y>5
  lower||=g.z>733&&g.z<753&&!g.air&&g.y>3
  high=Math.max(high,g.y)
 }
 assert.ok(top);assert.equal(lower,jump)
 assert.ok(g.z>=800&&!g.coast&&!g.falls&&g.y===0)
 assert.equal(high>6,jump)
})

test('continuous sunset and night cycle across streaming blocks',()=>{
 const {light}=new Ride().route
 assert.deepEqual(light(1),{dusk:0,night:0})
 assert.deepEqual(light(520),{dusk:1,night:0})
 assert.deepEqual(light(860),{dusk:1,night:1})
 for(let z=1;z<=3200;z++){
  for(const key of ['dusk','night']){
   assert.ok(Math.abs(light(z)[key]-light(z-1)[key])<.011)
   assert.equal(light(z)[key],light(z+1600)[key])
  }
 }
})
