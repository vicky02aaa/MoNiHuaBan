import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,transferEnvelope,wallExitAngle,landingDynamics,cameraCorridor} from '../src/ride.js'
import {newPractice} from '../src/menu.js'
test('high-speed rail transfer reach and alignment are bounded; ordinary snaps unchanged',()=>{
 for(let v=4;v<=36;v+=.25){
  const n=transferEnvelope(v),e=transferEnvelope(v,true,true)
  assert.equal(n.reach,1.12);assert.equal(n.settle,8)
  assert(e.reach>=1.48&&e.reach<=1.66+1e-9);assert(e.settle>=8&&e.settle<=10)
  assert(e.high<=.80+1e-9)
 }
})
test('wall exit preserves forward momentum and does not increase lateral velocity with speed',()=>{
 for(let v=4;v<=36;v+=.25){const a=wallExitAngle(v);assert(a>=0&&a<=.36);assert(v*Math.sin(a)<=6.5+1e-9)}
 const g=newPractice('motion');g.press('w')
 const until=(fn,max=1600)=>{for(let i=0;i<max&&!fn();i++)g.step(1/120);assert(fn(),JSON.stringify({z:g.z,x:g.x,y:g.y,grind:g.grind?.name,air:g.air}))}
 until(()=>g.z>=263);g.press(' ');g.release(' ');g.press('g')
 until(()=>g.grind?.type==='wall');g.release('g')
 until(()=>g.z>=277);const start=g.x,v=g.v;g.press(' ');g.release(' ')
 assert(g.air&&g.wallKick>0);assert.equal(g.v,v)
 until(()=>!g.air)
 assert(g.x>start+.6);assert(g.recovery>0);assert(g.v>v*.7);assert.equal(g.falls,0)
})
test('straight touchdown retains speed, angled landing has bounded loss and recovery decays',()=>{
 assert.equal(landingDynamics(0,-6,30).retention,1)
 const a=landingDynamics(.4,-11,30);assert(a.loss>0&&a.loss<=.1);assert(a.impact>=.17&&a.impact<=.32);assert(a.recovery>.16&&a.recovery<=.36)
 const g=new Ride(3101);g.press('w');g.z=700;g.v=25;g.manualLine=true;g.launch('jump',5.2)
 for(let i=0;i<180&&g.air;i++)g.step(1/120)
 assert(!g.air);assert(g.recovery>0);for(let i=0;i<90;i++)g.step(1/120);assert.equal(g.recovery,0)
})
test('both road edges have an inward camera corridor at high speeds',()=>{
 const route=new Ride(3101).route
 for(const x of [-4,4])for(const z of [275,1465,1820,3000]){
  const center=route.center(z-5),a=cameraCorridor(route,z,x,false,false,5,center+x,18),b=cameraCorridor(route,z,x,false,false,5,center+x,32)
  assert(b.clearance>=.65);assert(Math.abs(b.lane)<=Math.abs(a.lane));assert(Math.abs(b.lane)<Math.abs(x))
 }
})
