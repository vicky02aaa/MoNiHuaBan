import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride,makeRoute} from '../src/ride.js'

test('connected market deck has real height, two shared junctions and finite tangent',()=>{
 const route=makeRoute(3101),graph=route.network(0)
 assert.equal(graph.links.length,2)
 const [main,market]=graph.links
 assert.equal(main.from,market.from);assert.equal(main.to,market.to)
 for(const z of [graph.from,graph.to])assert.deepEqual(main.point(z),market.point(z))
 assert(market.point(92).y-main.point(92).y>3)
 assert(market.point(92).x-main.point(92).x>12)
 for(let z=graph.from;z<=graph.to;z+=.25){
  const r=route.pavement(z),p=market.point(z)
  assert(Math.abs(route.center(z)+r.gap-p.x)<1e-7)
  if(r.joined)assert(Math.abs(main.point(z).y-p.y)<1e-6)
 }
})
test('press right for the arcade, then glide to merge without teleport or fall',()=>{
 const g=new Ride(3101);g.press('w');g.v=17;g.z=23;g.idx=1;g.press('d')
 let high=false,entered=false
 for(let i=0;i<1500&&g.z<162;i++){
  if(g.z>34)g.release('d')
  const x=g.route.center(g.z)+g.x+(g.coast?g.route.fork(g.z):0),z=g.z
  g.step(1/120)
  assert(g.z>z);assert(Math.abs(g.route.center(g.z)+g.x+(g.coast?g.route.fork(g.z):0)-x)<.32)
  entered||=g.coast
  high||=g.coast&&g.route.pavement(g.z).rise>3
 }
 assert(entered&&high&&g.z>160&&!g.coast&&!g.falls)
})
test('scraping either barrier cancels inward motion without bouncing or steering back',()=>{
 for(const side of [-1,1]){
  const g=new Ride(3101);g.z=95;g.v=18;g.idx=2;g.x=side*4.64;g.turn=side*.45
  g.press('w');g.press(side>0?'d':'a')
  for(let i=0;i<30;i++){
   g.step(1/120);assert(g.x*side>4.62);assert(g.turn*side>=0);assert(Math.abs(g.vx)<.01)
  }
  assert(g.v>12&&g.z>98);g.release(side>0?'d':'a');g.press(side>0?'a':'d')
  for(let i=0;i<18;i++)g.step(1/120)
  assert(g.x*side<4.4)
 }
})

test('a main-road right line at the exit stays lined up for the rail',()=>{
 const g=new Ride(3101)
 Object.assign(g,{z:142,x:2.45,manualLine:true,v:18,idx:3})
 g.press('w')
 while(g.z<155){
  g.step(1/120)
  assert(!g.coast);assert.equal(g.x,2.45)
 }
})

import * as T from '../Resources/three.module.min.js'
import {buildWorld} from '../src/world.js'
test('every metre of the arcade has rendered ground, including the first block',()=>{
 const previous=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  const r=makeRoute(3101),scene=new T.Scene(),world=buildWorld(T,scene)
  world.update(r,0);scene.updateMatrixWorld(true)
  const blocks=scene.children.filter(o=>o.userData.street<=1)
  for(let z=21;z<156;z++){
   const p=r.network(z).links[1].point(z)
   for(const dx of [0,-2.45,2.45]){
   const ray=new T.Raycaster(new T.Vector3(p.x+dx,p.y+1.8,p.z),new T.Vector3(0,-1,0),0,2)
   const hits=ray.intersectObjects(blocks,true)
   const fixture=r.street(z).some(f=>z>=f.z&&z<=f.z+f.len&&Math.abs(dx-r.railX(f,z))<(f.type==='ledge'?.78:.12))
   // Look through the new fixtures only at their footprints, not on the riding line.
   const hit=fixture?hits.find(h=>Math.abs(h.point.y-p.y)<.08):hits[0]
   assert(hit&&Math.abs(hit.point.y-p.y)<.08,'arcade ground at '+z+' x '+dx)
   }
  }
 }finally{globalThis.document=previous}
})
