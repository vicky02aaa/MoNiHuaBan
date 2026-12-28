import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createJourney,journeyKey,journeyStyles} from '../src/journey.js'
import {Ride,crisisPlan,makeObstacles,validateObstacleMatrix} from '../src/ride.js'
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}}
test('career rewards actual distance, persists and never grants a duplicate mission reward',()=>{
 const s=memory(),j=createJourney(s),g=new Ride(3101);g.press('w');j.begin(g);g.distance=100;g.time=10
 assert(j.observe(g));assert.equal(j.profile.completed,1);assert.equal(j.level,2);assert(j.select('mint'));assert(!j.select('night'));j.observe(g);assert.equal(j.profile.completed,1)
 j.save();const k=createJourney(s);assert.equal(k.profile.stats.distance,100);assert.equal(k.style.id,'mint');assert.equal(k.mission('free').kind,'tricks');assert.equal(k.level,2)
})
test('practice and pause cannot accrue career; resetting a ride does not double count mileage',()=>{
 const j=createJourney(memory()),g=new Ride(3101);g.press('w');j.begin(g);g.distance=80;g.time=5;j.observe(g,false);assert.equal(j.profile.stats.distance,0)
 g.paused=true;g.distance=90;j.observe(g);assert.equal(j.profile.stats.distance,0);g.paused=false;g.distance=100;j.observe(g);assert.equal(j.profile.stats.distance,10)
 const n=new Ride(3101);n.press('w');j.begin(n);n.distance=20;n.time=2;j.observe(n);assert.equal(j.profile.stats.distance,30)
})
test('malformed career storage and locked cosmetics fall back safely; old keys remain untouched',()=>{
 const s=memory();s.setItem('shiomi.endless.best','123');s.setItem(journeyKey,JSON.stringify({xp:-20,style:'night',stats:{distance:'bad'},tasks:{free:{index:-2,progress:999}}}));const j=createJourney(s);assert.equal(j.level,1);assert.equal(j.style.id,'classic');assert.equal(j.profile.stats.distance,0);assert.equal(j.mission('free').goal,100);j.select('classic');assert.equal(s.getItem('shiomi.endless.best'),'123');assert.equal(journeyStyles.length,4)
})
test('only clean completed tricks increment the career counter and progression does not modify movement',()=>{
 const g=new Ride(3101);g.press('w');g.award('翻板',200,'Clean');g.award('抓板',200,'Sketchy');g.award('闪避',100,'Perfect',false,'dodge');assert.equal(g.journeyTricks,1)
 const j=createJourney(memory());j.begin(g);g.distance=100;g.time=10;const v=g.v,cap=g.speedCeiling();j.observe(g);j.select('mint');assert.equal(g.v,v);assert.equal(g.speedCeiling(),cap)
})
test('later mountain sections have optional seeded rail variants and new events reuse collision-safe matrices',()=>{
 let extra=0,events=new Set()
 for(let seed=0;seed<16;seed++){
  const r=new Ride(seed).route,first=r.section(18),later=r.section(50)
  assert.equal(first.spots.length,1);assert.deepEqual(later,r.section(50))
  if(later.spots.length===2){extra++;const [a,b]=later.spots;assert(b.z>a.z+a.len);assert(b.z+b.len<51*80);assert(b.x<0&&later.cars[0].x>0)}
  for(let block=16;block<55;block++){const gates=makeObstacles(r,block,'standard'),p=crisisPlan(r,block,'standard',gates);if(p){events.add(p.kind);assert(validateObstacleMatrix(r,gates))}}
 }
 assert(extra>0&&extra<16);assert(events.has('festival')&&events.has('detour'))
})
test('the later-lap offset rail is physically reachable by an ordinary held-F transfer',()=>{
 const g=new Ride(1);Object.assign(g,{z:4020,x:-3.45,v:15,distance:4020,manualLine:true});g.stream();g.idx=g.spots.findIndex(s=>s.z>g.z)
 g.press('w');g.press(' ');g.release(' ');g.press('g');for(let i=0;i<250&&!g.grind;i++)g.step(1/120)
 assert.equal(g.grind?.name,'山脊长杆');while(g.z<4047&&g.grind)g.step(1/120);g.press(' ');g.release(' ')
 for(let i=0;i<250&&!g.grind;i++)g.step(1/120)
 assert.equal(g.grind?.name,'山脊接力滑杆');assert.equal(g.falls,0)
})
