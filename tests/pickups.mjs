import {test} from 'node:test'
import assert from 'node:assert/strict'
import {view} from '../src/scene.js'
import * as T from '../Resources/three.module.min.js'
import fs from 'node:fs'
import {Ride,makePickups,makeObstacles,pickupSpecs} from '../src/ride.js'
const at=(z=0,x=0)=>{const g=new Ride(3101,'escape');Object.assign(g,{z,x,manualLine:true,v:18});g.pursuit.grace=100;g.pursuit.z=z-10;g.press('w');return g}
const step=(g,n)=>{for(let i=0;i<n;i++)g.step(1/120)}
const station=(g,z)=>{for(let i=0;i<6000&&g.z<z;i++)g.step(1/120);assert(g.z>=z)}
const before=g=>({z:g.z,x:g.x,y:g.y,coast:g.coast,duck:g.duck,loop:g.loop})
test('seeded pickups generate a bounded varied stream, separated from stationary blockers',()=>{
 for(const seed of [1,3101,87654]){
  const g=new Ride(seed,'escape'),seen=new Set();let risk=0,branch=0
  for(let b=0;b<300;b++){
   const list=makePickups(g.route,b)
   assert.deepEqual(list,makePickups(g.route,b));assert(new Set(list.map(p=>p.id)).size===list.length)
   for(const p of list){
    seen.add(p.kind)
    if(p.risk){risk++;assert(p.y>=2.2);if(p.coast)branch++}
    if(b>0&&!p.coast)assert(makeObstacles(g.route,b).every(o=>Math.abs(o.z-p.z)>=4.5))
    if(p.coast){const s=g.route.pavement(p.z);assert(s.gap>=10&&!s.joined&&Math.abs(p.x)<s.branch-.75)}
   }
   g.z=b*160;g.pickupStream();assert(g.pickups.length<=20&&g.pickups.every(p=>p.z>=g.z-35))
  }
  assert(seen.size===6&&risk>150&&branch>0,{seed,risk,branch})
 }
})
test('opening energy pickup by rolling past with keyboard; no repeated collection',()=>{
 const g=at();station(g,19)
 assert(g.items.count===1&&g.skill.energy===24)
 g.itemStep(1/120,before(g));assert(g.items.count===1)
 g.press('backspace');assert.equal(g.items.count,0);assert.equal(g.skill.energy,0)
})
test('high prism needs actual jump and route and cannot be collected with magnet from the road',()=>{
 const g=at(31);g.items.buff.magnet=7;station(g,40);assert(!g.items.byKind.prism)
 const q=at(28);q.press(' ');station(q,39.8);assert(q.items.byKind.prism===1&&q.bank>=700)
 const p=makePickups(q.route,1).find(p=>p.risk);assert(p)
 // Artificial route mismatch at a candidate must never collect.
 const r=at(p.z-.9,p.x);r.pickups=[{...p}];r.pickupBlock=100;r.coast=!p.coast;r.y=1
 const old=before(r);r.z=p.z+1;r.itemStep(1/120,old);assert(!r.items.count)
})
test('swept pickup covers large steps, but not across traffic, layer change or spiral',()=>{
 const g=at(16);let old=before(g);g.z=18;g.itemStep(1/120,old);assert(g.items.count===1)
 const t=at(16);t.traffic=[{z:17,x:0,width:1,len:2,kind:'van'}];old=before(t);t.z=18;t.itemStep(1/120,old);assert(!t.items.count)
 const r=at(16);old=before(r);r.coast=true;r.z=18;r.itemStep(1/120,old);assert(!r.items.count)
 r.coast=false;r.loop=.6;r.z=16;old=before(r);r.z=18;r.itemStep(1/120,old);assert(!r.items.count)
})
test('magnets expand ordinary pickup range but not altitude, no remote prism',()=>{
 const g=at(16,1.35);g.items.buff.magnet=7;const old=before(g);g.z=18;g.itemStep(1/120,old);assert(g.items.count===1)
 const q=at(16,1.35);q.items.buff.magnet=7;q.y=3;const b=before(q);q.z=18;q.itemStep(1/120,b);assert(!q.items.count)
})
test('all item effects have limits, timers, refresh and no active dash cooldown exploit',()=>{
 const g=at();const get=kind=>g.collectPickup({kind,collected:false})
 get('energy');get('prism');assert.equal(g.skill.energy,64);assert.equal(g.bank,700)
 get('energy');get('energy');assert.equal(g.skill.energy,100)
 g.useSkill('dash');g.skill.cooldown.shield=9;get('cooldown');assert.equal(g.skill.cooldown.dash,16);assert.equal(g.skill.cooldown.shield,5)
 get('magnet');get('magnet');assert.equal(g.items.buff.magnet,7);get('score');get('wind');assert.deepEqual(g.items.buff,{magnet:7,wind:5,score:8})
 g.award('test',100,'Clean');assert.equal(g.combo,200)
 g.pause();step(g,120);assert.equal(g.items.buff.score,8);g.paused=false
 const old=before(g);g.itemStep(8.01,old);assert.deepEqual(g.items.buff,{magnet:0,wind:0,score:0})
 const h=new Ride(3101,'free');h.press('w');step(h,120);assert.equal(h.pickups.length,0)
})
test('wind buff respects brakes, no air forced acceleration, smooth exit',()=>{
 const g=at(145);g.items.buff.wind=5;step(g,90);const v=g.v
 assert(v>18&&v<=27)
 g.press('s');step(g,45);assert(g.v<v)
 g.release('s');g.items.buff.wind=.005;g.v=26;step(g,1);assert(g.v>25&&g.v<=27)
})

test('two distinct high-risk gems on one route reward the chain only once',()=>{
 const g=at();const collect=z=>g.collectPickup({kind:'prism',collected:false,z})
 collect(194);assert.equal(g.bank,700);collect(218);assert.equal(g.bank,1750);assert.equal(g.items.riskBonus,1)
 const q=at();q.collectPickup({kind:'prism',z:194});q.itemStep(4.01,before(q));q.collectPickup({kind:'prism',z:218});assert.equal(q.bank,1400)
})

test('real dual jump on separated side route earns the optional bonus',()=>{
 const g=at(2910,-2.2);g.coast=true;g.stream();g.idx=g.spots.findIndex(p=>p.z>g.z);g.pickupStream()
 station(g,2912);g.press(' ');station(g,2922.8);g.release(' ');assert(g.items.byKind.prism===1)
 station(g,2934);assert(!g.air);g.press(' ');station(g,2944.8);g.release(' ')
 assert(g.items.byKind.prism===2&&g.items.riskBonus===1&&g.bank===1750&&g.coast&&!g.obstacleHits)
})

test('inner bend chase camera stays inside the edge and clears nearby chevron signs',()=>{
 const prior=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}
 try{
  let scene,camera;const renderer={...T,WebGLRenderer:class{render(s,c){scene=s;camera=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}}}
  const app=view(renderer,{width:960,height:540},fs.readFileSync('Resources/Sora.glb').toString('base64'))
  const g=at(2910,-2.2);g.coast=true;g.stream();g.idx=g.spots.findIndex(p=>p.z>g.z);g.pickupStream()
  const reach=z=>{for(let i=0;i<4000&&g.z<z;i++){g.step(1/120);if(i%8===0)app.draw(g,g.time)}app.draw(g,g.time)}
  reach(2912);g.press(' ');reach(2922.8);g.release(' ');reach(2934);g.press(' ');reach(2944.8)
  assert(g.items.riskBonus===1)
  const rider=scene.getObjectByName('Sora'),a=camera.position,b=rider.position.clone().add(new T.Vector3(0,1,0)),d=b.clone().sub(a)
  let nearest=Infinity,cleared=0,shown=0
  for(let z=g.z-12;z<g.z;z+=.05){const p=g.route.map(z,g.route.center(z)+g.route.fork(z));nearest=Math.min(nearest,Math.hypot(a.x-p.x,a.z-p.z))}
  assert(nearest<3.3,nearest)
  scene.traverse(o=>{const s=o.userData.turnSign;if(!s)return;if(o.visible)shown++;else cleared++;
   if(o.visible&&s.z<=g.z+.6&&s.z>=g.z-15){const p=o.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,1.1,0)),v=p.clone().sub(a);assert(v.addScaledVector(d,-Math.max(0,Math.min(1,v.dot(d)/d.lengthSq()))).length()>=1.35)}
  })
  assert(shown>0&&cleared>0)
 }finally{globalThis.document=prior}
})
