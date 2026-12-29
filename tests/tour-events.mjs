import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride,difficultyProfiles} from '../src/ride.js'
import {makeTourRoute,tourRegions,tourLap} from '../src/tour/route.js'
import {tourBounds,tourFeaturePose,validTourBlock,makeTourBlock} from '../src/tour/obstacles.js'
import {tourIncidents,makeTourIncident,incidentHeight} from '../src/tour/incidents.js'

test('two distinct events per district rotate over laps, keep full cue range and fit all difficulty profiles',()=>{
 const all=Object.values(tourIncidents).flat()
 assert.equal(new Set(all.map(e=>e.name)).size,50)
 assert.equal(new Set(all.map(e=>e.field+e.beats.map(o=>o.model).join('.'))).size,50)
 for(const seed of [0,1,31,3101,0xffffffff]){
  const r=makeTourRoute(seed),seen=new Set()
  for(const profile of Object.values(difficultyProfiles))for(const level of [-1,0,1]){
   let last=-Infinity,exit=-Infinity
   for(let n=0;n<625;n++){
    const e=n%4===3?makeTourIncident(r,n,profile,level):null
    const gates=e?.gates??makeTourBlock(r,n,profile,level)
    if(n%4===3){
     assert(e)
     assert(e.radius>5)
     assert(e.first-e.start+52>=82)
     seen.add(e.spec.name)
     if(n<203)for(const o of gates){
      const b=tourBounds(o)
      for(let i=0;i<=40;i++){
       const p=tourFeaturePose(o,i*.093,o.homeZ-100+i*3)
       assert(p.x-o.w>=b.left-.01&&p.x+o.w<=b.right+.01)
       assert(p.z-o.depth>=b.from-.01&&p.z+o.depth<=b.to+.01)
       assert(p.h>p.bottom)
      }
     }
    }
    assert(validTourBlock(gates,profile))
    for(const o of gates){
     const b=tourBounds(o)
     assert(o.homeZ-last>=profile.spacing)
     assert(b.from-exit>=21)
     assert(Math.max(Math.abs(b.left),Math.abs(b.right))<=3.24)
     last=o.homeZ;exit=b.to
    }
   }
  }
  assert.equal(seen.size,50)
 }
})
test('all 50 set pieces have two clear lines, change phase and pay out once, even at speed',()=>{
 const scenes=new Set()
 for(const a of tourRegions)for(const lap of [0,1])for(const x of [-3.73,3.73]){
  const g=new Ride(3101,'free','standard',a.id)
  const start=a.start+tourLap*lap
  g.z=g.distance=start+358;g.v=25;g.x=x;g.press('w')
  const phases=new Set(),stage=g.tour.stage
  for(let j=0;j<4900&&g.z<start+667;j++){
   g.step(1/120)
   if(stage.active){phases.add(stage.active.phase);scenes.add(stage.active.spec.name)}
   assert.equal(g.y,0)
   assert.equal(g.x,x)
  }
  assert.equal(stage.notice,1)
  assert.equal(stage.completed,1)
  assert.equal(stage.broken,0)
  assert.equal(g.crisisWins,1)
  assert.equal(g.obstacleHits,0)
  assert(g.bank>=500)
  assert.deepEqual([...phases],[0,1,2,3])
 }
 assert.equal(scenes.size,50)
})
test('heaving pavement has a physical surface which follows the same clock and freezes while paused',()=>{
 const g=new Ride(3101,'free','standard','summit')
 const n=[3,103].find(n=>makeTourIncident(g.route,n,g.difficultyProfile).spec.field==='heave')
 const event=makeTourIncident(g.route,n,g.difficultyProfile)
 g.z=g.distance=event.middle-7;g.v=14;g.x=.5;g.press('w')
 for(let i=0;i<56;i++){
  g.step(1/120)
  const expected=incidentHeight(event,g.z,g.x,g.time)
  assert(Math.abs(expected-g.y)<.001)
 }
 assert(g.y>.2)
 const state=JSON.stringify([g.y,g.time,g.tour.stage.active.timer])
 g.pause()
 for(let i=0;i<120;i++)g.step(1/120)
 assert.equal(JSON.stringify([g.y,g.time,g.tour.stage.active.timer]),state)
})
test('a failed incident never grants its clean reward and only unloaded blocks adapt',()=>{
 for(const d of Object.keys(difficultyProfiles)){
  const g=new Ride(3101,'escape',d,'summit'),s=g.tour
  const prior=g.obstacles.slice()
  g.z=125;g.v=23;s.streak=9;s.stream(g)
  const second=prior.filter(o=>o.homeZ>=160)
  for(const o of second)assert(g.obstacles.includes(o))
  g.z=295;s.stream(g)
  assert.equal(s.level,1)
  const e=s.stage.queue[0]
  assert(e.gates.length<=g.difficultyProfile.maxObstacles)
  g.z=e.start-22;s.stage.prepare(g,1/120,s)
  s.strike(g,e.gates[0]);assert.equal(g.pursuit.strikes,1)
  assert.equal(g.pursuit.warning,g.difficultyProfile.warning)
  g.z=e.end;s.stage.resolve(g)
  assert.equal(s.stage.broken,1)
  assert.equal(g.crisisWins,0)
  g.z=436;s.stream(g)
  assert.equal(s.level,-1)
  assert.equal(g.difficulty,d)
  assert.equal(g.speedCeiling(),Math.max(g.difficultyProfile.cap,g.v))
 }
})

