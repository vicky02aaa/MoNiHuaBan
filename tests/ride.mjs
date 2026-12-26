import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,spots,cars} from '../src/ride.js'
const run=(g,n)=>{for(let i=0;i<n;i++)g.step(1/120)}
const ride=()=>{const g=new Ride();g.press('w');return g}
test('start and brake',()=>{
 const g=ride();run(g,90);assert(g.v>4);g.release('w');g.press('s');run(g,120);assert(g.v<1)
})
test('immediate variable jump, no extra air jump and late flip recovery',()=>{
 const jump=n=>{
  const g=ride();g.z=42;g.press(' ');assert(g.air&&g.vy>0)
  run(g,n);g.release(' ');let v=g.vy;g.press(' ');g.release(' ');assert.equal(g.vy,v)
  run(g,38-n);return g
 }
 const g=jump(30);assert(g.y>jump(2).y+.35)
 g.press('d');run(g,16);assert(g.turn>.18);g.release('d')
 run(g,51);assert(g.air);g.press('j');run(g,50);assert(!g.air&&!g.action&&g.v>0&&g.falls===0)
})
test('pause clears inputs; retry',()=>{
 const g=ride();run(g,10);g.press('a');g.press('escape');const z=g.z;run(g,200);assert.equal(g.z,z);assert.equal(g.keys.size,0)
 g.press('escape');g.press('backspace');assert.equal(g.z,0)
})
test('parked vehicle keeps points, momentum and control',()=>{
 const g=ride();g.z=cars[0].z-2;g.x=cars[0].x;g.v=16;g.bank=80;g.combo=460;run(g,9);assert.equal(g.falls,0);assert.equal(g.total,540);assert(g.keys.has('w'));run(g,130);assert(g.z>cars[0].z)
})
test('assist never triggers an action at wrong speed or off line',()=>{
 const g=ride(),s=spots.find(q=>q.min);g.idx=spots.indexOf(s);g.z=s.z-1;g.x=s.x;g.v=s.min-1;assert(!g.prompt());g.v=18;g.x=s.x+4;assert(!g.prompt());g.x=s.x;assert.equal(g.prompt().name,s.name)
})
test('all challenges reachable in a full run with no steering',()=>{
 const g=ride();let successes=0
 for(let i=0;i<120*65&&g.z<640;i++){
  const q=g.prompt()
  if(q&&q.delta<.045){for(const k of q.key)g.press(k);for(const k of q.key)g.release(k);successes++}
  run(g,1)
 }
 assert.equal(g.falls,0);assert(g.z>=640);assert.equal(g.hit,spots.length);assert(successes>=spots.length);assert(g.bank>30000)
})
test('timing classes, manual air movement and assisted riding without tricks',()=>{
 for(const [offset,grade] of [[.05,'Perfect'],[.14,'Clean'],[.26,'Sketchy']]){
  const g=ride();g.idx=1;g.v=16;g.z=65-16*offset;g.press('k');assert.equal(g.grade,grade)
 }
 const g=ride();g.z=51;g.press(' ');g.release(' ');g.press('j');g.press('k');assert.equal(g.action.type,'spin')
 const r=ride();run(r,120*55);assert(r.z>950);assert.equal(r.hit,0)
})
test('missed ledges do not send the skater through solid geometry',()=>{
 const g=ride(),s=spots.find(s=>s.type==='ledge');g.idx=spots.indexOf(s);g.z=s.z-6;g.x=s.x;g.v=19
 run(g,43);assert(g.z>s.z);assert(Math.abs(g.x-s.x)>.68)
})
test('full speed shoulder contact keeps movement keys',()=>{
 const g=ride();g.z=42;g.v=22;g.x=4.64;g.turn=.46;g.press('d');run(g,125);assert(g.keys.has('w')&&g.keys.has('d'));assert(g.z>50&&g.x<=4.65)
})
test('spin requires actual horizontal ramp alignment',()=>{
 const g=ride(),s=spots.find(q=>q.type==='spin')
 g.idx=spots.indexOf(s);g.v=18;g.z=s.z-1;g.x=s.x+2
 assert(!g.prompt());g.press('j');g.press('k');assert(!g.action?.q)
})

test('approach a parked car head on without a sideways jump or lost keys',()=>{
 const g=new Ride(3101);g.z=72;g.x=-3.25;g.idx=2;g.v=18;g.manualLine=true;g.press('w')
 g.combo=350;g.chain=3
 for(let i=0;i<160;i++){
  const x=g.x,z=g.z
  g.step(1/120)
  assert(g.z>z&&Math.abs(g.x-x)<.12&&g.keys.has('w'))
  assert(g.combo>=350&&g.chain>=3)
 }
 assert(g.z>90)
})
