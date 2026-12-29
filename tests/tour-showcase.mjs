import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
import {tourDemoStep} from '../src/tour/showcase.js'
import {createJourney} from '../src/journey.js'

test('spectator inputs cover 50 lines, both variants of every incident and a half hour of 120 Hz play',()=>{
 const g=new Ride(3101,'free','standard','summit')
 const j=createJourney(),seen=new Set(),entered=new Set()
 j.begin(g)
 const dt=1/120,steps=process.env.LONG==='1'?240000:216001
 let last=0,maxObstacles=0,maxSpots=0,highest=0
 for(let i=0;i<steps;i++){
  tourDemoStep(g);g.step(dt)
  if(i%4===0)j.observe(g)
  if(i===42100){
   g.pause()
   const before=JSON.stringify([g.x,g.y,g.z,g.time,g.tour.stage.active?.timer])
   for(let n=0;n<120;n++){tourDemoStep(g);g.step(dt)}
   assert.equal(JSON.stringify([g.x,g.y,g.z,g.time,g.tour.stage.active?.timer]),before)
   g.press('escape')
  }
  if(g.grind)seen.add(g.grind.type)
  if(g.action)seen.add(g.action.type)
  if(g.tour.stage.active)entered.add(g.tour.stage.active.spec.name)
  if(i%120===119){
   assert(Number.isFinite(g.x+g.y+g.v+g.vy+g.total))
   assert(g.z-last>1)
   last=g.z
  }
  maxObstacles=Math.max(maxObstacles,g.obstacles.length)
  maxSpots=Math.max(maxSpots,g.spots.length)
  highest=Math.max(highest,g.v)
 }
 assert.equal(entered.size,50)
 assert(g.z>=32000);assert(g.time>=1800)
 assert(maxObstacles<16&&maxSpots<32)
 assert.deepEqual(j.profile.atlas,Array(25).fill(63))
 assert(g.tour.lines.wins>=100&&g.tour.stage.completed>=50&&g.tour.slalom.wins>=50)
 assert(g.tour.deckCount>=12)
 for(const move of ['wall','rail','heel','varial','grab','shove'])assert(seen.has(move),move)
 console.log({steps,seconds:g.time,distance:g.z,velocity:highest,maxObstacles,maxSpots,
  lines:g.tour.lines.wins,events:g.tour.stage.completed,slalom:g.tour.slalom.wins,decks:g.tour.deckCount,contacts:g.obstacleHits})
})
