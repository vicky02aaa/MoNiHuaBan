import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
import {createBindings,controlDefaults,controlPresets,createInputRouter} from '../src/controls.js'
const tap=(g,k)=>{g.press(k);g.release(k)}
const step=(g,check,n=700)=>{for(let i=0;i<n;i++){if(check())return true;g.step(1/120)}return false}
function start(z,x,coast=false,v=15){const g=Object.assign(new Ride(3101),{z,distance:z,x,v,coast,manualLine:true});g.stream();g.idx=g.spots.findIndex(s=>s.z>z);g.press('w');return g}
test('physical F attaches, 1 is dash, right mouse does not attach',()=>{
 const b=createBindings();assert.equal(b.resolve('KeyF','free'),'g');assert.equal(b.resolve('Digit1','free'),'f');assert.equal(b.resolve('Mouse2','free'),'k')
 const g=start(165,2.45);tap(g,'k');assert(!g.grind&&g.slide)
 tap(g,'g');assert.equal(g.grind?.type,'rail')
})
test('v8.1 settings migrate without losing custom keys, including F and G conflicts',()=>{
 const old={...controlDefaults,f:'KeyF',r:'KeyR',w:'KeyT',j:'Mouse1'};delete old.g
 const store=new Map([['shiomi.controls.v1',JSON.stringify(old)]])
 const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
 let b=createBindings(storage);assert.equal(b.resolve('KeyT','free'),'w');assert.equal(b.resolve('Mouse1','free'),'j');assert.equal(b.resolve('KeyF','free'),'g');assert.equal(b.resolve('Digit1','free'),'f')
 b.setAssist('enhanced');assert.equal(createBindings(storage).assist,'enhanced')
 old.w='Digit1';store.set('shiomi.controls.v1',JSON.stringify(old))
 b=createBindings(storage);assert.equal(b.resolve('Digit1','free'),'w');assert.equal(b.values.f,'KeyF');assert.notEqual(b.values.g,'KeyF');assert.equal(new Set(Object.values(b.values)).size,16)
})
test('early held F catches descending rail with bounded correction and no speed jump',()=>{
 const g=start(153,1.58);tap(g,' ');g.press('g')
 assert(!g.grind)
 assert(step(g,()=>!!g.grind));assert.equal(g.grind.type,'rail')
 assert(g.grind.assisted);assert(g.y>=.49&&Math.abs(g.x-2.45)<1.12)
 const r=g.grind;g.release('g')
 for(let i=0;i<60&&g.grind;i++){const x=g.x,y=g.y;g.step(1/120);assert(Math.abs(g.x-x)<.12);assert(Math.abs(g.y-y)<.14);if(g.y<.74)assert(Math.abs(g.x-2.45)>=.49)}
 assert.equal(g.grind,r);assert(Math.abs(g.x-2.45)<.05)
 tap(g,' ');g.press('g');for(let i=0;i<60;i++){g.step(1/120);assert.notEqual(g.grind?.z,r.z)}
})
test('held F catches wall during jump and kick cannot reattach same wall',()=>{
 const g=start(264,-2.8);tap(g,' ');g.press('g')
 assert(step(g,()=>!!g.grind));assert.equal(g.grind.type,'wall');assert(g.grind.assisted)
 for(let i=0;i<35;i++){const x=g.x;g.step(1/120);assert(Math.abs(g.x-x)<.15);assert(g.x>=-3.8)}
 tap(g,' ');assert(g.air&&!g.grind);for(let i=0;i<120;i++){g.step(1/120);assert(!g.grind);assert(g.x>=-3.8)}
})
test('off, release and no-command never perform assisted catches',()=>{
 for(const mode of ['off','release','none']){
  const g=start(153,1.58);if(mode==='off')g.snapAssist='off';tap(g,' ')
  if(mode!=='none')g.press('g');if(mode==='release')g.release('g')
  for(let i=0;i<140;i++){g.step(1/120);assert(!g.grind)}
 }
})
test('enhanced expands lateral reach without crossing unrelated lanes',()=>{
 for(const [mode,expected] of [['standard',false],['enhanced',true]]){
  const g=start(153,1.1);g.snapAssist=mode;tap(g,' ');g.press('g')
  assert.equal(step(g,()=>!!g.grind,120),expected)
 }
 const g=start(153,-1.5);g.snapAssist='enhanced';tap(g,' ');g.press('g');assert(!step(g,()=>!!g.grind,130))
})
test('hold F across adjacent broken rails and steer into next contact without a tap',()=>{
 const g=start(51,1.92,true,16)
 tap(g,' ');g.press('g');assert(step(g,()=>!!g.grind));assert.equal(g.grind.name,'花坛滑台')
 assert(step(g,()=>g.z>=69));tap(g,' ');assert(step(g,()=>!!g.grind));assert.equal(g.grind.z,77)
 assert(step(g,()=>g.z>=93));tap(g,' ');assert(step(g,()=>!!g.grind));assert.equal(g.grind.z,101)
 assert(g.keys.has('g')&&!g.falls)
})

test('ESDF preset keeps actions distinct, persists independently and resets only its own keys',()=>{
 const map=new Map(),store={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
 const b=createBindings(store);b.assign('w','KeyT');b.setPreset('two')
 for(const [key,action] of [['KeyE','w'],['KeyS','a'],['KeyD','s'],['KeyF','d'],['KeyV','c'],['KeyG','g'],['KeyW','q'],['KeyR','e'],['Digit1','f'],['Digit2','r']])assert.equal(b.resolve(key,'free'),action)
 assert.equal(new Set(Object.values(b.values)).size,Object.keys(controlDefaults).length)
 b.assign('w','KeyY');b.setPreset('one');assert.equal(b.values.w,'KeyT')
 b.setPreset('two');assert.equal(b.values.w,'KeyY')
 const c=createBindings(store);assert.equal(c.preset,'two');assert.equal(c.values.w,'KeyY');c.reset();assert.deepEqual(c.values,controlPresets.two)
 c.setPreset('one');assert.equal(c.values.w,'KeyT')
})
