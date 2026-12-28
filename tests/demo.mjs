import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Ride} from '../src/ride.js'
import {createBindings,createInputRouter} from '../src/controls.js'
import {createGameMenu,newPractice} from '../src/menu.js'
import {createJourney} from '../src/journey.js'
test('real-time edition auto-rides past 930m via both roofs and pauses and resumes',()=>{
 const page=readFileSync('dist/疾速滑行-v9.0-实时演示.html','utf8')
 assert(page.includes('<title>实时演示'))
 const code=page.slice(page.indexOf('const demo=location.hash'),page.lastIndexOf('}catch(e){document.getElementById("loading")'))
 let next,clock=0,draws=0
 const events={},canvas={getContext(){return {save(){},restore(){},setTransform(){},scale(){},fillRect(){},fillText(){}}}}
 const run=new Function('createJourney','createBindings','createInputRouter','createGameMenu','newPractice','T','Ride','view','overlay','location','document','window','performance','requestAnimationFrame','addEventListener','sea','hud','innerWidth','innerHeight','devicePixelRatio',code.replace('await window.renderTest.start','window.renderTest.start')+';return game')
 const g=run(createJourney,createBindings,createInputRouter,createGameMenu,newPractice,{},Ride,()=>({resize(){},draw(){draws++}}),()=>()=>{},{hash:''},{title:'实时演示',getElementById:()=>({})},{},{now:()=>0},fn=>next=fn,(k,fn)=>events[k]=fn,canvas,canvas,1280,720,1)
 const play=n=>{for(let i=0;i<n;i++){clock+=1000/60;next(clock)}}
 play(180);assert(g.z>10);events.blur();const z=g.z;play(40);assert.equal(g.z,z)
 events.keydown({key:'Escape',preventDefault(){}});play(30);assert(g.z>z);assert(g.keys.has('w'))
 const moves=new Set()
 for(let i=0;i<3420;i++){play(1);if(g.lastMove)moves.add(g.lastMove);if(g.grind)moves.add(g.grind.name)}
 assert.ok(moves.has('碗池回切')&&moves.has('跨壁抓板')&&moves.has('出弯滑杆')&&moves.has('跨层飞跃')&&moves.has('花坛滑台')&&moves.has('弧形杆')&&moves.has('断杆续接'),[...moves].join(','))
 assert(g.z>930&&g.hit>=11&&!g.falls)
 console.log({meters:g.z,hits:g.hit,draws})
})

test('wall replay enters and exits twice',()=>{
 const page=readFileSync('dist/疾速滑行-v9.0-贴墙复测.html','utf8')
 assert(page.includes('<title>实时演示'))
 const code=page.slice(page.indexOf('const demo=location.hash'),page.lastIndexOf('}catch(e){document.getElementById("loading")'))
 let next,clock=0,draws=0
 const events={},canvas={getContext(){return {save(){},restore(){},setTransform(){},scale(){},fillRect(){},fillText(){}}}}
 const run=new Function('createJourney','createBindings','createInputRouter','createGameMenu','newPractice','T','Ride','view','overlay','location','document','window','performance','requestAnimationFrame','addEventListener','sea','hud','innerWidth','innerHeight','devicePixelRatio',code.replace('await window.renderTest.start','window.renderTest.start')+';return game')
 const g=run(createJourney,createBindings,createInputRouter,createGameMenu,newPractice,{},Ride,()=>({resize(){},draw(){draws++}}),()=>()=>{},{hash:''},{title:'实时演示',getElementById:()=>({})},{},{now:()=>0},fn=>next=fn,(k,fn)=>events[k]=fn,canvas,canvas,1280,720,1)
 const play=n=>{for(let i=0;i<n;i++){clock+=1000/60;next(clock)}}
 let entries=0,exits=0
 for(let i=0;i<600;i++){
  const riding=!!g.grind
  play(1)
  if(!riding&&g.grind)entries++
  if(riding&&!g.grind&&g.air)exits++
  assert(!g.falls)
 }
 assert(entries>=2&&exits>=2)
})

test('late right turn, lake crossing and merge in the actual demo',()=>{
 const page=readFileSync('dist/疾速滑行-v9.0-岔路复测.html','utf8')
 assert(page.includes('<title>实时演示'))
 const code=page.slice(page.indexOf('const demo=location.hash'),page.lastIndexOf('}catch(e){document.getElementById("loading")'))
 let next,clock=0,draws=0
 const events={},canvas={getContext(){return {save(){},restore(){},setTransform(){},scale(){},fillRect(){},fillText(){}}}}
 const run=new Function('createJourney','createBindings','createInputRouter','createGameMenu','newPractice','T','Ride','view','overlay','location','document','window','performance','requestAnimationFrame','addEventListener','sea','hud','innerWidth','innerHeight','devicePixelRatio',code.replace('await window.renderTest.start','window.renderTest.start')+';return game')
 const g=run(createJourney,createBindings,createInputRouter,createGameMenu,newPractice,{},Ride,()=>({resize(){},draw(){draws++}}),()=>()=>{},{hash:''},{title:'实时演示',getElementById:()=>({})},{},{now:()=>0},fn=>next=fn,(k,fn)=>events[k]=fn,canvas,canvas,1280,720,1)
 const play=n=>{for(let i=0;i<n;i++){clock+=1000/60;next(clock)}}
 let right=false,merged=false
 for(let i=0;i<800;i++){
  play(1)
  right||=g.coast
  merged||=right&&!g.coast&&g.z>=3994
  assert.equal(g.falls,0)
 }
 assert(right&&merged)
})
