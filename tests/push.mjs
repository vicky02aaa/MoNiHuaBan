import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
function tick(g,n){for(let i=0;i<n;i++)g.step(1/120)}
function start(){const g=new Ride(3101);g.press('w');g.v=10;g.z=43;g.idx=1;return g}
test('short tap yields one stroke, impulse only during ground contact',()=>{
 let a=start(),b=start()
 a.press('shift');a.release('shift');tick(a,10);tick(b,10);assert.equal(a.v,b.v)
 tick(a,34);tick(b,34);assert(a.v>b.v+1.6)
 tick(a,65);assert.equal(a.strokes,1);assert.equal(a.stroke,0)
})
test('holding repeats and braking cancels',()=>{
 const a=start(),b=start();a.press('shift');tick(a,225);tick(b,225)
 assert(a.strokes>=3&&a.v>b.v+2);a.press('s');tick(a,2);assert.equal(a.stroke,0)
})
test('no queued tap in air, pause resets push and Shift alone can launch',()=>{
 const g=new Ride();g.press('shift');tick(g,40);assert(g.z>0)
 g.press(' ');g.release(' ');g.release('shift');g.press('shift');g.release('shift');tick(g,88);assert.equal(g.stroke,0)
 g.press('shift');g.pause();assert.equal(g.stroke,0)
})
test('high speed yields less impulse; no sudden loss on release',()=>{
 function impulse(v){const g=start(),b=start();g.v=b.v=v;g.press('shift');tick(g,45);tick(b,45);const before=g.v;g.release('shift');tick(g,1);assert(g.v>before-.1);return before-b.v}
 assert(impulse(8)>impulse(21))
})
