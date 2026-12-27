import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../Resources/three.module.min.js'
import {readFileSync} from 'node:fs'
import {Ride} from '../src/ride.js'
import {view} from '../src/scene.js'

test('night shopping lane is lit, repeatable and clear of the roadway',()=>{
 const old=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  let scene,cam
  const driver={...T,WebGLRenderer:class{render(s,c){scene=s;cam=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}}}
  const app=view(driver,{width:1280,height:720},readFileSync('Resources/Sora.glb').toString('base64'))
  const g=new Ride(3101)
  Object.assign(g,{z:838,v:20,started:true,time:10})
  app.draw(g,10)
  const block=scene.children.find(o=>o.userData.street===10)
  const signs=block.children.filter(o=>o.name==='Blade sign')
  assert.ok(signs.length>=8)
  assert.ok(signs.every(o=>o.material.userData.light.value>.95))
  assert.ok(scene.getObjectByName('Sling'))
  const car={id:82,kind:'sedan',z:g.z-2,x:0,dir:1,len:1.91,width:.88}
  g.traffic.push(car,{...car,id:83,z:g.z+19})
  app.draw(g,10)
  const pair=scene.children.filter(o=>o.name==='sedan')
  assert.equal(pair.length,2)
  assert.ok(pair[0].children[0].material.opacity<.2)
  assert.equal(pair[1].children[0].material.opacity,1)
  car.z=g.z-13
  app.draw(g,10)
  assert.equal(pair[0].children[0].material.opacity,1)
  const base=cam.position.y-g.route.road(g.z)
  g.press(' ');g.press('j')
  for(let i=0;i<48;i++){g.step(1/120);app.draw(g,g.time)}
  assert.ok(g.y>1&&cam.position.y-g.route.road(g.z)-base<g.y*.64)
  const p=scene.getObjectByName('Head').getWorldPosition(new T.Vector3()).project(cam)
  assert.ok(Math.abs(p.x)<.55&&p.y<.82)
  g.z=62;app.draw(g,g.time)
  assert.equal(signs[0].material.userData.light.value,0)
 }finally{globalThis.document=old}
})
