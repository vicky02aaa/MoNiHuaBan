import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,makeObstacles,validateObstacleMatrix,extremeCourse,obstacleOverlap,obstacleState,obstacleHeight} from '../src/ride.js'
import {newPractice,practiceRoutes} from '../src/menu.js'
test('four map expansions recur deterministically without changing the opening lap',()=>{
 const r=new Ride(3101).route
 for(const [s,branch,id] of [[1460,false,'mountain'],[1980,false,'construction'],[2034,true,'roof'],[2344,true,'maintenance']]){
  assert.equal(r.expansion?.(s,branch)?.id,id);assert.equal(r.expansion(s+2560,branch)?.id,id)
  assert.equal(r.expansion(s-1280,branch),null)
 }
})
test('expanded mountain world curve and shared grade remain continuous',()=>{
 const r=new Ride(3101).route;assert.equal(r.expansion?.(1460,false)?.id,'mountain')
 for(let z=1420;z<1780;z+=.5){
  const p=r.map(z,r.center(z)),q=r.map(z+.01,r.center(z+.01))
  assert(Math.hypot(q.x-p.x,q.z-p.z)<.025)
  assert(Math.abs(r.road(z+.01)-r.road(z-.01))<.018)
 }
 assert(r.section(18).spots.some(s=>s.name==='山脊长杆'&&s.type==='rail'&&s.len>=20))
})
test('construction obstacle matrix retains safe bypass and difficulty spacing',()=>{
 const r=new Ride(3101).route
 const a=makeObstacles(r,12,'standard');assert.deepEqual(a.map(o=>o.z),[1974,2006])
 assert.deepEqual(a.map(o=>o.kind),['jump','duck'])
 for(const level of ['relaxed','standard','extreme']){
 const b=makeObstacles(r,12,level);assert(validateObstacleMatrix(r,b));assert(b.length>=2);assert(b.every(o=>o.zoneId==='construction'))
 assert(b.every(o=>r.section(Math.floor(o.z/80)).spots.every(s=>o.z<s.z-8||o.z>s.z+(s.len||0)+9)))
 }
})
test('maintenance moving beam uses the same height volume, with central bypass',()=>{
 const items=extremeCourse(14),o=items.find(o=>o.zoneId==='maintenance')
 assert(o&&o.form==='lift'&&o.floor&&o.coast&&o.optional);assert.equal(o.z,2348)
 for(let i=0;i<120;i++){const p={...o,...obstacleState(o,i/30)};assert(!obstacleOverlap(p,0,0,1.78,.32));assert(!obstacleOverlap(p,o.x,0,obstacleHeight(1)));assert(obstacleOverlap(p,o.x,0,obstacleHeight(0)))}
})
test('roof shortcut bridge has shared smooth deck and joins both previous platforms',()=>{
 const r=new Ride(3101).route;assert.equal(r.span(2034)?.id,'roofLink');assert.equal(r.roof(2033,2.55),3.5)
 assert(Math.abs(r.roof(2039-.001,2.55)-2.85)<.001);assert.equal(r.roof(2039,2.55),2.85)
 assert.equal(r.roof(2035,-3),0)
 const g=newPractice('roof');g.press('w')
 let maxError=0
 for(let i=0;i<1000&&g.z<2045;i++){g.step(1/120);maxError=Math.max(maxError,Math.abs(g.y-g.route.roof(g.z,g.x)))}
 assert(g.z>=2045&&g.coast&&maxError<.12&&!g.falls,JSON.stringify({z:g.z,y:g.y,maxError,x:g.x,falls:g.falls}))
})
test('new practice locations are reachable and generate region particles',()=>{
 for(const [id,z,coast] of [['mountain',1452,false],['construction',1962,false],['maintenance',2340,true],['roof',2032,true]]){
 assert(practiceRoutes.some(p=>p[0]===id));const g=newPractice(id);assert.equal(g.z,z);assert.equal(g.coast,coast)
 g.press('w');for(let i=0;i<20;i++)g.step(1/120)
 assert(g.z>z&&g.regionFx>0&&g.regionId===id&&!g.falls)
 }
})
test('real keyboard-style crouch clears maintenance gate without collision',()=>{
 const g=newPractice('maintenance');g.press('c');g.press('w')
 for(let i=0;i<800&&g.z<2352;i++)g.step(1/120)
 const o=g.obstacles.find(o=>o.zoneId==='maintenance')
 assert(g.z>=2352&&o?.resolved&&!o.hit&&!g.obstacleHits,JSON.stringify({z:g.z,x:g.x,hits:g.obstacleHits,o}))
})

test('mountain rail supports ordinary jump and held assist over a 5 m timing window',()=>{
 for(const at of [1458,1459,1460,1461,1462,1463]){
  const g=newPractice('mountain');g.press('w');while(g.z<at)g.step(1/120);g.press(' ');g.release(' ');g.press('g');
  for(let i=0;i<500&&!g.grind;i++)g.step(1/120);
  assert.equal(g.grind?.name,'山脊长杆');assert.equal(g.falls,0);assert.equal(g.grind.h,.69)
 }
})
