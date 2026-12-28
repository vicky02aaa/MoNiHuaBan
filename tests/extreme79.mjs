import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,extremeCourse,makeObstacles,obstacleOverlap} from '../src/ride.js'
const start=(z,x,v,lap=0)=>{const g=new Ride(3101,'escape');Object.assign(g,{z:z+lap,distance:z+lap,x,v,coast:true,manualLine:true});g.y=g.roof=g.route.park(g.z,x);g.pursuit.z=g.z-25;g.pursuit.grace=60;g.stream();g.press('w');return g}
const steer=(g,x)=>{const e=x-g.x-g.vx*.13;for(const [k,s] of [['a',-1],['d',1]])if(s*e>.1)g.press(k);else g.release(k)}
const play=(g,lap=0,miss=false)=>{let n=0;while(g.z<lap+1084&&!g.pursuit.caught&&n++<3000){
 const o=g.nextObstacle(38),gap=o?o.z-g.z:1e6,u=g.z-lap
 steer(g,u>=1056&&u<=1076?-1.85:-3.55)
 if(!miss&&o?.kind==='jump'&&gap<g.v*.38+1.2&&gap>0&&!g.air){g.release(' ');g.press(' ')}
 else if(o?.kind!=='jump')g.release(' ')
 if(!miss&&o?.kind==='duck'&&gap<Math.max(9,g.v*.44))g.press('c');else g.release('c')
 g.step(1/120)
}}
test('specialist route clears jump / duck / jump and moving cart across four speeds and repeating lap',()=>{
 for(const [v,lap] of [[12,0],[18,0],[24,0],[30,0],[18,1280]]){
  const g=start(978,-3.55,v,lap);play(g,lap)
  assert.equal(g.extreme.wins,1,JSON.stringify({v,lap,z:g.z,extreme:g.extreme}));assert.equal(g.obstacleHits,0,JSON.stringify({v,lap,z:g.z,x:g.x}));assert(g.z>=lap+1084&&!g.pursuit.caught);assert(g.bank>=1200&&g.roadBoost.hits>=1)
 }
})
test('missing two consecutive specialist obstacles captures; optional center route does not earn bonus',()=>{
 const g=start(978,-3.55,18);play(g,0,true);assert.equal(g.obstacleHits,2);assert(g.pursuit.caught&&g.extreme.wins===0)
 const q=start(960,0,18);for(let i=0;i<1500&&q.z<1112;i++)q.step(1/120);assert(q.z>=1112&&q.extreme.wins===0&&!q.obstacleHits)
})
test('station cart is independently animated, with a physically traversable outer lane',()=>{
 const g=start(897,7.15,18);g.arrival=0;g.time=4
 for(let i=0;i<600&&g.z<920&&!g.pursuit.caught;i++){steer(g,8.25);g.step(1/120)}
 assert(g.z>=920&&!g.obstacleHits&&!g.metroContacts)
 const o=extremeCourse(5)[0];assert(o.motion>0);for(const t of [-1,1])assert(!obstacleOverlap({...o,x:o.x+t*o.motion},8.45,0,1.78))
})
test('procedural construction groups are distinct, bounded, and specialist IDs never repeat',()=>{
 let work=0;const ids=new Set();const r=new Ride(3101).route
 for(let b=0;b<600;b++){for(const o of extremeCourse(b)){assert(!ids.has(o.id));ids.add(o.id);assert(o.coast&&o.optional);assert(Math.abs(o.x)+o.w+o.motion<r.pavement(o.z).branch)}
 work+=makeObstacles(r,b).filter(o=>o.event==='work').length}
 assert(work>20&&ids.size>100)
})

test('rendered specialist beam matches bank support and crouching skeleton clears the solid beam',async()=>{
 const T=await import('../Resources/three.module.min.js'),{view}=await import('../src/scene.js'),{readFileSync}=await import('node:fs')
 const prev=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  let scene
  const app=view({...T,WebGLRenderer:class{render(s,c){scene=s;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}}},{width:832,height:659},readFileSync('Resources/Sora.glb').toString('base64'))
  const g=start(1000,-3.55,18);g.press('c')
  let samples=0
  for(let i=0;i<100;i++){g.step(1/120);if(i%3)continue;app.draw(g,g.time);const o=g.obstacles.find(o=>o.event==='pressure'&&o.kind==='duck')
   if(!o)continue
   const root=scene.getObjectByName('Obstacle:'+o.id);assert(root)
   assert(Math.abs(root.position.y-g.route.height(o.z,true)-g.route.park(o.z,o.x))<1e-5)
   if(Math.abs(g.z-o.z)<.8){const head=scene.getObjectByName('Head').getWorldPosition(new T.Vector3()),local=root.worldToLocal(head);assert(local.y<o.bottom-.04||Math.abs(local.z)>o.depth+.2,JSON.stringify({z:g.z,local:local.toArray()}));samples++}
  }
  assert(samples>2&&!g.obstacleHits)
 }finally{globalThis.document=prev}
})

test('dedicated practice HTML starts on the specialist lane and resets to it',async()=>{
 const {readFileSync}=await import('node:fs')
 const h=readFileSync('dist/疾速滑行-v8.6-极限捷径练习.html','utf8')
 assert(h.includes('z:978,distance:978,v:18,x:-3.55,coast:true,manualLine:true'))
 assert(h.includes("if(k==='backspace'&&!sessionChanged){startPark();game.menuOpen=false;return}"))
 assert(h.includes('game.y=game.roof=game.route.park(game.z,game.x)'))
})
