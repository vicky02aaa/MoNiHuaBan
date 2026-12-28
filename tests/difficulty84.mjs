import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,makeObstacles,validateObstacleMatrix} from '../src/ride.js'
import {newPractice} from '../src/menu.js'
test('three selected escape difficulties have distinct initial motion and safe fallback',()=>{
 const games=['relaxed','standard','extreme'].map(k=>new Ride(3101,'escape',k))
 assert.deepEqual(games.map(g=>g.difficulty),['relaxed','standard','extreme'])
 assert.deepEqual(games.map(g=>g.v),[11,13.5,16])
 assert.equal(new Ride(3101,'escape','invalid').difficulty,'standard')
 assert.equal(new Ride(3101,'free','extreme').difficulty,'standard')
})
test('procedural obstacle density differs by difficulty while retaining bypasses',()=>{
 let totals=[0,0,0],four=0
 const modes=['relaxed','standard','extreme']
 for(const seed of [1,2,17,3101]){const r=new Ride(seed).route
 for(let b=1;b<=160;b++)for(let i=0;i<3;i++){
 const cells=makeObstacles(r,b,modes[i]);totals[i]+=cells.length
 assert(validateObstacleMatrix(r,cells));assert.deepEqual(cells,makeObstacles(r,b,modes[i]))
 if(i===0){assert(cells.length<=2);if(cells.length===2)assert(cells[1].z-cells[0].z>=46)}
 if(i===2&&cells.length===4)four++
 }}
 assert(totals[0]<totals[1]*.75&&totals[2]>totals[1]&&four>0,JSON.stringify({totals,four}))
})
test('runtime stream uses selected difficulty while preserving marine shortcuts',()=>{
 for(const k of ['relaxed','standard','extreme']){const g=new Ride(3101,'escape',k);g.z=640;g.obstacleStream()
 assert.deepEqual(g.obstacles.filter(o=>o.matrix===4).map(o=>o.form),makeObstacles(g.route,4,k).map(o=>o.form))
 assert(g.obstacles.some(o=>o.coast&&o.z>800))}
})
test('two consecutive errors are required and recovery window scales across difficulties',()=>{
 for(const [mode,seconds] of [['relaxed',5],['standard',8],['extreme',12]]){
 const g=new Ride(3101,'escape',mode);g.mistake('test',true);assert.equal(g.pursuit.warning,seconds);assert(!g.pursuit.caught);g.mistake('test2',true);assert(g.pursuit.caught)
 const h=new Ride(3101,'escape',mode);h.mistake('test',true);h.chase(seconds+.01);assert.equal(h.pursuit.strikes,0);assert(!h.pursuit.caught)
 }
})
test('difficulty survives replay and changes physical cruising cap, practice remains standard',()=>{
 for(const [mode,cap] of [['relaxed',21],['standard',24],['extreme',27]]){
 const g=new Ride(3101,'escape',mode);assert.equal(g.speedCeiling(),cap);g.press('backspace');assert.equal(g.difficulty,mode);assert.equal(g.speedCeiling(),cap)
 }
 assert.equal(newPractice('matrix').difficulty,'standard')
})
test('pursuer speed is distinct without automatic capture on proximity',()=>{
 const speeds=['relaxed','standard','extreme'].map(k=>{const g=new Ride(3101,'escape',k);g.pursuit.grace=0;g.pursuit.z=-10;g.pursuit.v=10;g.chase(.15);assert(!g.pursuit.caught);return g.pursuit.v})
 assert(speeds[0]<speeds[1]&&speeds[1]<speeds[2],JSON.stringify(speeds))
})
