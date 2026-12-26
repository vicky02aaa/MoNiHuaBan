import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../Resources/three.module.min.js'
import {readFileSync} from 'node:fs'
import {Ride} from '../src/ride.js'
import {view} from '../src/scene.js'

test('wall approach, ride and exit keep head, torso and board visible',()=>{
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 let scene,cam
 const driver={...T,WebGLRenderer:class{render(s,c){scene=s;cam=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}}}
 const canvas={width:769,height:609}
 const app=view(driver,canvas,readFileSync('Resources/Sora.glb').toString('base64'))
 let samples=0
 for(const [width,height,exit] of [[769,609,true],[1280,720,false],[390,844,true]]){
  Object.assign(canvas,{width,height})
  const g=new Ride(3101)
  Object.assign(g,{z:258,x:-3.65,idx:5,v:17,distance:258})
  g.press('w')
  let onWall=0
  for(let j=0;j<76;j++){
   for(let k=0;k<5;k++){
    const q=g.prompt()
    if(q&&q.delta<.04&&(exit||!q.exit))for(const key of q.key){g.press(key);g.release(key)}
    g.step(1/120)
   }
   if(g.grind?.type==='wall')onWall++
   app.draw(g,g.time)
   const street=scene.children.find(o=>o.userData.street===3)
   for(const name of ['Head','Spine','Skateboard']){
    const p=scene.getObjectByName(name).getWorldPosition(new T.Vector3())
    const d=p.clone().sub(cam.position)
    const ray=new T.Raycaster(cam.position,d.clone().normalize(),.04,d.length()-.04)
    const hit=ray.intersectObject(street,true)[0]
    assert(!hit,width+' '+name+' blocked at '+g.z+' by street at '+hit?.distance)
    const uv=p.project(cam)
    assert(Math.abs(uv.x)<.96&&Math.abs(uv.y)<.98,name+' out of view at '+g.z)
    samples++
   }
  }
  assert(onWall>24&&g.z>296&&!g.grind)
 }
 console.log({samples})
})
