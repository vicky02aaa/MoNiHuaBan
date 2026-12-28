import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'

const tick=(g,n)=>{for(let i=0;i<n;i++)g.step(1/120)}
const tap=(g,k)=>{g.press(k);g.release(k)}
function start(){
 const g=Object.assign(new Ride(3101),{z:162,x:2.45,v:15,idx:3,manualLine:true})
 g.press('w')
 return g
}
test('rail changes need time on metal, pay once, never switch on a wall',()=>{
 const g=start();tap(g,'g');assert.equal(g.grind.style,'board')
 tap(g,'j');assert.equal(g.grind.style,'fifty')
 tick(g,32);tap(g,'j');assert.equal(g.grind.style,'nose')
 tick(g,32);tap(g,'j');tick(g,32);tap(g,'j');tick(g,28)
 assert.equal(g.pending.length,3)
 tap(g,' ');tick(g,130);assert.ok(g.total>500&&g.pending.length===0)
 const w=Object.assign(start(),{z:270,x:-3.65,idx:5})
 tap(w,'g');tap(w,'j');assert.equal(w.grind.type,'wall');assert.ok(!w.grind.style)
})
test('tre flip from either button order, regular spin preserved',()=>{
 for(const keys of ['jk','kj'])for(const shift of [true,false]){
  const g=Object.assign(start(),{z:190,x:0,idx:4})
  if(shift)g.press('shift')
  g.press(' ');tick(g,10)
  for(const k of keys)g.press(k)
  assert.equal(g.action.type,shift?'tre':'spin')
  tick(g,125);assert.equal(g.lastMove,shift?'360 翻板':'转体 180°')
 }
})
test('manual requires a hold, can pop immediately and does not score on taps',()=>{
 const g=Object.assign(start(),{z:189,x:0,idx:4})
 tap(g,'j');tick(g,12);assert.equal(g.total,0)
 g.press('j');tick(g,80);assert.ok(g.balanceTime>.5)
 tap(g,' ');assert.equal(g.lastMove,'后轮平衡');assert.ok(g.air)
 tick(g,16);assert.equal(g.balanceTime,0)
})
