import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'

const tap=(g,k)=>{g.press(k);g.release(k)}
function until(g,ok){
 for(let i=0;i<1500;i++){
  if(ok())return
  g.step(1/120)
 }
 assert.fail('miss '+g.z+' '+g.lastMove)
}
function alley(x,v=16){
 const g=Object.assign(new Ride(3101),{z:48,x,coast:true,v,idx:1,manualLine:true})
 g.press('w')
 return g
}
for(const speed of [14,16,19])test('planter, curve, broken rail and flip '+speed,()=>{
 const g=alley(1.92,speed)
 for(const [z,name] of [[51,'花坛滑台'],[69,'弧形杆'],[93,'断杆续接']]){
  until(g,()=>g.z>=z);tap(g,' ');if(z>51)tap(g,'j')
  until(g,()=>g.vy<0&&g.y<1.11)
  tap(g,'g')
  assert.equal(g.grind?.name,name,g.z+' '+g.x)
  if(z===69){
   until(g,()=>g.z>86)
   assert.ok(g.x>2.34&&Math.abs(g.x-g.route.railX(g.grind,g.z))<.045)
  }
 }
 until(g,()=>g.z>119);tap(g,' ');tap(g,'j')
 until(g,()=>!g.air)
 assert.ok(!g.falls&&g.bestChain>=7)
})
test('bench ride and middle bypass',()=>{
 const a=alley(-1.92)
 until(a,()=>a.z>=51);tap(a,' ');until(a,()=>a.vy<0&&a.y<1.08);tap(a,'g')
 assert.equal(a.grind?.name,'木椅滑台')
 const g=alley(0)
 until(g,()=>g.z>130)
 assert.ok(Math.abs(g.x)<.1&&g.v>8&&!g.grind&&!g.falls)
})
test('missing the curve never latches on its far side',()=>{
 const g=alley(1.92)
 until(g,()=>g.z>130)
 assert.equal(g.bestChain,0)
 assert.ok(g.v>8&&!g.falls)
})
