import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
import {createBindings,createInputRouter} from '../src/controls.js'
import {createGameMenu,newPractice} from '../src/menu.js'
import {createJourney} from '../src/journey.js'

function ride(z=194,x=0){
 const g=Object.assign(new Ride(3101),{z,x,v:17,idx:z>=258?5:4,manualLine:true})
 g.press('w')
 return g
}
function tick(g,n){while(n-->0)g.step(1/120)}
function tap(g,k){g.press(k);g.release(k)}
test('manual switches the supporting truck and pays only on sustained contact',()=>{
 const g=ride()
 g.press('j');tick(g,65);g.press('e')
 assert.equal(g.lastMove,'后轮平衡');assert(g.noseBalance)
 g.release('j');tick(g,62);tap(g,' ')
 assert.equal(g.lastMove,'前轮平衡');assert(g.air)
})
test('wall push clears surface and banks two air tricks on landing',()=>{
 const g=ride(258,-3.65)
 tick(g,75);tap(g,'g');tick(g,60)
 assert.equal(g.grind.type,'wall');assert(g.y>1.3)
 tap(g,' ');tap(g,'q');tick(g,39);assert.equal(g.action.type,'shove')
 tap(g,'e');assert.equal(g.action.type,'varial')
 assert.deepEqual(g.pending.map(p=>p[0]),['蹬墙反跳','水平转板'])
 tick(g,90);assert(!g.air&&g.x>-2&&!g.falls);assert.equal(g.lastMove,'转板翻')
})
test('early catch preserves trajectory and never cashes out a partial double',()=>{
 const g=ride()
 tap(g,' ');g.press('shift');tap(g,'j');assert.equal(g.action.type,'double')
 tick(g,20);tap(g,'q');assert.equal(g.action.type,'double')
 const vy=g.vy;tap(g,' ');assert(g.action.caught);assert.equal(g.vy,vy)
 tick(g,75);assert(!g.air&&!g.pending.length&&!g.lastMove)
})
test('grab release into flip and different chord types',()=>{
 const g=ride();tap(g,' ');tap(g,'k');tick(g,23);tap(g,'j')
 assert.equal(g.action.type,'heel');assert.equal(g.pending[0][0],'抓板')
 tick(g,62);assert.equal(g.lastMove,'跟翻')
 tap(g,' ');g.press('shift');g.press('j');tap(g,'k')
 assert.equal(g.action.type,'tre')
})
test('rising wall catch cannot instantly recapture the wall after kick',()=>{
 const g=ride(270,-3.55)
 tap(g,' ');tick(g,13);tap(g,'g');assert.equal(g.grind.type,'wall')
 tick(g,24);tap(g,' ');tap(g,'g');assert(!g.grind&&g.air)
})

import {readFileSync} from 'node:fs'
test('practice build reaches the wall and resets via live input listeners',()=>{
 const page=readFileSync('dist/疾速滑行-v9.0-街头练习.html','utf8')
 assert(page.includes('<title>街头练习'))
 const code=page.slice(page.indexOf('const demo=location.hash'),page.lastIndexOf('}catch(e){document.getElementById("loading")'))
 let next,clock=0,draws=0
 const events={},canvas={getContext(){return {save(){},restore(){},setTransform(){},scale(){},fillRect(){},fillText(){}}}}
 const run=new Function('createJourney','createBindings','createInputRouter','createGameMenu','newPractice','T','Ride','view','overlay','location','document','window','performance','requestAnimationFrame','addEventListener','sea','hud','innerWidth','innerHeight','devicePixelRatio',code.replace('await window.renderTest.start','window.renderTest.start')+';return game')
 const g=run(createJourney,createBindings,createInputRouter,createGameMenu,newPractice,{},Ride,()=>({resize(){},draw(){draws++}}),()=>()=>{},{hash:''},{title:'街头练习',getElementById:()=>({})},{},{now:()=>0},fn=>next=fn,(k,fn)=>events[k]=fn,canvas,canvas,1280,720,1)
 const play=n=>{for(let i=0;i<n;i++){clock+=1000/60;next(clock)}}
 const key=key=>events.keydown({key,preventDefault(){}})
 for(let i=0;i<3;i++){
  assert.equal(g.z,253)
  key('w');play(61)
  key('f');events.keyup({key:'f',preventDefault(){}})
  assert.equal(g.grind?.type,'wall')
  play(30);key(' ');key('q');play(20);key('e');play(55)
  assert.equal(g.lastMove,'转板翻')
  key('Backspace')
 }
})
