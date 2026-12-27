import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'

function run(x,keys,v=19,seed=3101){
 const g=Object.assign(new Ride(seed),{z:666,distance:666,coast:true,manualLine:true,idx:11,x,v})
 g.press('w');g.press('shift')
 const events=new Set(),heights={}
 for(let i=0;i<2200&&g.z<801;i++){
  keys(g)
  const y=g.y
  g.step(1/120)
  assert.ok(Math.abs(g.y-y)<.21,'height discontinuity at '+g.z)
  if(g.lastMove)events.add(g.lastMove)
  if(!g.air)heights[Math.floor(g.z)]=g.y
 }
 assert.ok(g.z>=800&&!g.falls&&!g.coast&&g.y===0)
 return {events,heights}
}
for(const v of [16,19,22])test('parking roof to terrace to canopy '+v,()=>{
 const {events,heights}=run(0,g=>{
  if(g.z>=710&&g.z<712||g.z>=747&&g.z<749)g.press(' ')
  if(g.z>=716&&g.z<746||g.z>751)g.release(' ')
 },v)
 assert.ok(events.has('跨层飞跃'))
 assert.ok(events.has('雨棚落板'))
 assert.ok(heights[774]>2.5)
})
test('street bypass stays under the parking floors',()=>{
 const {heights}=run(-3,()=>{})
 for(const z of [685,705,721,744,770])assert.equal(heights[z],0)
})
test('steer left from ramp to continuous skybridge',()=>{
 const {heights}=run(0,g=>{
  if(g.z>=695&&g.z<702)g.press('a')
  else g.release('a')
 })
 assert.ok(heights[721]>4&&heights[721]<5.6)
 assert.equal(heights[739],3.5)
})
test('canopy can be bypassed to the left',()=>{
 const {heights}=run(0,g=>{
  if(g.z>=710&&g.z<712)g.press(' ')
  if(g.z>=716)g.release(' ')
  if(g.z>739&&g.z<747)g.press('a')
  else g.release('a')
 })
 assert.equal(heights[775],0)
})

test('collision surfaces match the rendered landings, also in later tiles',async()=>{
 const T=await import('../Resources/three.module.min.js')
 const {buildWorld}=await import('../src/world.js')
 const previous=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  const route=new Ride(3101).route,scene=new T.Scene(),world=buildWorld(T,scene)
  for(const lap of [0,2560]){
   for(let i=0;i<24;i++)world.update(route,lap+676)
   scene.updateMatrixWorld(true)
   const blocks=scene.children.filter(o=>o.userData.street!=null)
   for(const [d,x] of [[687,0],[708,0],[721,-3],[732,-3],[738,0],[763,0],[775,0],[717,0],[764,-3]]){
    const z=lap+d,y=route.height(z,true)+route.roof(z,x)
    const pos=route.map(z,route.center(z)+route.fork(z)+x)
    const ray=new T.Raycaster(new T.Vector3(pos.x,y+.18,pos.z),new T.Vector3(0,-1,0),0,.28)
    const hit=ray.intersectObjects(blocks,true)[0]
    assert.ok(hit&&Math.abs(hit.point.y-y)<.075,'missing landing '+z+' '+x)
   }
  }
 }finally{globalThis.document=previous}
})
test('street jump leaves headroom below terrace and awning',()=>{
 const g=Object.assign(new Ride(3101),{z:733,v:16,idx:11,coast:true,manualLine:true})
 g.press('w')
 while(g.z<778){
  if(g.z<737||g.z>758)g.press(' ')
  else g.release(' ')
  g.step(1/120)
  const h=g.route.roof(g.z,g.x)
  if(h)assert.ok(g.y+1.82<h,'headroom at '+g.z)
 }
})

test('early ollies keep their line as the garage ramp rises',()=>{
 for(const start of [675,680,684,687]){
  const g=Object.assign(new Ride(3101),{z:666,v:19,idx:11,coast:true,manualLine:true})
  g.press('w')
  while(g.z<705){
   if(g.z>=start)g.press(' ')
   g.step(1/120)
   assert.ok(Math.abs(g.x)<.01,'moved sideways at '+g.z)
   assert.ok(g.y+.001>=g.route.roof(g.z,g.x),'inside ramp')
  }
 }
})
test('open lane beside the awning permits a full jump',()=>{
 const g=Object.assign(new Ride(3101),{z:759,x:-3,v:16,idx:11,coast:true,manualLine:true})
 g.press('w');g.press(' ')
 let peak=0
 while(g.z<773){g.step(1/120);peak=Math.max(peak,g.y)}
 assert.ok(peak>1.35)
})
