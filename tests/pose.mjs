import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../Resources/three.module.min.js'
import {readFileSync} from 'node:fs'
import {Ride} from '../src/ride.js'
import {view} from '../src/scene.js'

test('tuck framing, ankle contact, grab orbit, bank and limb lengths',()=>{
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 let scene,cam
 const driver={...T,WebGLRenderer:class{render(s,c){scene=s;cam=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}}}
 const app=view(driver,{width:1280,height:720},readFileSync('Resources/Sora.glb').toString('base64'))
 const g=new Ride(3101)

 const frame=()=>{g.time+=1/60;app.draw(g,g.time)}
 frame()
 const get=name=>scene.getObjectByName(name)
 const project=(name,offset)=>get(name).localToWorld(new T.Vector3(0,offset,0)).project(cam)
 const start=(project('Head',.21).y-project('Skateboard',-.1).y)/2
 console.log({start})
 assert(start>.27&&start<.36)
 Object.assign(g,{z:100,v:24,time:1})
 frame()
 const h=project('Head',.21),board=project('Skateboard',-.1)
 console.log({height:(h.y-board.y)/2,baseline:(1-board.y)/2})
 assert((h.y-board.y)/2>.22&&(h.y-board.y)/2<.29)
 assert(Math.abs(board.x)<.08&&board.y<-.36&&board.y>-.56)
 for(let i=1;i<=100;i++){
  g.stroke=i/100;frame()
  if(i>=24&&i<=62)assert(Math.abs(get('R_foot').position.y-.041)<1e-5)
  for(const name of ['L_upper','R_upper','L_arm','R_arm'])assert(get(name).scale.y<.352)
 }
 g.stroke=0;g.skid=1
 for(let i=0;i<30;i++)frame()
 const roll=Math.asin(cam.matrixWorld.elements[1])
 console.log({rollDeg:roll*180/Math.PI})
 assert(Math.abs(roll)>.21&&Math.abs(roll)<.30)
 g.skid=0
 const before=cam.position.clone()
 g.action={type:'grab',duration:.34,direction:1}
 for(let i=0;i<=10;i++){g.action.t=i/60;frame()}
 assert(cam.position.distanceTo(before)>1.5)
 assert(Math.abs(project('Skateboard',0).x)<.13)
 const hand=get('R_glove').position
 console.log({hand:hand.toArray()})
 const target=new T.Vector3(.139,.066,-.124).applyEuler(get('Skateboard').rotation).add(get('Skateboard').position)
 assert(hand.distanceTo(target)<.028)
 g.action.direction=-1;frame()
 target.x*=-1
 assert(get('L_glove').position.distanceTo(target)<.028)
 Object.assign(g,{air:true,action:{type:'jump',duration:.55,t:.62},y:1.2,vy:-1})
 for(let i=0;i<10;i++)frame()
 g.vy=-5;g.y=.16;frame()
 for(const name of ['L_foot','R_foot'])assert(Math.abs(get(name).position.y-.2)<.002)
})

test('weighted jacket, scarf and framing through both halfpipe transfers',()=>{
 const prev=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  let scene,cam
  const driver={...T,WebGLRenderer:class{render(s,c){scene=s;cam=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}}}
  const app=view(driver,{width:1280,height:720},readFileSync('Resources/Sora.glb').toString('base64'))
  for(const side of [-1,1]){
   const g=new Ride(3101)
   Object.assign(g,{z:556,coast:true,x:2.65*side,v:19,idx:9,manualLine:true})
   g.press('w');g.step(1/120);app.draw(g,g.time)
   const blouse=scene.getObjectByName('SailorBlouse')
   assert(blouse.isSkinnedMesh&&scene.getObjectByName('SeaBreeze'))
   for(const part of ['L','R']){
    const panel=scene.getObjectByName(part+'_Skort')
    assert.equal(panel.parent.name,part+'_thigh')
    for(const bone of ['thigh','upper'])assert.equal(scene.getObjectByName(part+'_'+bone+'.Flex').visible,false)
    // The pleated shell stops above the exposed leg, even when the thigh rotates.
    const a=panel.children[0].geometry.attributes.position
    for(let v=0;v<a.count;v++)assert(a.getY(v)<.265)
   }
   const weights=blouse.geometry.attributes.skinWeight
   assert.equal(weights.count,2624)
   for(let i=0;i<weights.count;i++)assert(Math.abs(weights.getX(i)+weights.getY(i)-1)<1e-6)
   g.press(' ');g.release(' ');g.press('k');g.release('k')
   for(let i=0;i<70;i++){
    g.step(1/120);g.step(1/120);app.draw(g,g.time)
    for(const name of ['Head','Skateboard','SeaBreeze']){
     const p=scene.getObjectByName(name).getWorldPosition(new T.Vector3()).project(cam)
     assert(Math.max(Math.abs(p.x),Math.abs(p.y))<.96&&p.z>0&&p.z<1,name+' out of view at '+i)
    }
   }
  }
 }finally{globalThis.document=prev}
})
