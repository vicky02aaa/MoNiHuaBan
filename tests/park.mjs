import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride,makeRoute} from '../src/ride.js'
test('carving into a hairpin never reverses the requested steering',()=>{
 for(const [z,key,s] of [[360,'d',1],[540,'a',-1]]){
  const g=new Ride(3101)
  Object.assign(g,{z,v:24,idx:9})
  for(const k of ['w',key,'k'])g.press(k)
  for(let i=0;i<60;i++)g.step(1/120)
  assert(g.turn*s>0)
 }
})
test('park contours repeat, centre bypass stays clear',()=>{
 const r=makeRoute(3101)
 for(const b of [0,1280,2560]){
  for(let z=510;z<610;z++)assert.equal(r.park(b+z,0),0)
  assert(r.park(b+534,3)>1&&r.park(b+566,-3)>1)
  assert(r.park(b+598,1.45)>.8)
 }
})
test('drift off ramp, catch exit rail and pop out',()=>{
 const g=new Ride(3101)
 Object.assign(g,{z:582,coast:true,x:1.45,v:20,idx:9,manualLine:true})
 g.press('w');g.press('k')
 const advance=z=>{while(g.z<z&&g.time<10)g.step(1/120);assert(g.z>=z)}
 advance(599.3);assert(g.air);assert.equal(g.slide,0)
 g.release('k');advance(607);g.press('g')
 assert.equal(g.grind?.name,'出弯滑杆')
 advance(616);g.press(' ');assert(g.air&&!g.grind)
 advance(650);assert(!g.falls&&!g.scrape&&!g.air)
})

test('practice start supports a short right tap, including a missed rail',()=>{
 for(const catchRail of [true,false]){
  const g=new Ride(3101)
  Object.assign(g,{z:517,coast:true,x:1.45,v:19,idx:9,manualLine:true})
  g.press('w')
  const until=z=>{while(g.z<z&&g.time<14)g.step(1/120);assert(g.z>=z)}
  until(580);g.press('d')
  for(let i=0;i<19;i++)g.step(1/120)
  g.release('d');until(586);g.press('k');until(599);g.release('k')
  until(605.6);assert(g.air&&g.vy<0)
  if(catchRail)g.press('g')
  until(611)
  if(catchRail)assert.equal(g.grind?.name,'出弯滑杆')
  else assert(Math.abs(g.x-1.45)>=.459&&!g.grind)
  until(640);assert(!g.air&&!g.falls&&!g.scrape)
 }
})

for(const side of [-1,1])for(const z of [528,556]){
 const session=()=>{
  const g=new Ride(3101)
  Object.assign(g,{z,x:side*2.65,v:19,coast:true,idx:9,manualLine:true})
  g.press('w');g.step(1/120)
  return g
 }
 test('bank pivot and release '+z+' / '+side,()=>{
  const g=session()
  g.press('k');g.release('k')
  for(let i=0;i<75;i++)g.step(1/120)
  assert.equal(g.lastMove,z<549?'碗池回切':'半管折返')
  assert(g.x*side<1&&!g.scrape)
 })
 test('air transfer from bank '+z+' / '+side,()=>{
  for(const k of ['j','k']){
   const g=session()
   g.press(' ');g.release(' ');g.press(k);g.release(k)
   assert(g.air&&g.action.direction===side)
   for(let i=0;i<155;i++){
    g.step(1/120)
    assert(g.y>=g.route.park(g.z,g.x)-.001)
   }
   assert(!g.air&&!g.scrape&&g.x*side<-.4)
   assert.equal(g.lastMove,k==='j'?'跨壁翻板':'跨壁抓板')
  }
 })
}

test('late park rail catch eases up from the side and never teleports the board',()=>{
 const g=new Ride(3101)
 Object.assign(g,{z:607,x:.99,y:.49,v:19,vy:-5,coast:true,idx:9,manualLine:true,air:true,action:{type:'jump',t:.56,duration:.42}})
 g.press('w');g.press('g')
 assert(g.grind&&g.land>0&&g.y===.49)
 for(let i=0;i<36;i++){
  const [x,y]=[g.x,g.y]
  g.step(1/120)
  assert(Math.abs(g.y-y)<=.065&&Math.abs(g.x-x)<.095)
  if(g.y<.74)assert(Math.abs(g.x-1.45)>.39)
 }
 assert(Math.abs(g.x-1.45)<.02&&Math.abs(g.y-.78)<.01)
})

test('540m bowl blends into the halfpipe without a centre notch or a collapsed rim',()=>{
 const r=makeRoute(3101)
 for(const lap of [0,1280,2560]){
  for(let z=lap+530;z<=lap+559;z+=.125){
   assert(r.park(z,3.6)>1.5,'collapsed rim at '+z)
   assert(r.park(z,.9)<.17,'centre trench at '+z)
   for(let i=0;i<=36;i++){
    const x=i/10,h=r.park(z,x)
    assert(Math.abs(h-r.park(z+.125,x))<.009,'abrupt longitudinal drop at '+z)
    assert(Math.abs(h-r.park(z,-x))<1e-6)
    if(i>0&&i<36)assert(Math.abs(r.park(z,x-.1)+r.park(z,x+.1)-2*h)<.009,'sharp cross-section at '+z)
   }
  }
 }
})
