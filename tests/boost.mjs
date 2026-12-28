import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,makeBoostPads,makeObstacles} from '../src/ride.js'
const at=(z=0,x=0)=>{const g=new Ride(3101,'escape');Object.assign(g,{z,x,manualLine:true,v:18});g.pursuit.grace=100;g.pursuit.z=z-10;g.press('w');return g}
const before=g=>({z:g.z,x:g.x,y:g.y,coast:g.coast,air:g.air,grind:g.grind,loop:g.loop})
const step=(g,seconds)=>{for(let i=0;i<seconds*120;i++)g.step(1/120)}
test('boost lanes are deterministic, plentiful, bounded and away from obstacles',()=>{
 for(const seed of [1,3101,87654]){
 const g=new Ride(seed,'escape');let count=0
 for(let b=0;b<300;b++){
  const pads=makeBoostPads(g.route,b);assert.deepEqual(pads,makeBoostPads(g.route,b));count+=pads.length
  for(const p of pads){assert(p.len>=4&&p.w>=.9);for(const o of makeObstacles(g.route,b))assert(o.z<p.z-7||o.z>p.z+p.len+17)}
  g.z=b*160;g.boostStream();assert(g.boostPads.length<=12)
 }
 assert(count>=210,count)
 }
})
test('grounded contact activates once; airborne, alternate route and braking never activate',()=>{
 const p=makeBoostPads(at().route,0)[0],g=at(p.z-.5,p.x),old=before(g)
 g.z=p.z+.5;g.boostStep(1/120,old);assert.equal(g.roadBoost.hits,1)
 g.boostStep(1/120,old);assert.equal(g.roadBoost.hits,1)
 for(const mode of ['air','coast','brake','outside']){
 const q=at(p.z-.5,p.x);if(mode==='air'){q.air=true;q.y=1}
 if(mode==='coast')q.coast=true;if(mode==='brake')q.press('s');if(mode==='outside')q.x=3.5;
 const b=before(q);q.z=p.z+.5;q.boostStep(1/120,b);assert.equal(q.roadBoost.hits,0,mode)
 }
})
test('road acceleration gradually rises, keeps brakes and air effective and does not stack with wind or dash',()=>{
 const g=at(99);g.roadBoost.left=2.8;step(g,.5);assert(g.v>18&&g.v<=30)
 const v=g.v;g.press('s');step(g,.3);assert(g.v<v)
 const h=at(99);h.roadBoost.left=2.8;h.items.buff.wind=5;h.skill.energy=100;h.useSkill('dash');step(h,.5);assert(h.v<=32)
 const a=at(99);a.roadBoost.left=2.8;a.press(' ');const u=a.v;step(a,.15);assert(Math.abs(a.v-u)<1)
})
test('two separate boost pads chain; timed event rewards once; pause and reset',()=>{
 const g=at(),[p,q]=makeBoostPads(g.route,0);g.activateBoost(p);assert.equal(g.roadBoost.hits,1)
 g.activateBoost(q);assert.equal(g.roadBoost.chain,2);assert(g.bank>=150)
 g.challenge={kind:'boost',left:8,goal:2,startBoost:g.roadBoost.hits-2,startDodge:0,lead:0}
 g.challengeStep(1/120);assert.equal(g.challenge,null);assert(g.challengeWins===1)
 const bank=g.bank;g.challengeStep(1/120);assert.equal(g.bank,bank)
 g.pause();const left=g.roadBoost.left;step(g,1);assert.equal(g.roadBoost.left,left)
 g.press('backspace');assert.equal(g.roadBoost.hits,0)
})
test('random challenges use available real route opportunities; expired challenges are optional',()=>{
 const kinds=new Set()
 for(let seed=0;seed<25;seed++){
  const g=new Ride(seed,'escape')
  for(let block=1;block<14;block++){
   g.z=block*160+10;g.boostStream();g.obstacles=makeObstacles(g.route,block);g.challenge=null;g.challengeStep(1/120)
   if(g.challenge){kinds.add(g.challenge.kind);const c=g.challenge;const bank=g.bank;c.left=.001;g.challengeStep(.01);assert.equal(g.challenge,null);assert.equal(g.bank,bank);assert.equal(g.challengeResult.won,false)}
  }
 }
 assert.deepEqual([...kinds].sort(),['boost','chase','dodge','stunt'])
 const g=new Ride(3101,'free');g.press('w');step(g,20);assert(!g.boostPads.length&&!g.challenge)
})
test('62-second actual demo visits boost lanes and rewards while surviving pursuit',async()=>{
 const fs=await import('node:fs'),s=fs.readFileSync('src/main.js','utf8'),g=new Ride(3101,'escape')
 const drive=new Function('game',s.slice(s.indexOf('function playDemo()'),s.indexOf('function loop(now)'))+';return playDemo')(g)
 let peak=0
 for(let i=0;i<7440;i++){drive();g.step(1/120);peak=Math.max(g.v,peak)}
 console.log({distance:g.z,boosts:g.roadBoost.hits,challenges:g.challengeWins,peak:peak*3.6,avoided:g.avoided,hits:g.obstacleHits,strikes:g.pursuit.strikes})
 assert(g.roadBoost.hits>=6&&g.challengeWins>=2&&g.avoided>=8&&!g.pursuit.caught&&g.obstacleHits<2&&peak>28)
})
