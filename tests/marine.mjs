import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,metroRoof,metroSide} from '../src/ride.js'
import {readFileSync} from 'node:fs'

test('marine route aligns at both ends, across loops and seeds',()=>{
 for(const seed of [1,3101,89904]){
  const r=new Ride(seed).route
  for(const lap of [0,1280,2560,128000]){
   const {links,from,to}=r.network(lap+968)
   assert.equal(links[1].id,'marine')
   for(const s of [from,to])assert.deepEqual(links[0].world(s),links[1].world(s))
   assert.equal(r.fork(lap+922),27)
   for(let u=959;u<1121;u+=.25){
    const z=lap+u
    for(const x of [-5,-1.55,0,2.8,5])assert(Math.abs(r.park(z,x)-r.park(z+.25,x))<.06)
   }
  }
 }
})
test('actual demo controller links stairs, moving roof, both sea lanes and merge',()=>{
 const src=readFileSync('src/main.js','utf8')
 const g=new Ride(3101)
 const drive=new Function('game',src.slice(src.indexOf('function playDemo'),src.indexOf('function loop('))+';return playDemo')(g)
 const moves=new Set()
 let roof=false,back=false
 for(let i=0;i<12000&&g.z<1300;i++){
  drive();g.step(1/120)
  if(g.z>845&&g.z<1220)assert(g.coast)
  if(g.grind)moves.add(g.grind.name)
  if(g.lastMove)moves.add(g.lastMove)
  if(g.z>900&&g.z<935&&g.roof===metroRoof&&!g.air)roof=true
  if(roof&&g.z<960&&g.y===0&&g.x<1.1)back=true
 }
 for(const name of ['站台扶手','列车冲浪','蓝潮滑杆','深海接杆','穹顶高杆'])assert(moves.has(name),name)
 assert(roof&&back&&g.z>=1300&&!g.coast&&!g.falls)
})
test('missed train stays outside the carriage, and the platform clears after departure',()=>{
 const g=new Ride(3101)
 Object.assign(g,{z:902,x:3,v:15,coast:true,manualLine:true,arrival:0})
 g.stream();g.idx=g.spots.findIndex(s=>s.z>g.z)
 g.press('w');g.step(1/120)
 assert.equal(g.x,metroSide(0))
 g.time=8;g.x=3;g.step(1/120)
 assert.equal(g.x,3);assert.equal(g.roof,0)
})
