import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../Resources/three.module.min.js'
import {Ride} from '../src/ride.js'
import {buildTourWorld} from '../src/tour/world.js'
import {tourRegions} from '../src/tour/route.js'

test('streaming tour builds finite geometry ahead, bounds memory and disposes the old route',()=>{
 const prior=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
 try{
  const app=buildTourWorld(T,new T.Scene())
  const g=new Ride(1709,'free','standard','summit'),checked=new WeakSet()
  const seen=new Set()
  let maxBytes=0,maxCalls=0,disposed=0
  const last=process.env.LONG==='1'?1250:200
  for(let i=0;i<=last;i++){
   g.z=i*80
   g.stream()
   for(let j=0;j<18;j++)app.update(g,j/30)
   let bytes=0,count=0
   const active=[]
   app.root.traverse(o=>{
    if(o.userData.tourCell==null)return
    const n=o.userData.tourCell
    if(!o.userData.detail)active.push(n)
    assert(n>=i-1&&n<=i+5)
    const geo=o.geometry
    for(const attr of [...Object.values(geo.attributes),geo.index])bytes+=attr.array.byteLength
    count++
    if(!checked.has(geo)){
     checked.add(geo)
     geo.addEventListener('dispose',()=>disposed++)
     if(i<=200){
      for(const attr of Object.values(geo.attributes))assert(attr.array.every(Number.isFinite))
      assert.equal(geo.attributes.position.count,geo.attributes.uv.count)
     }
    }
   })
   for(let j=i;j<=i+4;j++)assert(active.includes(j))
   seen.add(g.route.label(g.z))
   maxBytes=Math.max(maxBytes,bytes);maxCalls=Math.max(maxCalls,count)
  }
  assert.equal(seen.size,tourRegions.length)
  assert(maxBytes<12*1024*1024)
  assert(maxCalls<=12)
  assert(disposed>last-8)
  app.reset()
  assert.equal(app.root.children.filter(o=>o.userData.tourCell!=null).length,0)
  console.log({metres:last*80,maxBytes,maxCalls,disposed})
 }finally{globalThis.document=prior}
})

test('all 50 incident tableaux share the road clock, render finite geometry and remove their temporary surfaces',()=>{
 const prior=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
 try{
  const app=buildTourWorld(T,new T.Scene()),g=new Ride(3101,'free','standard','summit')
  const group=app.root.getObjectByName('沿途事件'),visited=new Set()
  let maxNodes=0,disposed=0
  for(let n=0;n<50;n++){
   for(const u of [373,446,491,544,619,675]){
    g.z=n*640+u;g.time=g.z/21
    g.tour.prepare(g,1/120)
    app.update(g,g.time)
    group.updateMatrixWorld(true)
    if(!g.tour.stage.active){assert(!group.visible);continue}
    assert(group.visible)
    const name=g.tour.stage.active.spec.name
    const field=group.getObjectByName('事件地表 · '+name)
    assert(field)
    if(!visited.has(name)){
     field.geometry.addEventListener('dispose',()=>disposed++)
     visited.add(name)
    }
    assert(field.geometry.attributes.position.array.every(Number.isFinite))
    group.traverseVisible(m=>{
     if(!m.isMesh)return
     assert(m.matrixWorld.elements.every(Number.isFinite))
     assert(m.geometry.attributes.position.array.every(Number.isFinite))
    })
    maxNodes=Math.max(maxNodes,group.children.length)
   }
  }
  app.reset()
  assert.equal(disposed,50);assert.equal(visited.size,50)
  assert(maxNodes<=12)
 }finally{globalThis.document=prior}
})
