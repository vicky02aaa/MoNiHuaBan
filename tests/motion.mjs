import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,flipProgress,absorb} from '../src/ride.js'

test('pop before roll, catch before impact, then compress',()=>{
 assert.equal(flipProgress(.09),0)
 assert.equal(flipProgress(.86),1)
 assert.ok(flipProgress(.47)>.4&&flipProgress(.47)<.6)
 assert.ok(absorb(.16,.24)>absorb(.24,.24))
 assert.equal(absorb(0,.24),0)
})
test('protected and low airborne riders stay clear of a bus without repeated penalties',()=>{
 for(const y of [0,.8,2.6,3.2]){
  const g=new Ride(3101)
  const c={id:1,z:101,x:2.27,dir:1,v:8,speed:8,len:3.25,width:.88,kind:'bus'}
  Object.assign(g,{started:true,z:100,x:2.27,v:17,traffic:[c],spawnAt:999,y,air:y>0,protected:.5})
  g.trafficStep(1/120)
  assert.equal(g.v,17)
  if(y<3)assert.ok(Math.abs(c.x-g.x)>1.24)
  else assert.equal(g.x,2.27)
 }
})

test('night replay clears the oncoming sedan while reversing drift',()=>{
 const g=new Ride(3101)
 Object.assign(g,{z:798,distance:798,v:16,idx:11,manualLine:true,spawnAt:844})
 const click=k=>{g.press(k);g.release(k)}
 g.press('w');g.press('shift')
 let state=0,min=Infinity
 for(let frame=0;frame<151&&g.z<=956;frame++){
  for(let i=0;i<8;i++){
   g.step(1/120)
   for(const c of g.traffic)if(c.kind==='sedan'&&Math.abs(g.z-c.z)<c.len+.35&&g.z<870)
    min=Math.min(min,Math.abs(g.x-c.x))
  }
  if(state===0&&g.z>=820){g.press(' ');click('j');state++}
  else if(state===1&&g.action?.t>.42){g.release(' ');click('k');state++}
  else if(state===2&&g.z>851){g.press('d');g.press('k');state++}
  else if(state===3&&g.x>.93){g.release('d');g.press('a');state++}
  else if(state===4&&g.x<-.6){g.release('a');g.release('k');state++}
  else if(state===5&&g.z>=899){g.press(' ');click('j');state++}
  else if(state===6&&g.action?.t>.43){g.release(' ');state++}
 }
 console.log({min,z:g.z,chain:g.bestChain})
 assert.ok(Number.isFinite(min)&&min>=1.399)
 assert.ok(g.z>956&&state===7&&g.bestChain>=3&&!g.falls)
})
