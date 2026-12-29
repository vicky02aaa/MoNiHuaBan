import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride,difficultyProfiles} from '../src/ride.js'
import {tourDemoStep} from '../src/tour/showcase.js'

// This is an input driver, never a simulation override. The free and escape
// runs exercise the same routes. Escape adds pursuit, grants and hit rules.
for(const d of Object.keys(difficultyProfiles)){
 const long=process.env.LONG==='1',metres=long?32000:820
 test('continuous '+d+' pursuit, steering through '+metres+' m of the tour',()=>{
  const g=new Ride(3101,'escape',d,'summit')
  const seen=new Set(),incidents=new Set(),score=new Set()
  let peak=0,obstacles=0,pickups=0,pads=0,draws=0
  const dt=1/120
  while(g.z<metres&&draws<metres*17){
   tourDemoStep(g);g.step(dt);draws++
   const s=g.tour
   if(s.stage.active)incidents.add(s.stage.active.spec.name)
   if(s.lines.finished>=0)score.add(s.lines.finished%50)
   if(draws%60===0){
    seen.add(g.route.regionAt(g.z).id)
    assert.equal(g.difficultyProfile,difficultyProfiles[d])
    assert([g.v,g.x,g.y,g.z,g.pursuit.nearest,g.skill.energy].every(Number.isFinite))
    assert(g.skill.energy>=0&&g.skill.energy<=100)
    assert(!g.pursuit.caught)
    peak=Math.max(peak,g.v)
    obstacles=Math.max(obstacles,g.obstacles.length)
    pickups=Math.max(pickups,g.pickups.length)
    pads=Math.max(pads,g.boostPads.length)
   }
  }
  assert(g.z>=metres&&g.time>40)
  assert(obstacles<=16&&pickups<=10&&pads<=10)
  assert.equal(g.obstacleHits,0)
  if(long){
   assert.equal(seen.size,25)
   assert.equal(incidents.size,50)
   assert.equal(score.size,50)
   assert.equal(g.tour.slalom.wins,50)
   assert.equal(g.tour.stage.completed,50)
   assert.equal(g.tour.lines.wins,100)
   assert(g.pursuit.escapes>0)
  }
  console.log({d,draws,seconds:g.time,z:g.z,obstacles,pickups,pads,peak,events:incidents.size,
   escapes:g.pursuit.escapes,contacts:g.obstacleHits})
 })
}
