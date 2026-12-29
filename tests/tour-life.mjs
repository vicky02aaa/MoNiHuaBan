import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../Resources/three.module.min.js'
import {makeTourRoute,tourRegions} from '../src/tour/route.js'
import {buildTourLife} from '../src/tour/life.js'
import {buildTourParticles} from '../src/tour/particles.js'

function createLife(){
 const root=new T.Group()
 const life=buildTourLife(T,root,new T.MeshBasicMaterial())
 const layer=root.getObjectByName('沿线风景')
 const particles=buildTourParticles(T,root)
 const motes=root.getObjectByName('沿途微粒')
 const g={route:makeTourRoute(3101),time:0,z:0,display:{active:'high'}}
 function update(z,time,quality='high'){
  Object.assign(g,{z,time})
  g.display.active=quality
  life.update(g);particles.update(g,g.route.regionAt(z),quality)
  root.updateMatrixWorld(true)
  return layer.children.filter(c=>c.visible)
 }
 return {g,layer,life,particles,motes,update}
}
test('animated landmarks, traffic and weather stay bounded across 100 km and clear on exit',()=>{
 const {layer,life,particles,motes,update}=createLife()
 const shapes=new Set(),weather=new Set(),keys=new Set()
 const length=100000
 let limit=0
 for(let z=0;z<=length;z+=64){
  const list=update(z,z/19,z%192===0?'low':'high')
  limit=Math.max(limit,layer.children.length)
  for(const obj of list){
   keys.add(obj.name)
   assert(obj.matrixWorld.elements.every(Number.isFinite))
   if(shapes.has(obj.geometry))continue
   shapes.add(obj.geometry)
   for(const attr of Object.values(obj.geometry.attributes))assert(attr.array.every(Number.isFinite),obj.name)
  }
  if(motes.visible){
   const u=motes.material.uniforms
   weather.add(u.mode.value)
   assert.equal(u.tick.value,z/19)
   assert(u.path.value.every(v=>v.toArray().every(Number.isFinite)))
   assert(motes.geometry.drawRange.count<=(z%192===0?136:560))
  }
 }
 assert.equal(weather.size,6)
 assert.deepEqual([...keys].sort(),'balloon bike blimp car flukes gondola gulls metro rail rotor sailboat shoal walker whale wheel wheel-cab'.split(' '))
 assert.equal(shapes.size,keys.size)
 assert(limit<45,limit)
 life.reset();particles.reset()
 assert(layer.children.every(c=>!c.visible));assert(!motes.visible)
 console.log({length,limit,shapes:shapes.size})
})
test('cables and axles stay aligned, flukes do not teleport, pausing freezes every pose',()=>{
 const {g,update}=createLife()
 const at=(id,u)=>tourRegions.find(r=>r.id===id).start+u
 for(const area of tourRegions){
  const z=area.start+120
  const snapshot=list=>list.map(o=>[o.name,...o.matrixWorld.elements])
  const first=snapshot(update(z,41.26))
  update(z,42)
  assert.deepEqual(snapshot(update(z,41.26)),first,area.name)
 }
 const z=at('resort',110)
 for(const cab of update(z,21)){
  if(cab.name!=='gondola')continue
  const p=cab.position
  let station=-p.z
  for(let i=0;i<12;i++){
   const a=g.route.map(station).angle
   station=-p.z+Math.tan(a)*(p.x-g.route.map(station).x)
  }
  assert(Math.abs(g.route.road(station)+14-p.y)<.001)
 }
 const cabins=update(at('fair',24),11)
 const wheel=cabins.find(o=>o.name==='wheel')
 assert(wheel)
 for(const c of cabins.filter(o=>o.name==='wheel-cab'))assert(Math.abs(wheel.position.distanceTo(c.position)-19)<.00001)
 const reef=at('reef',65)
 let last
 for(let i=0;i<1200;i++){
  const list=update(reef,i/30)
  const whale=list.find(o=>o.name==='whale'),fin=list.find(o=>o.name==='flukes')
  assert(Math.abs(whale.position.distanceTo(fin.position)-Math.hypot(9.42,.51))<1e-5)
  if(last)assert(last.distanceTo(fin.position)<.55)
  last=fin.position.clone()
 }
})
