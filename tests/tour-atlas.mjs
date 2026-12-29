import test from 'node:test'
import assert from 'node:assert/strict'
import {createJourney,journeyKey} from '../src/journey.js'
import {Ride} from '../src/ride.js'

function memory(value){
 const map=new Map([[journeyKey,JSON.stringify(value)],['shiomi.endless.best','980']])
 return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
}
test('old careers keep their level, equipment, scores and a bounded exploration record',()=>{
 const storage=memory({xp:507,style:'night',atlas:[-1,8,'64',113,63,...Array(200).fill(0)]})
 const j=createJourney(storage)
 assert.equal(j.profile.atlas.length,25)
 assert.deepEqual(j.profile.atlas.slice(0,5),[0,8,0,0,63])
 assert.equal(j.level,6);assert.equal(j.style.id,'night')
 const g=new Ride(3101,'free','standard','summit')
 j.begin(g);g.press('w')
 for(let i=0;i<200;i++)g.step(1/120)
 j.observe(g);assert(j.save())
 const persisted=createJourney(storage)
 assert.equal(persisted.profile.atlas[0],1)
 assert.equal(persisted.profile.atlas[4],63)
 assert.equal(storage.getItem('shiomi.endless.best'),'980')
})
test('both laps and all six marks count just once, practice and pauses never write',()=>{
 const store=memory({xp:88}),j=createJourney(store)
 const g=new Ride(3101,'free','standard','summit'),t=g.tour
 j.begin(g);g.press('w')
 for(let i=0;i<50;i++){
  g.z=g.distance=i*640+618;g.time=i*35+32
  t.lines.finished=2*i+(i<25?0:1)
  t.slalom.last=i*4+1
  t.stage.active={id:i*4+3,settled:true,spec:{index:i<25?1:0}};t.stage.outcome={won:true}
  j.observe(g,false);g.paused=true;j.observe(g);g.paused=false
  j.observe(g);j.observe(g)
 }
 assert(j.save())
 assert.deepEqual(createJourney(store).profile.atlas,Array(25).fill(63))
 const direct=new Ride(3101,'free','standard','market')
 const t2=createJourney()
 t2.begin(direct);direct.press('w');direct.z+=90;direct.distance+=90
 t2.observe(direct,false)
 assert.deepEqual(t2.profile.atlas,Array(25).fill(0))
})
