import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,marineCourse,metroRoof} from '../src/ride.js'
import {readFileSync} from 'node:fs'
import * as T from '../Resources/three.module.min.js'
import {buildWorld} from '../src/world.js'
const setup=(z,x=0,coast=true)=>{
 const g=new Ride(3101,'escape')
 Object.assign(g,{z,distance:z,x,v:18,coast,manualLine:true})
 g.pursuit.grace=60;g.pursuit.z=z-15;g.stream();g.press('w');return g
}
const run=(g,z)=>{for(let i=0;i<2400&&g.z<z;i++)g.step(1/120);assert(g.z>=z)}
test('marine sequence collects four single-use assists, clears four gates and activates four strips with W only',()=>{
 for(const lap of [0,1280,12800]){
  const g=setup(lap+960);run(g,lap+1112)
  assert.equal(g.items.byKind.spring,2);assert.equal(g.items.byKind.duck,2)
  assert.equal(g.roadBoost.hits,4);assert.equal(g.avoided,4)
  assert.equal(g.obstacleHits,0);assert.equal(g.falls,0)
  assert.equal(g.items.buff.spring,0);assert.equal(g.items.buff.duck,0)
 }
})
test('branch pickups and boosts never activate across the main route; branch gate IDs do not collide',()=>{
 const g=setup(960,0,false);for(let i=0;i<2400&&g.z<1112&&!g.pursuit.caught;i++)g.step(1/120)
 assert(g.z>980)
 assert(!g.pickups.filter(p=>p.coast).some(p=>p.collected))
 assert(!g.boostPads.filter(p=>p.coast).some(p=>p.used))
 const all=Array.from({length:32},(_,i)=>marineCourse(i)).flatMap(v=>v.gates)
 assert.equal(new Set(all.map(v=>v.id)).size,all.length)
})
test('shield chip cancels just one collision and does not become a permanent shield',()=>{
 const g=setup(27,0,false);g.collectPickup({kind:'guard',collected:false})
 run(g,35);assert.equal(g.obstacleHits,0);assert.equal(g.items.buff.guard,0)
 run(g,56);assert.equal(g.obstacleHits,1)
 const q=setup(0,0,false);q.collectPickup({kind:'guard',collected:false})
 q.itemStep(15,{z:0,x:0,y:0,coast:false,duck:0,loop:null})
 assert.equal(q.items.buff.guard,0)
})
test('full metro geometry stays above rail level, all three cars visible until station ends',()=>{
 const previous=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  const scene=new T.Scene(),world=buildWorld(T,scene),g=setup(890,-.8)
  const cars=scene.children.filter(o=>o.name==='Metro carriage')
  assert.equal(cars.length,3)
  const bounds=new T.Box3().setFromObject(cars[0])
  assert(bounds.max.y-bounds.min.y>2.98)
  assert(bounds.min.y+metroRoof-1.02>-.12)
  for(const t of [0,5,12,40]){
   Object.assign(g,{z:940,time:t,arrival:0});world.animateCity(g)
   assert(cars.every(o=>o.visible));assert(g.train()+34<961)
  }
  g.z=1001;world.animateCity(g);assert(cars.every(o=>!o.visible))
 }finally{globalThis.document=previous}
})
test('dedicated ocean escape practice resets to the actual station',()=>{
 const html=readFileSync('dist/疾速滑行-v9.0-海底逃亡练习.html','utf8')
 assert(html.includes('new Ride(3101,\'escape\')')&&html.includes('z:880,distance:880'))
})
test('banked boost plate follows the nonlinear road and cannot mask the deck',async()=>{
 const ride=await import('../src/ride.js')
 const src=['glb','world','scene'].map(n=>readFileSync('src/'+n+'.js','utf8').replace(/^export /gm,'').replace(/^import .*$/gm,'')).join('\n')
 const document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 let scene
 const shader={...T,WebGLRenderer:class{render(s,c){scene=s;s.updateMatrixWorld();c.updateMatrixWorld()}}}
 const make=new Function('document',...Object.keys(ride),src+';return view')(document,...Object.values(ride))
 const g=setup(1016,0),renderer=make(shader,{width:1280,height:720},readFileSync('Resources/Sora.glb').toString('base64'))
 g.boostStream();renderer.draw(g,0)
 const pad=g.boostPads.find(p=>p.coast&&p.z===1014)
 const root=scene.getObjectByName('BoostPad:'+pad.id)
 const plate=root.children[0]
 for(let z=1014.3;z<1019.3;z+=.55)for(let x=-.9;x<=.9;x+=.15){
  const p=g.route.map(z,g.route.center(z)+g.route.fork(z)+x),floor=g.route.height(z,true)+g.route.park(z,x)
  const ray=new T.Raycaster(new T.Vector3(p.x,floor+2,p.z),new T.Vector3(0,-1,0))
  const h=ray.intersectObject(plate)[0]?.point.y
  assert(h!=null&&Math.abs(h-floor-.045)<.025,JSON.stringify({z,x,h,floor}))
 }
})
