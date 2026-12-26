import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
function at(v=17){let g=new Ride(3101);g.press('w');g.z=41;g.idx=1;g.v=v;return g}
function tick(g,n){for(let i=0;i<n;i++)g.step(1/120)}
test('first tick moves, release coasts, no snap back',()=>{
 const g=at();g.press('a');tick(g,1);assert(g.x<0);tick(g,30);g.release('a')
 const x=g.x;tick(g,16);assert(g.x<x-.09);tick(g,40);assert(g.x<x)
})
test('stationary steering cannot strafe',()=>{
 const g=at(0);g.release('w');g.press('s');g.press('d');tick(g,90);assert.equal(g.x,0)
})
test('low angle kerb contact slows and slides',()=>{
 const g=at();g.z=95;g.x=4.66;g.vx=.8;tick(g,1);assert(!g.fail&&g.v<17&&g.x<4.65)
})
test('braking loads progressively',()=>{
 const g=at();g.release('w');g.press('s');tick(g,2);assert(g.brake>0&&g.brake<.5);tick(g,34);assert(g.brake>.9)
})
