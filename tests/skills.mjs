import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,skillSpecs} from '../src/ride.js'
const at=(z=25,x=0,mode='escape')=>{const g=new Ride(3101,mode);Object.assign(g,{z,x,manualLine:true,v:18});if(g.pursuit){g.pursuit.grace=20;g.pursuit.z=z-8}g.press('w');return g}
const step=(g,s)=>{for(let i=0;i<Math.round(s*120);i++)g.step(1/120)}
test('trick energy rewards quality, varies by chain and prevents repeat farming',()=>{
 const g=at();g.award('翻板',340,'Perfect');assert.equal(g.skill.energy,16)
 g.award('翻板',340,'Perfect');g.award('失败',900,'Sketchy',true);assert.equal(g.skill.energy,16)
 for(let i=0;i<3;i++)g.award('闪避',220,'Clean',false,'dodge')
 assert.equal(g.skill.energy,76);assert.equal(g.skill.dodgeChain,3)
 g.award('闪避',220,'Clean',false,'dodge');assert.equal(g.skill.energy,100)
 g.skillStep(5.001);assert.equal(g.skill.dodgeChain,0)
})
test('dash cost, timer, exclusive activation, pause, and full cooldown',()=>{
 const g=at(25,0,'free');g.skill.energy=100;g.press('f');assert.equal(g.skill.energy,50)
 assert.equal(g.skill.left,skillSpecs.dash.duration);assert(!g.useSkill('shield'))
 g.pause();step(g,1);assert.equal(g.skill.left,4);g.paused=false
 for(let i=0;i<480;i++)g.skillStep(1/120)
 assert.equal(g.skill.active,null);assert.equal(g.skill.cooldown.dash,12)
 assert(!g.useSkill('dash'));g.skillStep(12);assert(g.useSkill('dash'))
 g.press('backspace');assert.deepEqual([g.skill.energy,g.skill.active,g.skill.cooldown.dash],[0,null,0])
})
test('dash accelerates on the road, respects braking and exits without abrupt speed clipping',()=>{
 const g=at(25,0,'free');g.skill.energy=100;g.press('f');step(g,1.5)
 assert(g.v>28&&g.v<=32,g.v);const high=g.v
 g.endSkill();step(g,1/120);assert(g.v>high-1&&g.v<=32,g.v)
 g.skill.cooldown.dash=0;assert(g.useSkill('dash'));g.press('s');step(g,.4);assert(g.v<high)
})
test('shield consumes once on a real obstacle, no farming, and a subsequent collision slows normally',()=>{
 const g=at(32.25);g.skill.energy=40;g.press('r');step(g,.15)
 assert(g.skill.blocks===1&&g.skill.active===null&&g.obstacleHits===0&&g.obstacles[0].hit)
 assert(g.v>15&&g.skill.energy===0&&g.skill.cooldown.shield>9)
 while(g.z<53.3&&!g.pursuit.caught)g.step(1/120)
 step(g,.2);assert(g.obstacleHits===1&&g.skill.blocks===1&&g.skill.energy===0)
})
test('shield expires unconsumed and begins its cooldown; no unlimited protection',()=>{
 const g=at();g.skill.energy=100;assert(g.useSkill('shield'));g.skillStep(5.001)
 assert.equal(g.skill.active,null);assert.equal(g.skill.cooldown.shield,10)
 assert(!g.absorbShield('test'));assert(!g.useSkill('shield'))
 g.skillStep(10);assert(g.useSkill('shield'));assert(g.absorbShield('test'));assert(!g.absorbShield('test'))
})
test('shield intercepts one mistake without counting a strike',()=>{
 const g=at(20);g.skill.energy=40;g.useSkill('shield')
 g.mistake('collision');assert(!g.pursuit.caught&&g.skill.blocks===1&&g.pursuit.strikes===0)
 for(let i=0;i<120;i++)g.chase(1/120,0)
 g.mistake('collision');assert(g.pursuit.strikes===1&&!g.pursuit.caught)
 for(let i=0;i<120;i++)g.chase(1/120,0)
 g.mistake('collision');assert(g.pursuit.caught)
})
