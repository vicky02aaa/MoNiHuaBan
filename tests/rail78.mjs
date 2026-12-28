import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,metroRoof,localTravel} from '../src/ride.js'
const start=(z,x,v,time,mode='free')=>{const g=new Ride(3101,mode);Object.assign(g,{z,distance:z,x,v,time,coast:true,arrival:0,manualLine:true});g.y=g.roof=g.route.park(z,x);g.stream();g.press('w');return g}
const go=(g,n,target)=>{for(let i=0;i<n;i++){if(target!=null){let e=target-g.x-g.vx*.13;for(const [k,s] of [['a',-1],['d',1]])if(s*e>.1)g.press(k);else g.release(k)}g.step(1/120)}}
test('independent continuous train trajectories overtake; middle corridor remains traversable',()=>{
 const g=start(880,-.8,20,0);let last
 for(let t=0;t<=8;t+=.05){g.time=t;const [a,b]=g.trainConsists();assert(a.x-b.x>a.half+b.half+2);if(last)assert(Math.abs(b.tail-last.tail-b.speed*.05)<.03);last=b}
 assert(localTravel(2).speed>g.trainSpeed());g.time=0;let [m,l]=g.trainConsists();assert(l.tail+l.length<m.tail+m.length);g.time=4;[m,l]=g.trainConsists();assert(l.tail+l.length>m.tail+m.length)
 for(const v of [12,24,32]){const g=start(880,-.8,v,2);go(g,245,-.8);assert(g.z>895&&g.metroContacts===0&&!g.falls)}
})
test('real keyboard charge and ollie from uphill ramp lands on the moving local roof',()=>{
 const g=start(920,-7.8,13,4);assert(g.y>2);assert(g.route.park(900,-7.8)>g.route.park(885,-7.8));assert(g.route.height(895,true)+g.route.park(895,-7.8)>g.route.height(887,true)+g.route.park(887,-7.8))
 g.press('c');go(g,45,-7.8);g.press(' ');g.release(' ');g.release('c');go(g,180,-4.6)
 assert(g.onCarriage>=3&&g.y===metroRoof&&g.metroContacts===0)
})
test('charged ollie from metro to independent local train, landing inherits platform velocity',()=>{
 const g=start(915,3,15,3);g.y=g.roof=metroRoof;g.onCarriage=1
 g.press('c');go(g,50,3);g.press(' ');g.release(' ');g.release('c');go(g,140,-4.6)
 assert(g.onCarriage>=3&&g.y===metroRoof&&g.metroContacts===0&&g.v>=g.platformSpeed())
})
test('same sustained train collision does not count twice; independent mistakes capture',()=>{
 const g=start(915,-.4,24,4,'escape');g.press('d');go(g,170)
 assert(g.pursuit.strikes===1&&!g.pursuit.caught)
 g.release('d');g.mistake('second collision')
 assert(g.pursuit.caught)
})

test('two actual missed obstacles end the run, no need for artificial hunter contact',()=>{
 const g=new Ride(3101,'escape');g.press('w')
 for(let i=0;i<1500&&!g.pursuit.caught;i++)g.step(1/120)
 assert.equal(g.obstacleHits,2);assert(g.pursuit.caught&&g.pursuit.strikes===2)
})

test('cross-train camera and skeleton stay outside both actual transformed carriages',async()=>{
 const T=await import('../Resources/three.module.min.js'),{view}=await import('../src/scene.js'),{readFileSync}=await import('node:fs')
 const prev=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  let scene,cam
  const app=view({...T,WebGLRenderer:class{render(s,c){scene=s;cam=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}}},{width:832,height:659},readFileSync('Resources/Sora.glb').toString('base64'))
  const g=start(915,3,15,3);g.y=g.roof=metroRoof;g.onCarriage=1
  g.press('c');go(g,50,3);g.press(' ');g.release(' ');g.release('c')
  let samples=0
  for(let i=0;i<140;i++){
   go(g,1,-4.6);if(i%5)continue
   app.draw(g,g.time)
   const head=scene.getObjectByName('Head').getWorldPosition(new T.Vector3())
   for(const car of scene.children.filter(o=>o.visible&&['Metro carriage','Local carriage'].includes(o.name))){
    const box=new T.Box3(new T.Vector3(-1.66,-1.48,-5.7),new T.Vector3(1.66,1.01,5.7))
    for(const name of ['Head','L_glove','R_glove','L_foot','R_foot','Skateboard']){
     const p=scene.getObjectByName(name).getWorldPosition(new T.Vector3())
     assert(!box.containsPoint(car.worldToLocal(p)),JSON.stringify({i,name,z:g.z,x:g.x,y:g.y,car:car.name}))
    }
    const a=car.worldToLocal(head.clone()),b=car.worldToLocal(cam.position.clone()),ray=new T.Ray(a,b.clone().sub(a).normalize()),hit=ray.intersectBox(box,new T.Vector3())
    assert(!hit||hit.distanceTo(a)>=b.distanceTo(a)-.015,JSON.stringify({i,z:g.z,x:g.x,y:g.y,car:car.name}))
   }
   samples++
  }
  assert(samples===28&&g.onCarriage>=3)
 }finally{globalThis.document=prev}
})
