import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'

function alley(v=18){
 const g=Object.assign(new Ride(3101),{z:54,distance:54,v,x:-.85,coast:true,manualLine:true,idx:1})
 g.press('w');g.press('shift')
 return g
}
function until(g,ok){
 for(let i=0;i<1200;i++){if(ok())return;g.step(1/120)}
 assert.fail('missed checkpoint '+g.z)
}
const tap=(g,k)=>{g.press(k);g.release(k)}
for(const speed of [14,18,22])test('alley jump, switch, flip and grab at '+speed,()=>{
 const g=alley(speed)
 until(g,()=>g.z>=73);g.press(' ')
 until(g,()=>g.vy<0&&g.y<1.32);g.release(' ');tap(g,'g')
 assert.equal(g.grind?.x,-.85)
 until(g,()=>g.z>=94);tap(g,' ');g.press('d');tap(g,'j')
 until(g,()=>g.x>=.16);g.release('d')
 until(g,()=>g.vy<0&&g.y<1.38);tap(g,'g')
 assert.equal(g.grind?.name,'空中换杆')
 until(g,()=>g.z>=121);tap(g,' ');tap(g,'j')
 until(g,()=>g.action.t>.42);tap(g,'k')
 until(g,()=>!g.air)
 assert.ok(g.bestChain>=5);assert.equal(g.falls,0)
})
test('missed timing never auto-attaches or stops the ride',()=>{
 const g=alley()
 until(g,()=>g.z>=75);tap(g,' ');tap(g,'g')
 until(g,()=>{assert.ok(!g.grind);return g.z>160})
 assert.ok(!g.air&&!g.falls&&g.v>5)
})

test('jumping straight cannot magnetize to the other rail',()=>{
 const g=alley()
 until(g,()=>g.z>=73);g.press(' ')
 until(g,()=>g.vy<0&&g.y<1.32);g.release(' ');tap(g,'g')
 assert.equal(g.grind?.x,-.85)
 until(g,()=>g.z>=94);tap(g,' ')
 until(g,()=>g.vy<0&&g.y<1.3);tap(g,'g')
 assert.equal(g.grind,null)
 until(g,()=>g.z>160)
 assert.ok(!g.coast&&!g.air&&g.v>5&&!g.falls)
})
test('riding into either stair rail clears its post without auto grinding',()=>{
 for(const x of [-.85,.85]){
  const g=alley()
  g.x=x
  const r=g.route.stairs(83).find(r=>r.x===x)
  until(g,()=>{
   if(g.z>=r.z&&g.z<=r.z+r.len)assert(Math.abs(g.x-r.x)>=.44)
   assert(!g.grind&&!g.falls)
   return g.z>132
  })
 }
})
test('rail layout repeats only on market branches',()=>{
 const {route}=alley()
 assert.equal(route.stairs(720).length,0)
 assert.equal(route.stairs(2000).length,0)
 assert.equal(route.stairs(4560).length,0)
 for(const z of [0,2560,102400]){
  assert.deepEqual(route.stairs(z+80).map(r=>r.z-z),[79,97])
 }
})
