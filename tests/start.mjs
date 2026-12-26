import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../Resources/three.module.min.js'
import {readFileSync} from 'node:fs'
import {Ride} from '../src/ride.js'
import {view} from '../src/scene.js'

test('start grade is continuous and riding without a jump stays on the ground',()=>{
 const g=new Ride(3101)
 g.press('w')
 for(let i=0;i<720&&g.z<42;i++){
  const y=g.route.floor(g.z)
  g.step(1/120)
  assert(Math.abs(g.route.floor(g.z)-y)<.09,'height discontinuity at '+g.z)
  assert(!g.air&&g.y===0)
 }
 assert(g.z>=42)
})

test('opening road matches the wheels and never comes between camera and rider',()=>{
 const previous=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  let scene,cam
  const driver={...T,WebGLRenderer:class{render(s,c){scene=s;cam=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}}}
  const app=view(driver,{width:1280,height:720},readFileSync('Resources/Sora.glb').toString('base64'))
  for(const mode of ['jump','roll','sprint']){
   const g=new Ride(3101)
   g.press('w')
   if(mode==='sprint')g.press('shift')
   for(let frame=0;frame<270&&g.z<40;frame++){
    if(mode==='jump'&&g.z>=12.5&&g.idx===0){g.press(' ');g.release(' ')}
    g.step(1/120);g.step(1/120)
    app.draw(g,g.time)
    const street=scene.children.find(o=>o.userData.street===0)
    if(g.z<9||g.z>34||frame%2)continue
    const board=scene.getObjectByName('Skateboard').getWorldPosition(new T.Vector3())
    for(const h of [0,.65,1.15]){
     const dir=board.clone().sub(cam.position);dir.y+=h
     const ray=new T.Raycaster(cam.position,dir.clone().normalize(),.04,dir.length()-.08)
     assert(!ray.intersectObject(street,true).length,mode+' blocked at '+g.z)
    }
    const top=g.route.floor(g.z)
    const down=new T.Raycaster(new T.Vector3(board.x,top+.085,-g.z),new T.Vector3(0,-1,0),0,.16)
    assert(down.intersectObject(street,true).length,'missing pavement at '+g.z)
   }
   assert(g.z>=40)
   if(mode==='jump')assert(g.hit>=1)
  }
 }finally{globalThis.document=previous}
})
