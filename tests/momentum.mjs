import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'

function rider(z=312,x=0){
 const g=new Ride(3101)
 Object.assign(g,{z,x,v:17,started:true,manualLine:true,coast:z>=517&&z<590})
 g.stream();g.idx=g.spots.findIndex(s=>s.z>z);g.y=g.roof=g.route.park(z,x)
 return g
}
function tick(g,n){while(n--)g.step(1/120)}
function jump(t){
 const g=rider()
 if(t)g.press('c')
 tick(g,t);g.press(' ');g.release(' ');g.release('c')
 let peak=0
 for(let i=0;i<240&&g.air;i++){tick(g,1);peak=Math.max(peak,g.y)}
 assert(!g.air)
 return peak
}
test('preload adds height progressively without delaying normal ollies',()=>{
 const low=jump(0),mid=jump(25),high=jump(60)
 assert(low>.65&&mid>low+.25&&high>mid+.45)
})
test('pump rewards compression on a falling bank, never flat key spam',()=>{
 const g=rider(551,3),b=rider(551,3)
 for(const a of [g,b]){a.press('a');tick(a,9)}
 g.press('c');tick(g,32);tick(b,32)
 assert(g.pump>0&&g.v>b.v+.2)
 const f=rider(310)
 for(let i=0;i<5;i++){f.press('c');tick(f,2);f.release('c');tick(f,2)}
 assert.equal(f.pump,0)
})
test('drift coasts laterally, countersteer catches and brake overrides',()=>{
 const g=rider(211)
 g.press('k');g.press('d');tick(g,14);g.release('d');g.release('k')
 const x=g.x;tick(g,8);assert(g.x>x+.04&&g.skid>.5)
 g.press('a');tick(g,20);assert(g.vx<0)
 const v=g.v;g.press('s');tick(g,18);assert(g.v<v-1)
})
test('landing preserves aligned speed and damps sideways impact',()=>{
 function run(turn){
  const g=rider();g.launch('jump',4);g.y=.01;g.vy=-6;g.turn=turn;tick(g,1)
  assert(!g.air);return g.v
 }
 assert.equal(run(0),17);assert(run(.48)<16.7&&run(.48)>15)
})
test('pause clears preload and charge never fires after resume',()=>{
 const g=rider();g.press('c');tick(g,40);g.pause()
 assert.equal(g.charge,0);g.press('escape');tick(g,1);assert(!g.air)
})
