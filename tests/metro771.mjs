import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,metro,metroRoof,metroSide,metroFrame,metroTravel,metroLaunchAt} from '../src/ride.js'
import {readFileSync} from 'node:fs'
import * as T from '../Resources/three.module.min.js'
import {view} from '../src/scene.js'
const setup=(z,x,v=24,time=4,mode='free')=>{
 const g=new Ride(3101,mode)
 Object.assign(g,{z,distance:z,x,v,time,coast:true,arrival:0,manualLine:true})
 if(g.pursuit){g.pursuit.grace=60;g.pursuit.z=z-30}
 g.stream();g.idx=g.spots.findIndex(s=>s.z>g.z);g.press('w');return g
}
const step=(g,n=1)=>{for(let i=0;i<n;i++)g.step(1/120)}
test('high speed lateral contact removes inward velocity and maintains whole-body clearance',()=>{
 for(const speed of [12,24,32]){
  const g=setup(915,-.85,speed,4)
  g.press('d');let hit=false
  for(let i=0;i<120;i++){
   g.step(1/120)
   if(g.z>g.train()&&g.z<g.train()+metro.length&&g.y<.1){
    assert(g.x<=metroSide(0)+1e-7);if(g.metroContacts){hit=true;assert(g.vx<speed*.55)}
   }
  }
  assert(hit);assert.equal(g.falls,0)
 }
})
test('rear collision cannot teleport sideways or through a stationary train; rider can steer out',()=>{
 const g=setup(924.9,3,30,9)
 const original=g.z
 step(g,12)
 assert(g.z>=original&&g.z<=g.train()-metro.frontRadius+1e-6)
 assert(Math.abs(g.x-3)<.02&&g.v<.3&&g.metroContacts>=1)
 g.press('a');step(g,240);g.release('a')
 assert(g.x<=metroSide(0)+.02&&g.z>original&&g.falls===0)
})
test('landing is supported by the roof only, not the vertical side or thin air',()=>{
 for(const x of [.38,3]){
  const g=setup(915,x,16,4)
  g.launch('jump',-3);g.y=metroRoof+.3
  step(g,24)
  if(x===3){assert(g.roof===metroRoof&&!g.air&&g.onCarriage!=null)}
  else{assert(g.air&&g.onCarriage==null&&g.y<metroRoof)}
 }
})
test('moving roof strip activates exactly once on grounded contact, not beneath the car or in air',()=>{
 const g=setup(914,3,18,4,'escape')
 const tail=g.train(),frame=metroFrame(tail,g.z)
 g.z=tail+metro.first+metro.spacing*frame.i-1.9
 g.y=g.roof=metroRoof;g.onCarriage=frame.i
 step(g,40)
 assert(g.metroBoostUsed.has(frame.i)&&g.roadBoost.hits>=1)
 const count=g.roadBoost.hits
 step(g,2);assert(g.roadBoost.hits===count)
 const q=setup(tail+metro.first,0,18,4,'escape')
 step(q,30);assert.equal(q.metroBoostUsed.size,0)
})
test('actual model and camera stay outside moving carriage during high-speed side contact and roof landing',()=>{
 const prev=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  let scene,cam
  const driver={...T,WebGLRenderer:class{render(s,c){scene=s;cam=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}}}
  const app=view(driver,{width:831,height:599},readFileSync('Resources/Sora.glb').toString('base64'))
  const body=new T.Box3(new T.Vector3(-1.66,-1.98,-5.70),new T.Vector3(1.66,1.035,5.70))
  const g=setup(905,-.8,30,4)
  g.press('d')
  let samples=0
  for(let j=0;j<150;j++){
   if(j===50){g.press(' ');g.release(' ')}
   if(j===95)g.release('d')
   g.step(1/120)
   if(j%5)continue
   app.draw(g,g.time)
   const board=scene.getObjectByName('Skateboard').getWorldPosition(new T.Vector3())
   const head=scene.getObjectByName('Head').getWorldPosition(new T.Vector3())
   for(const car of scene.children.filter(o=>o.visible&&o.name==='Metro carriage')){
    const box=body.clone().expandByScalar(.025)
    for(const name of ['Head','L_glove','R_glove','L_foot','R_foot','Skateboard']){
     const p=scene.getObjectByName(name).getWorldPosition(new T.Vector3())
     assert(!box.containsPoint(car.worldToLocal(p)),JSON.stringify({name,j,z:g.z,x:g.x,y:g.y,p:p.toArray()}))
    }
    if(j%15===0){
     let rider=scene.getObjectByName('Head')
     while(rider.parent&&rider.parent!==scene)rider=rider.parent
     const vertex=new T.Vector3(),matrix=new T.Matrix4(),inverse=car.matrixWorld.clone().invert()
     rider.traverse(o=>{
      if(!o.isMesh||!o.visible||!o.geometry?.attributes.position)return
      matrix.multiplyMatrices(inverse,o.matrixWorld)
      for(let k=0;k<o.geometry.attributes.position.count;k+=3){
       o.getVertexPosition(k,vertex).applyMatrix4(matrix)
       assert(!body.clone().expandByScalar(-.035).containsPoint(vertex),JSON.stringify({mesh:o.name,j,z:g.z,x:g.x,y:g.y,vertex:vertex.toArray()}))
      }
     })
    }
    // Use the actual transformed car and camera, rather than testing x alone.
    const a=car.worldToLocal(head.clone()),b=car.worldToLocal(cam.position.clone())
    const ray=new T.Ray(a,b.clone().sub(a).normalize()),p=ray.intersectBox(box,new T.Vector3())
    assert(!p||p.distanceTo(a)>=b.distanceTo(a)-.015,JSON.stringify({j,z:g.z,x:g.x,y:g.y,board:board.toArray(),camera:cam.position.toArray()}))
   }
   samples++
  }
  assert(samples>=30&&g.metroContacts>0)
 }finally{globalThis.document=prev}
})

test('launch plate has a physical location; ordinary ground cannot trigger the tall jump',()=>{
 const g=setup(899,.38,16,2),q=setup(911,.38,16,4)
 assert(metroLaunchAt(g.z,g.x)&&!metroLaunchAt(q.z,q.x))
 g.press(' ');q.press(' ')
 assert(g.vy>9&&q.vy<6)
})
test('train brakes continuously, and a stopped board is carried by moving carriage',()=>{
 for(let i=0;i<100;i++){
  const a=metroTravel(i*.1),b=metroTravel(i*.1+.001)
  assert(a.distance<=45.00001&&a.speed>=0&&a.speed<=6.2&&Math.abs((b.distance-a.distance)/.001-a.speed)<.003)
 }
 const g=setup(914,3,9,4)
 g.y=g.roof=metroRoof;g.onCarriage=metroFrame(g.train(),g.z).i
 g.press('s')
 step(g,120)
 assert(g.onCarriage!=null&&g.v>=g.trainSpeed()-.001&&!g.air)
})
