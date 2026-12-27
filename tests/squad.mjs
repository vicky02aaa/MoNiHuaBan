import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,makeObstacles,obstacleOverlap} from '../src/ride.js'
const at=(z=200)=>{const g=new Ride(3101,'escape');Object.assign(g,{z,x:0,v:20,manualLine:true});Object.assign(g.pursuit,{z:z-12,v:20,grace:10});g.stream();g.obstacleStream();return g}
test('stars deploy one to four real, separated pursuit units',()=>{
 const g=at(),p=g.pursuit
 for(const [seconds,count] of [[0,1],[45,2],[90,3],[150,3],[240,4]]){p.time=seconds;g.chase(1/120,0);assert.equal(1+p.wings.length,count);assert(p.wings.every(w=>w.z<g.z-10))}
 assert(new Set(p.wings.map(w=>w.id)).size===3)
 g.pause();const t=p.time;g.step(1);assert.equal(p.time,t)
 g.press('backspace');assert.equal(g.pursuit.wings.length,0)
})
test('capture from a second pursuer is real, shield buys shared grace, no aerial capture',()=>{
 const g=at(),p=g.pursuit;p.time=45;g.chase(1/120,0);const w=p.wings[0];p.grace=0;p.z=g.z-25
 Object.assign(w,{z:g.z-1.15,x:0,v:20,coast:false});g.air=true;g.y=1.5;g.chase(1/120,0);assert(!p.caught)
 g.air=false;g.y=0;g.skill.energy=40;g.useSkill('shield');g.chase(1/120,0);assert(!p.caught&&g.skill.blocks===1&&p.grace===2.5)
 p.grace=0;Object.assign(w,{z:g.z-1.15,x:0,v:20});g.chase(1/120,0);assert(p.caught)
})
test('escape requires distance from the whole squad, not just leader',()=>{
 const g=at(),p=g.pursuit;p.time=45;g.chase(1/120,0);p.z=g.z-45;p.grace=100;const w=p.wings[0];w.z=g.z-12
 for(let i=0;i<250;i++)g.chase(1/120,0)
 assert(!p.respite&&p.nearest<32)
})
test('seeded road events are visible hazard dimensions with a clear bypass',()=>{
 let vans=0,trams=0
 for(const seed of [1,3101,87654]){
 const g=new Ride(seed,'escape')
 for(let b=0;b<300;b++)for(const o of makeObstacles(g.route,b)){
  if(!o.variant)continue
  if(o.variant==='van')vans++;else if(o.variant==='tram')trams++
  const sign=Math.sign(o.baseX)
  for(const dx of [-o.motion,o.motion]){assert(Math.abs(o.baseX+dx)+o.w<4.7);assert(!obstacleOverlap({...o,x:o.baseX+dx},-sign*2.9,0,1.78))}
 }
 }
 assert(vans>20&&trams>15,{vans,trams})
})
test('high-star rush challenge requires physical boost before two successful fast tricks',()=>{
 const g=at(),p=g.pursuit;p.time=90;g.chase(1/120,0);g.challenge={kind:'stunt',left:16,goal:3,startBoost:g.roadBoost.hits,startRush:0,lead:0}
 g.award('test trick',300,'Perfect',true);assert.equal(g.rushTricks,0)
 g.activateBoost({used:false});g.award('test trick',300,'Sketchy',true);assert.equal(g.rushTricks,0)
 g.award('test trick',300,'Clean',true);g.award('same instant',300,'Clean',true);assert.equal(g.rushTricks,1)
 g.time+=1;g.award('second trick',300,'Clean',true);const old=g.bank;g.challengeStep(1/120);assert.equal(g.challengeWins,1);assert(g.bank>=old+850)
})
test('five-star squad remains bounded and shares road collision volumes across varied seeds',async()=>{
 const fs=await import('node:fs'),source=fs.readFileSync('src/main.js','utf8')
 for(const seed of [1,3,5,3101]){
  const g=new Ride(seed,'escape');g.pursuit.time=240;g.pursuit.grace=30
  const drive=new Function('game',source.slice(source.indexOf('function playDemo()'),source.indexOf('function loop(now)'))+';return playDemo')(g)
  let seen=0
  for(let i=0;i<6000&&!g.pursuit.caught;i++){
   drive();g.step(1/120);const p=g.pursuit;seen=Math.max(seen,1+p.wings.length)
   assert(p.wings.length<=3)
   if(!p.respite)for(const unit of [p,...p.wings]){
    assert(Number.isFinite(unit.z)&&unit.z<=g.z)
    assert(g.patrolClear(unit,unit.z,unit.x),JSON.stringify({seed,i,unit,first:g.z}))
   }
  }
  assert.equal(seen,4)
 }
})
test('natural 92 second run progresses to three stars, crosses seeded vehicle events and remains playable',async()=>{
 const fs=await import('node:fs'),s=fs.readFileSync('src/main.js','utf8'),g=new Ride(3101,'escape')
 const drive=new Function('game',s.slice(s.indexOf('function playDemo()'),s.indexOf('function loop(now)'))+';return playDemo')(g)
 const kinds=new Set()
 for(let i=0;i<11040&&!g.pursuit.caught;i++){drive();g.step(1/120);for(const o of g.obstacles)if(o.variant&&o.resolved&&!o.hit)kinds.add(o.variant)}
 assert(g.pursuit.stars===3&&g.pursuit.maxTeam===3&&!g.pursuit.caught&&g.z>2200)
 assert.deepEqual([...kinds].sort(),['tram','van']);assert(g.obstacleHits===0&&g.falls===0)
 console.log({meters:g.z,team:g.pursuit.maxTeam,escapes:g.pursuit.escapes,deployments:g.pursuit.deployments,obstacles:g.obstacleHits})
})
