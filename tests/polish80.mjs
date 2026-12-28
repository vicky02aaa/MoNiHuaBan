import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
test('bypassing a jump or duck awards small energy but cannot build a dodge chain',()=>{
 const g=new Ride(3101,'escape')
 for(let i=0;i<3;i++)g.award('bypass',220,'Clean',false,'bypass')
 assert.equal(g.skill.energy,15);assert.equal(g.skill.dodgeChain,0)
 g.award('dodge',220,'Clean',false,'dodge');assert.equal(g.skill.energy,31)
})
test('a cosmetic scrape does not create a strike',()=>{
 const g=new Ride(3101,'escape')
 g.scrape=.32;g.chase(1/120,0);assert.equal(g.pursuit.strikes,0)
})
test('capture during movement stops pickups and other subsequent rewards',()=>{
 const g=new Ride(3101,'escape');g.mistake('one')
 g.advance=()=>g.mistake('two',true)
 g.itemStep=g.boostStep=g.challengeStep=()=>assert.fail('reward after capture')
 g.step(1/120);assert(g.pursuit.caught)
})
test('capture during an obstacle stops all later reward processing',()=>{
 const g=new Ride(3101,'escape');g.mistake('one');g.advance=()=>{}
 g.obstacleStep=()=>g.mistake('two',true)
 g.itemStep=g.boostStep=g.challengeStep=()=>assert.fail('reward after capture')
 g.step(1/120);assert(g.pursuit.caught)
})
test('station floor supports both center and widened edge through 464 samples',async()=>{
 const T=await import('../Resources/three.module.min.js'),{buildWorld}=await import('../src/world.js')
 const previous=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  const r=new Ride(3101).route,scene=new T.Scene(),world=buildWorld(T,scene)
  world.update(r,900);scene.updateMatrixWorld(true)
  const blocks=scene.children.filter(o=>o.userData.street>=10&&o.userData.street<=11)
  let n=0
  for(let z=842;z<958;z+=.5)for(const x of [0,r.pavement(z).branch-.3]){
   const p=r.map(z,r.center(z)+r.fork(z)+x),y=r.height(z,true)
   const ray=new T.Raycaster(new T.Vector3(p.x,y+1,p.z),new T.Vector3(0,-1,0),0,2)
   assert(ray.intersectObjects(blocks,true).some(h=>Math.abs(h.point.y-y)<.12),JSON.stringify({z,x}))
   n++
  }
  assert.equal(n,464)
 }finally{globalThis.document=previous}
})
