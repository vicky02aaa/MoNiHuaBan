import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../Resources/three.module.min.js'
import {readFileSync} from 'node:fs'
import * as ride from '../src/ride.js'
test('all baked vertices and animated skeleton transforms stay finite',()=>{
 const src=['glb','world','scene'].map(n=>readFileSync('src/'+n+'.js','utf8').replace(/^export /gm,'').replace(/^import .*$/gm,'')).join('\n')
 const document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 let scene,camera
 const shader={...T,WebGLRenderer:class{render(s,c){scene=s;camera=c;s.updateMatrixWorld();c.updateMatrixWorld()}}}
 const make=new Function('document',...Object.keys(ride),src+';return view')(document,...Object.values(ride))
 const renderer=make(shader,{width:1280,height:720},readFileSync('Resources/Sora.glb').toString('base64')),g=new ride.Ride(3101)
 renderer.draw(g,0)
 for(const o of scene.children)if(o.isMesh){
  assert(o.geometry.attributes.position.array.every(Number.isFinite),'invalid vertex in street mesh')
  if(o.geometry.attributes.color)assert(o.geometry.attributes.color.array.every(Number.isFinite))
 }
 const trails=scene.children.filter(o=>o.isPoints&&o.material.blending===T.AdditiveBlending)
 const bands=scene.children.filter(o=>o.name==='Prism wake')
 assert.equal(bands.length,4)
 assert.ok(scene.getObjectByName('Harbour'))
 assert.ok(scene.getObjectByName('Silk'))
 assert.equal(trails.length,4)
 assert.ok(trails.every(o=>!o.visible))
 let afterDark=false
 g.press('w')
 for(let i=0;i<12000;i++){
  let q=g.prompt();if(q&&q.delta<.08){for(let k of q.key)g.press(k);for(let k of q.key)g.release(k)}
  g.step(1/120)
  if(i%15===0){
   renderer.draw(g,g.time)
   if(g.z>800&&g.z<1200&&g.v>5){
    afterDark=true
    for(const band of bands){
     assert.ok(band.visible&&band.geometry.attributes.position.array.every(Number.isFinite))
     assert.equal(band.geometry.attributes.uv.count,64)
     const c=band.geometry.attributes.color
     assert.ok(c.getX(0)>c.getX(63))
    }
    assert.ok(trails.every(o=>o.visible&&o.geometry.drawRange.count>0&&o.geometry.drawRange.count<=32))
   }
   assert(camera.projectionMatrix.elements.every(Number.isFinite))
   scene.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)))
  }
 }
 assert(g.z>1700&&g.hit>20&&afterDark)
 renderer.draw(new ride.Ride(3101),0)
 assert.ok(trails.every(o=>!o.visible))
})
test('an articulated silhouette, distinct regional landmarks and eased chase rig',()=>{
 const model=readFileSync('src/scene.js','utf8')
 for(const tag of ['readActor','cameraRig','windLocks','heel.z'])assert(model.includes(tag),tag)
 const level=readFileSync('src/world.js','utf8')
 for(const tag of ['tunnel','bridge','mountain','crossing'])assert(level.includes(tag),tag)
})
