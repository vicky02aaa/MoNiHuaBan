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
