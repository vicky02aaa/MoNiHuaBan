import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../Resources/three.module.min.js'
import {createDisplay,displayKey} from '../src/display.js'
import {Ride} from '../src/ride.js'
import {tourCameraPose} from '../src/tour/camera.js'
import {view} from '../src/scene.js'

test('quality adapts only after a sustained run, manual tiers and reduced motion survive reloads',()=>{
 const saved=new Map(),store={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}
 const prefs=createDisplay(store,true)
 assert.equal(prefs.values.fov,'fixed');assert.equal(prefs.values.shake,'off')
 assert.equal(prefs.active,'high')
 for(let i=0;i<4;i++)prefs.sample(81)
 assert.equal(prefs.active,'medium')
 for(let i=0;i<36;i++)prefs.sample(35)
 assert.equal(prefs.active,'low')
 for(let i=0;i<530;i++)prefs.sample(16.6)
 assert.equal(prefs.active,'high');assert(prefs.fps>55)
 prefs.set('quality','medium');prefs.set('blur','soft')
 for(let i=0;i<160;i++)prefs.sample(60)
 assert.equal(prefs.active,'medium')
 assert.deepEqual(createDisplay(store).values,prefs.values)
 assert.deepEqual([...saved.keys()],[displayKey])
 saved.set(displayKey,'{"quality":"huge","shake":true}')
 assert.equal(createDisplay(store).values.quality,'auto')
 assert.doesNotThrow(()=>createDisplay({getItem(){throw Error('private browsing')}}).set('blur','off'))
})
test('a clear line of sight above the snow crest at all three camera heights',()=>{
 const g=new Ride(3101,'free','standard','summit')
 g.display=createDisplay()
 g.press('w');g.v=18
 const view=new T.PerspectiveCamera(),identity=(key,target)=>target
 for(const mode of ['wide','chase','close'])for(const s of [31,37,42,48,51]){
  g.display.set('camera',mode);g.z=s;g.tour.prepare(g,1/120)
  const a=g.obstacles[0],pose=tourCameraPose(g,16/9,identity)
  const {eye,aim,roll,fov,rear}=pose
  view.position.copy(eye);view.lookAt(aim.x,aim.y,aim.z);view.rotateZ(roll)
  view.fov=fov;view.aspect=16/9;view.updateProjectionMatrix();view.updateMatrixWorld(true)
  const screen=(z,h)=>{
   const p=g.route.map(z)
   return new T.Vector3(p.x,g.route.road(z)+h,p.z).project(view)
  }
  const top=screen(a.z,a.h),head=screen(g.z,1.47),feet=screen(g.z,0)
  assert(top.y>head.y&&top.y<.91,mode+' '+s+' '+top.y+' vs '+head.y)
  assert(feet.y<-.12&&feet.y>-.88)
  for(let z=rear;z<a.z;z+=.25){
   const u=(z-rear)/(a.z-rear)
   assert(eye.y*(1-u)+(g.route.road(a.z)+a.h)*u>g.route.road(z))
  }
 }
})
test('camera remains finite across 100 km, both road edges and all regional joins, fixed lens suppresses shake',()=>{
 const g=new Ride(17,'free','standard','pass'),direct=(k,v)=>v
 g.display=createDisplay(undefined,true)
 g.press('w');g.tour.bump=.45
 for(let i=0;i<=12500;i++){
  g.z=i*8;g.x=6.94*Math.sin(i*.33);g.v=12+20*Math.abs(Math.cos(i))
  g.y=3.5*Math.sin(i*.3)**2;g.air=true;g.vy=Math.cos(i*.3)*8;g.time=i*.32
  const p=tourCameraPose(g,1.5,direct)
  assert.equal(p.fov,61);assert.equal(p.roll,0)
  assert(Math.abs(p.eyeX)<=6.11&&p.eye.y>g.route.road(p.rear)+.84)
  assert([...Object.values(p.eye),...Object.values(p.aim)].every(Number.isFinite))
 }
})
test('rider detail levels keep the rig and material slots, restore original geometry and reduce triangles',()=>{
 const prior=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  let actor,scene
  const driver={...T,WebGLRenderer:class{render(s,c){scene=s;s.updateMatrixWorld();c.updateMatrixWorld();actor=s.getObjectByName('Sora')}}}
  const app=view(driver,{width:1152,height:648},readFileSync('Resources/Sora.glb').toString('base64'))
  const g=new Ride(3101,'free','standard','summit')
  g.display=createDisplay()
  const stats=[],original=new Map()
  for(const tier of ['high','medium','low','high']){
   g.display.set('quality',tier);app.draw(g,0)
   let n=0
   actor.traverseVisible(m=>{
    if(!m.isMesh)return
    const geo=m.geometry
    if(!original.has(m))original.set(m,[geo,m.material])
    assert.equal(m.material,original.get(m)[1])
    if(m.isSkinnedMesh||tier==='high')assert.equal(geo,original.get(m)[0])
    assert(geo.attributes.position.array.every(Number.isFinite))
    assert(geo.attributes.normal.array.every(Number.isFinite))
    assert(geo.index.array.every(k=>k<geo.attributes.position.count))
    n+=geo.index.count/3
   })
   stats.push(n)
   assert(scene.getObjectByName('万里长坡').visible)
  }
  assert.equal(stats[0],stats[3]);assert(stats[0]>stats[1]&&stats[1]>stats[2]&&stats[2]<stats[0]*.44)
  console.log({rider:stats})
 }finally{globalThis.document=prior}
})

