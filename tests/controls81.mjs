import {test} from 'node:test'
import assert from 'node:assert/strict'
import {controlDefaults,createBindings,createInputRouter,physicalKey} from '../src/controls.js'
import {newPractice,practiceRoutes} from '../src/menu.js'
import {Ride} from '../src/ride.js'
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}}
const event=(key,extra={})=>({key,preventDefault(){},...extra})
test('custom keyboard/mouse mappings persist, reject explicit conflicts and reserve Escape',()=>{
 const store=memory(),b=createBindings(store)
 assert(!b.assign('w','KeyS').ok);assert(!b.assign('w','Escape').ok)
 assert(b.assign('w','KeyT').ok);assert(b.assign('j','Mouse1').ok)
 const c=createBindings(store);assert.equal(c.resolve('KeyT','free'),'w');assert.equal(c.resolve('KeyW','free'),null)
 assert.equal(c.resolve('Mouse1','escape'),'j');assert.equal(c.resolve('Mouse0','escape'),null)
 assert.equal(c.label('j'),'鼠标中键');assert.equal(c.resolve('Escape','free'),'escape')
 c.reset();assert.deepEqual(createBindings(store).values,controlDefaults)
})
test('arrow aliases remain mode-specific unless the action is customized or arrow explicitly bound',()=>{
 const b=createBindings()
 assert.equal(b.resolve('ArrowUp','free'),'w');assert.equal(b.resolve('ArrowUp','escape'),' ')
 assert.equal(b.resolve('ArrowDown','free'),'s');assert.equal(b.resolve('ArrowDown','escape'),'c')
 b.assign(' ','KeyV');assert.equal(b.resolve('ArrowUp','escape'),null)
 b.assign('f','ArrowUp');assert.equal(b.resolve('ArrowUp','escape'),'f')
})
test('invalid saved configuration or unavailable storage falls back without crashing',()=>{
 const bad=createBindings({getItem:()=>JSON.stringify({...controlDefaults,w:'KeyS'}),setItem(){throw Error('blocked')}})
 assert.deepEqual(bad.values,controlDefaults);assert.equal(bad.assign('w','KeyT').saved,false)
 assert.equal(physicalKey({key:'Shift',code:'ShiftRight'}),'Shift')
})
test('release and focus loss cannot leave a held remapped action or alias stuck',()=>{
 const g=new Ride(),b=createBindings(),r=createInputRouter({game:g,bindings:b,handle:(k,p)=>p?g.press(k):g.release(k)})
 r.keydown(event('w'));r.keydown(event('ArrowUp'));r.keyup(event('w',{ctrlKey:true}));assert(g.keys.has('w'))
 r.keyup(event('ArrowUp'));assert(!g.keys.has('w'))
 b.assign('a','Mouse1');r.mousedown(event('',{button:1}));assert(g.keys.has('a'))
 b.assign('a','KeyT');r.mouseup(event('',{button:1}));assert(!g.keys.has('a'))
 r.keydown(event('t'));r.blur();assert(!g.keys.size)
})
test('capture and blocked menus cannot send gameplay actions; Esc still reaches the menu',()=>{
 const g=new Ride(),seen=[],b=createBindings()
 let wait=true
 const r=createInputRouter({game:g,bindings:b,handle:(k,p)=>seen.push([k,p]),blocked:()=>true,capture:()=>wait})
 r.keydown(event('w'));r.mousedown(event('',{button:0}));assert.deepEqual(seen,[])
 wait=false;r.keydown(event('w'));r.keydown(event('Escape'));assert.deepEqual(seen,[['escape',true]])
})
test('practice routes start at documented locations with valid support and independent session',()=>{
 const expected=[920,978,517,253,1120,680,2762,1452,1962,2340,2032,660,258,258,200]
 for(let i=0;i<practiceRoutes.length;i++){
  const g=newPractice(practiceRoutes[i][0])
  assert.equal(g.z,expected[i]);assert.equal(g.distance,g.z);assert.equal(g.mode,[0,1,5,6,8,9,11].includes(i)?'escape':'free')
  assert(Number.isFinite(g.roof)&&g.idx>=0);assert.equal(g.total,0)
  g.press('w');for(let j=0;j<20;j++)g.step(1/120);assert(g.z>expected[i])
  assert.equal(newPractice(practiceRoutes[i][0]).z,expected[i])
 }
})
