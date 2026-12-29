import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
import {makeTourRoute,tourRegions} from '../src/tour/route.js'
import {validTourLine,tourLineHeight,tourLineX,tourIsRail} from '../src/tour/lines.js'

test('50 original transfer sequences are reproducible for 100 km without narrowing the bypasses',()=>{
 const names=new Set(),sequences=new Set()
 for(const seed of [0,1,57,3101,0xffffffff]){
  const r=makeTourRoute(seed),other=makeTourRoute(seed)
  for(let z=0;z<1e5;z+=640){
   const lines=r.linesAt(z)
   assert.equal(lines.length,2);assert.equal(lines[0].side,-lines[1].side)
   assert.deepEqual(lines,other.linesAt(z))
   const refs=Array.from({length:8},(_,i)=>r.section(z/80+i).spots).flat()
   assert.deepEqual(refs,lines.flatMap(l=>l.parts.filter(tourIsRail)))
   for(const line of lines){
    assert(validTourLine(line),line.name)
    names.add(line.name);sequences.add(line.pattern)
    for(const p of line.parts)for(let t=0;t<=1;t+=.25){
     const s=p.z+p.len*t,x=tourLineX(p,s)
     assert(Math.abs(x)-p.w>=4.25)
     const y=tourLineHeight(p,s,x,t)
     assert(y>=0&&y<2.3)
    }
   }
  }
 }
 assert.equal(names.size,50)
 assert.equal(sequences.size,50)
})
function runLine(area,index,seed,velocity,assist='standard',steer=false){
 const g=new Ride(seed,'free','standard',area.id)
 const l=g.route.linesAt(g.z)[index],state=g.tour.lines
 g.z=steer?area.start+(index?243:0):l.start-10
 g.x=steer?0:l.x;g.v=velocity;g.snapAssist=assist
 g.press('w')
 if(assist!=='off')g.press('g')
 const sequence=[]
 let prior
 for(let n=0;n<4800&&g.z<l.end+16;n++){
  if(steer&&g.z<l.start){
   const dx=l.x-g.x-g.vx*.095
   for(const [key,side] of [['a',-1],['d',1]])if(dx*side>.16)g.press(key);else g.release(key)
  }else{g.release('a');g.release('d')}
  const p=state.ride||g.grind
  if(p&&p!==prior){sequence.push(p.code);prior=p}
  if(p&&p.type!=='lip'&&p.code!=='U'&&p.z+p.len-g.z<1.6){
   g.press(' ');g.release(' ')
  }
  if(assist==='off'&&g.air&&g.vy<0&&n%5===0){g.press('g');g.release('g')}
  const y=g.y
  g.step(1/120)
  if(Math.abs(y-g.y)>.16)assert.fail(l.name+' vertical step '+y+' -> '+g.y)
  if(g.air&&g.vy>0){
   const top=l.parts.find(r=>r.type==='deck'&&g.z>=r.z&&g.z<r.z+r.len)
   if(top)assert(g.y>=tourLineHeight(top,g.z,g.x,g.time)-.045,l.name+' rose through '+top.code+' at '+g.z)
  }
  if(g.grind)assert(Math.abs(g.x-tourLineX(g.grind,g.z))<=1.16)
 }
 const desc=[seed,area.id,index,l.name,velocity,assist,sequence.join('')].join(' ')
 assert.equal(sequence.join(''),l.pattern,desc)
 assert.equal(state.wins,1,desc);assert.equal(state.best,l.parts.length,desc)
 assert.equal(g.tour.collisions,0,desc)
 assert(g.total>1700,desc)
 assert.equal(g.grind,null)
 return g
}
test('ride all 50 sequences through takeoff, catch, manual pop and exit using 120 Hz gameplay inputs',()=>{
 const long=process.env.LONG==='1'
 for(const seed of long?[0,1,57,791,3101]:[3101])for(const v of long?[13,20,30,32]:[20]){
  for(const a of tourRegions)for(let i=0;i<2;i++)runLine(a,i,seed,v)
 }
})
test('cross from the street with steering inputs, land a moving lift, a curved rail and walls on both sides',()=>{
 for(const i of [0,1])for(const a of tourRegions)runLine(a,i,3101,18,'standard',true)
})
test('manual catches work with assist disabled and holding F on the pavement cannot teleport onto a bar',()=>{
 for(const i of [0,1])runLine(tourRegions[0],i,3101,20,'off',true)
 const g=new Ride(3101,'free','standard','summit')
 const p=g.route.linesAt(0)[0].parts[1]
 g.z=p.z+.5;g.x=p.x;g.v=16;g.press('w');g.press('g')
 for(let i=0;i<72;i++)g.step(1/120)
 assert.equal(g.grind,null)
 assert.equal(g.tour.lines.wins,0)
 assert.equal(g.y,0)
})
