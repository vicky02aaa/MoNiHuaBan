import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../Resources/three.module.min.js'
import {makeRoute} from '../src/ride.js'
import {buildWorld} from '../src/world.js'
test('street meshes are bounded, disposed, and positioned above sea level after 100 km',()=>{
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 const scene=new T.Scene(),world=buildWorld(T,scene),route=makeRoute(3101)
 let maxBytes=0,maxBlocks=0,disposed=0,vertices=0
 const observed=new WeakSet(),samples=[]
 const limit=process.env.LONG==='1'?1250:12
 for(let i=0;i<=limit;i++){
  const z=i*80
  for(let frame=0;frame<24;frame++)world.update(route,z+frame/4)
  const blocks=scene.children.filter(m=>m.userData.street!=null)
  maxBlocks=Math.max(maxBlocks,blocks.length)
  assert(blocks.length<=7)
  for(let j=i;j<=i+3;j++)assert(blocks.some(b=>b.userData.street===j))
  assert(scene.children.find(m=>m.material?.isShaderMaterial).position.y<route.road(z+300))
  let size=0
  for(const group of blocks)group.traverse(o=>{
   if(!o.isMesh)return
   if(!observed.has(o)){
    observed.add(o)
    const pos=o.geometry.attributes.position
    for(const n of pos.array)if(!Number.isFinite(n))assert.fail('invalid street geometry')
    vertices+=pos.count
    o.geometry.addEventListener('dispose',()=>{disposed++})
   }
   for(const a of Object.values(o.geometry.attributes))size+=a.array.byteLength
  })
  maxBytes=Math.max(maxBytes,size)
  if(i%250===0&&global.gc){global.gc();samples.push([z,Math.round(process.memoryUsage().heapUsed/1024),Math.round(process.memoryUsage().arrayBuffers/1024)])}
 }
 console.log({meters:limit*80,maxBlocks,maxBytes,disposed,vertices,samplesKiB:samples})
 assert(disposed>limit);assert(maxBytes<32*1024*1024)
 world.update(makeRoute(500),0)
 assert(!scene.children.some(m=>m.userData.street>5))
 delete globalThis.document
})
