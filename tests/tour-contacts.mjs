import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
import {mixSeed} from '../src/math.js'
import {tourFeatures,makeTourObstacle} from '../src/tour/obstacles.js'

const dt=1/120
test('a late landing slides around a high deck in successive steps and can leave the nose',()=>{
 for(const region of ['rail','reef','towers','metro']){
  for(const approach of [-.16,0,.16]){
   const g=new Ride(3101,'free','standard',region)
   const p=g.route.linesAt(g.z).flatMap(l=>l.parts).find(r=>r.type==='deck'&&r.h>1.4)
   g.z=p.z-.19;g.v=28;g.x=p.x+approach
   g.press('w');g.launch('jump',-3);g.y=.21
   let peak=0
   for(let i=0;i<96;i++){
    const {x,y,z}=g
    g.step(dt)
    peak=Math.max(peak,Math.abs(x-g.x))
    assert(g.z>=z&&Math.abs(y-g.y)<.18)
    assert(g.z<p.z||Math.abs(g.x-p.x)>=p.w-.04)
   }
   assert(peak<=.17&&g.z>p.z+6,region+' '+approach+' '+peak+' at '+g.z)
   assert.equal(g.tour.lines.wins,0)
   assert.equal(g.y,0)
  }
 }
})

test('cutting across a high ramp or a trampoline from street level cannot launch from its flank',()=>{
 const features=Object.values(tourFeatures).flat().filter(s=>s.kind==='ramp'||s.kind==='spring')
 for(const spec of features)for(const side of [1,-1]){
  const g=new Ride(3101,'free','standard','summit')
  const p=makeTourObstacle(spec,15,0,3,1,'summit')
  g.obstacles=[p];g.press('w');g.v=22
  g.z=p.z+(p.kind==='ramp'?.75:0)*p.depth
  g.x=side*(p.w+.01);g.turn=-side*.65
  g.press(side>0?'a':'d')
  g.step(dt)
  assert.equal(g.y,0,spec.label)
  assert.equal(g.air,false,spec.label)
  assert(!p.used&&Math.abs(g.x-p.x)>=p.w-.04,spec.label)
 }
})

// Deliberately make mistakes. Showcase inputs exercise full clears, but do
// not stress a player who changes their mind halfway through a transfer.
test('irregular steering, jumps, tricks and pauses keep positions finite and continuous',()=>{
 const long=process.env.LONG==='1'
 const seeds=long?[17,98147,101,0,3101,7981,56,1931,707,5731]:[17]
 const limit=long?17500:1800
 let ticks=0,pauses=0,peakX=0,peakY=0
 for(const seed of seeds){
  const g=new Ride(seed,'free','standard','summit')
  const hold=(k,on)=>{if(g.keys.has(k)!==on){if(on)g.press(k);else g.release(k)}}
  const tap=k=>{hold(k,true);hold(k,false)}
  g.press('w');g.press('g')
  let target=0
  for(let n=0;g.z<limit&&n<limit*20;n++){
   const h=mixSeed(seed,n+603)
   if(n%113===0)target=((h%1000)/999-.5)*13.6
   if(n%6===0){
    const dx=target-g.x-g.vx*.091
    hold('a',dx<-.22);hold('d',dx>.22)
   }
   if(n%83===0)hold('c',h%5===0)
   if(n%173===0)hold('s',h%33===0)
   if(n%109===0&&h%5<2)tap(' ')
   if(g.air&&n%13===0&&h%5===1)tap(['j','e','q','k'][h%4])
   if(n%58===0)tap('shift')
   if(n%543===0)tap(h%3?'f':'r')
   const {x,y,z,time}=g
   if(n%2563===0&&n>0){
    g.pause();g.step(dt)
    assert.deepEqual([g.x,g.y,g.z,g.time],[x,y,z,time])
    g.press('escape');g.press('w');g.press('g');pauses++
   }
   g.step(dt);ticks++
   const dx=Math.abs(g.x-x),dy=Math.abs(g.y-y)
   peakX=Math.max(peakX,dx);peakY=Math.max(peakY,dy)
   if(dx>.3||dy>.26||g.z<z||g.z>z+.52||!Number.isFinite(g.x+g.y+g.z+g.v+g.total)||
     g.y>12||g.y<-.1||Math.abs(g.x)>7.2)assert.fail(JSON.stringify({seed,n,x,y,z,now:[g.x,g.y,g.z]}))
  }
  assert(g.z>=limit)
 }
 assert(pauses>0)
 console.log({metres:seeds.length*limit,ticks,pauses,peakX,peakY})
})
