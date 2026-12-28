import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,makeObstacles,obstacleOverlap,obstacleHeight} from '../src/ride.js'
import {view} from '../src/scene.js'
import * as T from '../Resources/three.module.min.js'
import fs from 'node:fs'
const small=(g,secs)=>{for(let i=0;i<secs*120;i++)g.step(1/120)}
const at=(z,x=0)=>{const g=new Ride(3101,'escape');Object.assign(g,{z,x,manualLine:true,v:18});g.pursuit.grace=10;g.pursuit.z=z-8;g.press('w');return g}
test('opening obstacle combo, swept clearance and reset',()=>{
 const g=at(25)
 g.press(' ');small(g,.5);g.release(' ')
 assert(g.avoided===1&&!g.obstacleHits)
 while(g.z<44)g.step(1/120)
 g.press('c');while(g.z<55)g.step(1/120)
 assert(g.avoided===2&&!g.obstacleHits&&g.duck>.99)
 g.release('c');g.press('a')
 while(g.x>-2.8&&g.z<72)g.step(1/120)
 g.release('a');while(g.z<78)g.step(1/120)
 assert.equal(g.avoided,3);assert.equal(g.obstacleHits,0)
 g.press('Backspace'.toLowerCase());assert.equal(g.avoided,0);assert.equal(g.obstacleHits,0)
})
test('late jump, early release and sideways wall contacts each cost speed only once',()=>{
 const g=at(32.25);const v=g.v;small(g,.15)
 assert(g.obstacleHits===1&&g.v<v*.82&&!g.falls&&g.obstacles[0].hit)
 small(g,.3);assert.equal(g.obstacleHits,1)
 const q=at(53.2);small(q,.15);assert(q.obstacleHits===1&&q.obstacles[1].hit)
 const r=at(74.1,1.65);const side=r.obstacles.find(o=>o.id===2);side.baseX=0;side.x=0;r.x=0;small(r,.18);assert(r.obstacleHits===1&&side.hit)
})
test('duck beam, post and low obstacle share canonical dimensions',()=>{
 const [jump,duck,side]=makeObstacles(new Ride(3101).route,0)
 assert(obstacleOverlap(jump,0,0,1.73)&&!obstacleOverlap(jump,0,.56,1.73))
 assert(obstacleOverlap(duck,0,0,obstacleHeight(0))&&!obstacleOverlap(duck,0,0,obstacleHeight(1)))
 assert(obstacleOverlap(duck,duck.w,0,obstacleHeight(1)))
 assert(obstacleOverlap(side,side.x,0,1.73)&&!obstacleOverlap(side,-3,0,1.73))
})
test('seeded obstacle stream stays bounded, clear of fixtures, and continuous',()=>{
 const g=new Ride(3101,'escape')
 for(let i=0;i<200;i++){
  g.z=i*160;g.obstacleStream()
  assert(g.obstacles.filter(o=>!o.coast).length<10);assert(g.obstacles.length<=19)
  const all=makeObstacles(g.route,i)
  for(let j=1;j<all.length;j++)assert(all[j].z-all[j-1].z>=21)
  assert(g.obstacles.every(o=>o.z>=g.z-35))
 }
})
test('escape replay uses all three actions and survives two-mistake pursuit',()=>{
 const g=new Ride(3101,'escape'),s=fs.readFileSync('src/main.js','utf8')
 const drive=new Function('game',s.slice(s.indexOf('function playDemo()'),s.indexOf('function loop(now)'))+';return playDemo')(g)
 for(let i=0;i<7200;i++){drive();g.step(1/120)}
 assert(g.avoided>=8&&g.pursuit.time>=45&&!g.pursuit.caught)
 assert(g.obstacleHits<2&&g.z>900)
})
test('crouch pose keeps head lower and both feet attached to deck',()=>{
 const previous=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  let s,cam
  const renderer={...T,WebGLRenderer:class{render(scene,camera){s=scene;cam=camera;s.updateMatrixWorld(true);cam.updateMatrixWorld(true)}}}
  const app=view(renderer,{width:1280,height:720},fs.readFileSync('Resources/Sora.glb').toString('base64'))
  const g=at(49);g.v=18
  const draw=()=>{g.time+=1/60;app.draw(g,g.time)}
  for(let i=0;i<40;i++)draw()
  const head=s.getObjectByName('Head'),board=s.getObjectByName('Skateboard')
  const y=()=>head.localToWorld(new T.Vector3(0,.21,0)).y-board.localToWorld(new T.Vector3(0,-.1,0)).y
  const standing=y()
  g.duck=1;g.compression=1;for(let i=0;i<40;i++)draw()
  const crouch=y();console.log({standing,crouch})
  assert(crouch<standing-.35&&crouch+.12<1.12)
  for(const name of ['L_foot','R_foot'])assert(s.getObjectByName(name).position.y<.34)
 }finally{globalThis.document=previous}
})

test('traffic and pursuing rider stay clear of new obstacles across multiple routes',()=>{
 const source=fs.readFileSync('src/main.js','utf8')
 for(const seed of [1,3,5,7,3101]){
  const g=new Ride(seed,'escape'),drive=new Function('game',source.slice(source.indexOf('function playDemo()'),source.indexOf('function loop(now)'))+';return playDemo')(g)
  for(let i=0;i<7200&&!g.pursuit.caught;i++){
   drive();g.step(1/120)
   for(const o of g.obstacles){
    if(o.hit)continue
    for(const c of g.traffic)if(!o.coast&&Math.abs(c.z-o.z)<c.len+o.depth)assert(!obstacleOverlap(o,c.x,0,3,c.width))
    const p=g.pursuit
    if(!p.respite&&!!o.coast===p.coast&&Math.abs(p.z-o.z)<.9+o.depth)assert(!obstacleOverlap(o,p.x,0,1.9,.48))
   }
  }
 }
})
