import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,crisisPlan,makeObstacles,validateObstacleMatrix,pickupSpecs} from '../src/ride.js'
import {newPractice} from '../src/menu.js'
test('seeded crises retain existing validated obstacle volumes and difficulty spacing',()=>{
 const tally={}
 for(const difficulty of ['relaxed','standard','extreme']){
  let n=0
  for(let seed=0;seed<10;seed++){const g=new Ride(seed,'escape',difficulty)
   for(let b=2;b<55;b++){const gates=makeObstacles(g.route,b,difficulty),p=crisisPlan(g.route,b,difficulty,gates)
    assert.deepEqual(p,crisisPlan(g.route,b,difficulty,gates))
    if(!p)continue;n++;assert(gates.length>=2);assert(validateObstacleMatrix(g.route,gates));assert.equal(p.count,gates.length);assert(pickupSpecs[p.reward]);assert(p.duration>0)
   }
  }
  tally[difficulty]=n
 }
 assert(tally.relaxed<tally.standard&&tally.standard<tally.extreme,JSON.stringify(tally))
})
test('event is optional; clean completion rewards only once, expiry and skipped gates never punish pursuit',()=>{
 const g=newPractice('crisis');g.crisisStep(.1);assert.equal(g.crisis.id,4)
 const gates=g.obstacles.filter(o=>o.crisis===4);assert.equal(gates.length,3)
 for(const o of gates){o.resolved=true;o.crisisClean=true}
 g.crisisStep(.1);assert.equal(g.crisisWins,1);assert.equal(g.bank,1200);assert.equal(g.items.byKind.prism,1)
 g.crisisStep(.1);assert.equal(g.crisisWins,1)
 const fail=newPractice('crisis');fail.crisisStep(.1);fail.crisis.left=.01;fail.crisisStep(.02);assert.equal(fail.crisisResult.won,false);assert.equal(fail.pursuit.strikes,0)
 const bypass=newPractice('crisis');bypass.crisisStep(.1);bypass.obstacles.find(o=>o.crisis===4).resolved=true;bypass.crisisStep(.1);assert.equal(bypass.crisisResult.won,false);assert.equal(bypass.pursuit.strikes,0)
})
test('old gate evidence survives streaming until completion, no unbounded active set',()=>{
 const g=newPractice('crisis');g.crisisStep(.1);const gate=g.obstacles.find(o=>o.crisis===4);gate.resolved=gate.crisisClean=true
 g.z=gate.z+60;g.obstacleStream();assert(g.obstacles.includes(gate));g.crisisStep(.1);assert.equal(g.crisis.progress,1)
 g.crisis.left=0;g.crisisStep(.01);g.obstacleStream();assert(!g.obstacles.includes(gate))
})
test('free riding never activates events',()=>{const g=new Ride(3101);g.z=680;g.obstacleStream();g.crisisStep(.1);assert.equal(g.crises.length,0);assert.equal(g.crisis,null)})
