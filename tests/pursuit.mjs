import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
const run=(g,n)=>{for(let i=0;i<n*120;i++)g.step(1/120)}
test('instant pursuit, controls and monotonic progression',()=>{
 const g=new Ride(3101,'escape');assert(g.started&&g.pursuit.stars===1&&g.v>0)
 g.press('w');run(g,2);assert(g.z>10&&!g.pursuit.caught)
 const time=g.pursuit.time;g.pause();run(g,2);assert.equal(g.pursuit.time,time)
 for(const [seconds,stars] of [[45,2],[90,3],[150,4],[240,5]]){
  g.pursuit.time=seconds;g.chase(1/120,0);assert.equal(g.pursuit.stars,stars)
 }
})
test('slowing down loses the lead, capture freezes until reset',()=>{
 const g=new Ride(7,'escape');g.press('s');run(g,16)
 assert(g.pursuit.caught);let z=g.z;run(g,3);assert.equal(g.z,z)
 g.press('backspace');assert(g.started&&!g.pursuit.caught&&g.pursuit.stars===1)
 g.press('m');assert.equal(g.mode,'free');assert(!g.started&&!g.pursuit)
 g.press('m');assert.equal(g.mode,'escape');assert(g.started)
})
test('tricks buy distance; a genuine sustained lead enables respite',()=>{
 const g=new Ride(3,'escape');g.award('flip',100,'Perfect',true)
 assert(g.pursuit.evade>0);const p=g.pursuit
 p.z=g.z-40;g.v=24;p.v=10
 for(let i=0;i<250;i++){g.z+=g.v/120;g.chase(1/120,0)}
 assert(p.respite>0&&p.escapes===1);const t=p.time
 for(let i=0;i<620;i++){g.z+=g.v/120;g.chase(1/120,0)}
 assert(p.respite===0&&p.time>t&&p.gap>=10)
})
test('free mode has no capture and no forced start',()=>{
 const g=new Ride(3);assert(!g.started&&!g.pursuit)
 g.press('w');run(g,5);assert(g.z>0&&!g.pursuit)
})
