import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
const run=(g,n)=>{for(let i=0;i<n*120;i++)g.step(1/120)}
test('instant pursuit without stars, safe time and pause never cause capture',()=>{
 const g=new Ride(3101,'escape');assert(g.started&&g.pursuit.strikes===0&&g.v>0)
 g.press('w');run(g,2);assert(g.z>10&&!g.pursuit.caught)
 const time=g.pursuit.time;g.pause();run(g,2);assert.equal(g.pursuit.time,time)
 g.paused=false;g.pursuit.time=300;g.chase(1/120,0);assert.equal(g.pursuit.wings.length,0)
 assert(!('stars' in g.pursuit))
})
test('two distinct mistakes capture, a clean recovery clears warning; braking is safe',()=>{
 const g=new Ride(7,'escape');g.press('s');run(g,16);assert(!g.pursuit.caught)
 g.mistake('barrier');assert.equal(g.pursuit.strikes,1)
 assert(!g.mistake('same impact'));assert(!g.pursuit.caught)
 for(let i=0;i<120;i++)g.chase(1/120,0)
 g.mistake('train');assert(g.pursuit.caught);let z=g.z;run(g,3);assert.equal(g.z,z)
 g.press('backspace');assert(g.started&&!g.pursuit.caught&&g.pursuit.strikes===0)
 g.mistake('barrier');for(let i=0;i<1000;i++)g.chase(1/120,0)
 assert.equal(g.pursuit.strikes,0);g.mistake('new barrier');assert(!g.pursuit.caught)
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
