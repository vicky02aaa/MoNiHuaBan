import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride,difficultyProfiles} from '../src/ride.js'
import {makeTourRoute,tourRegions} from '../src/tour/route.js'
import {tourFeatures,tourBounds,makeTourBlock,validTourBlock,tourFeaturePose,makeTourObstacle} from '../src/tour/obstacles.js'
import {tourProp} from '../src/tour/props.js'

const all=Object.values(tourFeatures).flat()
const tick=(g,n=1)=>{for(let i=0;i<n;i++)g.step(1/120)}
function isolated(spec,mode='free',z=15,v=24){
 const g=new Ride(3101,mode,'standard','summit')
 g.obstacles=[makeTourObstacle(spec,z,0,3,1,'summit')]
 g.boostPads=[];g.pickups=[];g.press('w');g.v=v
 return g
}
test('all 100 biome fixtures have a physical model and unique geometry, response or motion',()=>{
 assert.equal(new Set(all.map(o=>o.label)).size,100)
 assert.equal(new Set(all.map(o=>[o.model,o.kind,o.motion].join(':'))).size,100)
 for(const spec of all){
  const {body,frame}=tourProp(spec)
  assert(body.indices.length&&body.pos.every(Number.isFinite),spec.label)
  if(spec.kind==='duck')assert(frame.indices.length&&frame.pos.every(Number.isFinite))
  const o=makeTourObstacle(spec,0,0,171,0,'test'),bb=tourBounds(o)
  for(let i=0;i<200;i++){
   const p=tourFeaturePose(o,i*.05,i-78)
   assert(p.x-o.w>=bb.left-.01&&p.x+o.w<=bb.right+.01)
   assert(p.z-o.depth>=bb.from-.01&&p.z+o.depth<=bb.to+.01)
   assert(p.h>p.bottom)
   if(spec.kind==='duck')assert(p.bottom>1.02)
  }
 }
})
test('seed, traffic sweep, matched difficulty, both bypasses and 100 km of longitudinal spacing',()=>{
 for(const seed of [0,1,17,3101,4294967295]){
  const r=makeTourRoute(seed)
  for(const profile of Object.values(difficultyProfiles))for(const level of [-1,0,1]){
   const seen=new Set()
   let last=-Infinity,exit=-Infinity
   for(let n=0;n<625;n++){
    const gates=makeTourBlock(r,n,profile,level)
    assert(gates.length&&validTourBlock(gates,profile))
    for(const o of gates){
     assert(o.homeZ-last>=profile.spacing)
     const b=tourBounds(o)
     assert(b.from-exit>=21)
     assert(b.left> -3.24&&b.right<3.24)
     last=o.homeZ;exit=b.to
     seen.add(o.spec.label)
    }
   }
   assert.equal(seen.size,100)
  }
 }
})
test('tour interaction range is swept at high speed, duck and jump respect the body profile',()=>{
 for(const v of [14,22,32]){
  for(const [i,key] of [[0,' '],[1,'c']]){
   const a=isolated(tourFeatures.summit[i],'escape',v*.44,v)
   const b=isolated(tourFeatures.summit[i],'escape',v*.44,v)
   a.press(key);tick(a,100);tick(b,100)
   assert.equal(a.obstacleHits,0)
   assert.equal(a.avoided,1)
   assert.equal(b.obstacleHits,1)
   assert.equal(b.pursuit.strikes,1)
  }
 }
})
test('smashing a panel produces temporary debris only once, shields block a separate impact',()=>{
 const g=isolated(tourFeatures.summit[3])
 tick(g,96)
 assert.equal(g.tour.breaks,1);assert.equal(g.tour.debris.length,1)
 assert.equal(g.obstacleHits,0)
 tick(g,180)
 assert.equal(g.tour.debris.length,0)
 const b=isolated(tourFeatures.summit[0],'escape')
 b.skill.energy=50;b.press('r');tick(b,105)
 assert.equal(b.obstacleHits,0);assert.equal(b.skill.blocks,1)
 assert.equal(b.pursuit.strikes,0)
})
test('every sprung surface and jump lip actually launches a rolling rider at the marked position',()=>{
 for(const spec of all.filter(s=>s.kind==='ramp'||s.kind==='spring')){
  const g=isolated(spec)
  tick(g,132)
  assert.equal(g.tour.springs,1,spec.label)
  assert(g.air&&g.y>.4,spec.label)
  assert.equal(g.obstacleHits,0)
  tick(g,220)
  assert(!g.air&&g.y===0,spec.label)
 }
})
test('a moving roof supports a landing and an ollie inherits forward momentum',()=>{
 const g=isolated(tourFeatures.port[2],'free',25,20)
 const deck=g.obstacles[0]
 let contact=false
 for(let i=0;i<230;i++){
  if(g.z>3&&!g.air&&!contact)g.press(' ')
  tick(g)
  if(g.tour.boarded){
   contact=true
   assert(Math.abs(g.y-deck.h)<.01)
   assert(deck.vz>0)
   g.release(' ')
   const v=g.v
   g.press(' ')
   assert(g.air&&g.v>v&&g.tour.airDeck===deck)
   break
  }
 }
 assert(contact)
 assert.equal(g.obstacleHits,0)
})
test('route material changes steering recovery without changing the selected difficulty',()=>{
 const speeds=[]
 for(const id of ['resort','rain','avenue','park']){
  const g=new Ride(3101,'escape','standard',id)
  g.press('d');tick(g,9)
  speeds.push(g.turn)
  assert.equal(g.difficulty,'standard')
 }
 assert(speeds.every((v,i)=>i===0||v>speeds[i-1]))
})

test('a timed pop clears each moving roof and the ready cue rejects a departing target',()=>{
 for(const spec of all.filter(s=>s.kind==='deck')){
  for(const v of [10,16,22,30]){
   const g=isolated(spec,'free',39,v),o=g.obstacles[0]
   let frames=0
   for(let i=0;i<600&&g.z<51;i++){
    if(!g.keys.has(' ')&&g.tour.deckImpulse(g,o)&&++frames===13)g.press(' ')
    tick(g)
    if(g.tour.boarded)break
   }
   if(spec.motion==='sweep'&&v===16){
    assert(!g.keys.has(' '),'No safe landing, advise a bypass')
    continue
   }
   assert.equal(g.tour.boarded,o,spec.label+' speed '+v)
   assert.equal(g.tour.collisions,0)
  }
 }
})
test('yielding riders choose the opposite shoulder and leave both escape paths clear',()=>{
 const spec=tourFeatures.blossom[2]
 for(const side of [-1,1]){
  const g=isolated(spec),o=g.obstacles[0]
  g.x=side*.75;tick(g,50)
  assert.equal(o.yieldSide,-side)
  assert(Math.abs(o.x-g.x)>o.w+.32)
  assert(Math.abs(o.x)+o.w<3.24)
  assert.equal(g.tour.collisions,0)
 }
})

