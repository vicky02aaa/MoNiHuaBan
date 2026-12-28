import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
import {createBindings,createInputRouter} from '../src/controls.js'
function simulate(){
 const events={},g=new Ride()
 const router=createInputRouter({game:g,bindings:createBindings(),handle:(k,down)=>down?g.press(k):g.release(k),onBlur:()=>{g.keys.clear();if(g.started)g.pause()}})
 for(const ev of ['keydown','keyup','blur'])events[ev]=e=>router[ev](e)
 const key=(key,up=false,ctrlKey=false)=>events[up?'keyup':'keydown']({key,ctrlKey,preventDefault(){}})
 return {g,key,events}
}
test('focus loss before launch clears held keys without starting or pausing',()=>{
 const {g,key,events}=simulate();key('a');events.blur();key('w')
 assert(!g.paused);assert(!g.keys.has('a'))
})
test('keyup with control modifier still releases acceleration',()=>{
 const {g,key}=simulate();key('w');key('w',true,true);assert(!g.keys.has('w'))
})
test('stationary hopping cannot farm combo or bank points',()=>{
 const g=new Ride();g.press('w');g.release('w');g.press('s')
 for(let i=0;i<4;i++){
  g.press(' ');g.release(' ')
  for(let j=0;j<120;j++)g.step(1/120)
 }
 assert.equal(g.z,0);assert.equal(g.total,0);assert.equal(g.count,0)
})
