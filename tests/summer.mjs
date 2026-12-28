import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
import {createBindings,createInputRouter} from '../src/controls.js'
function tick(g,n){while(n--)g.step(1/120)}
function start(){const g=new Ride(3101);g.press('w');g.z=40;g.idx=1;g.v=17;return g}
test('mouse replaces physical J K, release clears, right drag holds slide',()=>{
 const events={},g=start(),hud={}
 const router=createInputRouter({game:g,bindings:createBindings(),handle:(k,down)=>down?g.press(k):g.release(k),mouseTarget:e=>e.target===hud,onBlur:()=>{g.keys.clear();g.pause()}})
 for(const ev of ['keydown','keyup','mousedown','mouseup','blur'])events[ev]=e=>router[ev](e)
 events.keydown({key:'k',code:'KeyK',preventDefault(){}})
 assert.equal(g.slide,0)
 const e={target:hud,button:2,preventDefault(){}}
 events.mousedown(e);tick(g,92);assert(g.slide>0)
 events.mouseup(e);tick(g,40);assert(!g.slide)
 g.launch('jump',6);events.mousedown({...e,button:0});assert.equal(g.action.type,'heel')
 events.mousedown(e);assert.equal(g.action.type,'spin')
 events.blur();assert.equal(g.keys.size,0)
})
test('free flip to grab on one jump, bank only on landing',()=>{
 const g=start();g.release('w');g.launch('jump',6.55)
 g.press('j');g.release('j');tick(g,50);g.press('k');g.release('k')
 assert.equal(g.action.type,'grab');assert.equal(g.total,0)
 tick(g,70);assert.equal(g.count,2);assert(g.total>460)
})
test('manual line stays put, no forced steering towards a prompt',()=>{
 const g=start();g.press('d');tick(g,28);g.release('d');tick(g,85);const x=g.x;tick(g,65);assert(Math.abs(x-g.x)<.04)
})
test('mid rail catch, immediate ollie and directional spin',()=>{
 const g=start();g.idx=4;g.z=166;g.x=2.45;g.launch('jump',1);g.y=.96;g.vy=-1;g.press('g')
 assert.equal(g.grind?.type,'rail');g.release('g');g.press(' ');assert(g.air&&!g.grind)
 g.press('a');g.press('j');g.press('k');assert.equal(g.action.turns,-1)
})

test('slide, flip, grab, rail, exit and spin form one continuous run',()=>{
 const g=start();g.release('w');g.idx=3;g.z=146;g.x=2.45;g.manualLine=true
 g.press('k');g.release('k');g.press(' ');tick(g,25);g.release(' ')
 g.press('j');g.release('j');tick(g,48);g.press('k');g.release('k');assert.equal(g.action.type,'grab');tick(g,31)
 g.press('g');g.release('g');assert.equal(g.grind?.type,'rail')
 tick(g,45);g.press(' ');g.release(' ');g.press('j');g.press('k');tick(g,124)
 assert.equal(g.falls,0);assert(g.bestChain>=5);assert(g.bank>0)
})

test('right-hand lake branch separates, skips main hazards and rejoins without teleport',()=>{
 const g=start();g.z=644;g.idx=11;g.manualLine=true;g.x=2.25
 tick(g,65);assert(g.coast)
 while(g.z<720)tick(g,1)
 assert(g.route.fork(g.z)>13.9);assert(!g.prompt())
 while(g.z<801)tick(g,1)
 assert(!g.coast&&!g.falls);assert.equal(g.route.fork(g.z),0)
})
