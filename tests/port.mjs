import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Ride} from '../src/ride.js'

function setup(z,x,v=17){
 const g=Object.assign(new Ride(3101),{z,distance:z,x,v,coast:z>600,manualLine:true})
 g.stream();g.idx=g.spots.findIndex(s=>s.z>z)
 g.press('w')
 return g
}
function tap(g,k){g.press(k);g.release(k)}
function run(g,end,drive=()=>{}){
 const names=new Set()
 for(let i=0;i<16000&&g.z<end;i++){
  drive(g)
  g.step(1/120)
  names.add(g.lastMove);names.add(g.grind?.name)
  assert(Number.isFinite(g.y+g.z+g.x+g.v))
 }
 assert(g.z>=end&&!g.falls)
 return names
}
test('port practice HTML and the same freight line on later laps',()=>{
 const page=readFileSync('dist/疾速滑行-v7.7.1-海港练习.html','utf8')
 assert(page.includes('z:1120,distance:1120,v:16,x:2.55,coast:true'))
 for(const lap of [0,1280,2560]){
  const g=setup(1120+lap,2.55,16)
  const moves=run(g,1248+lap,g=>{
   if(g.z-lap>1158&&g.z-lap<1164&&!g.grind)tap(g,'k')
   if(g.air&&g.action.type==='jump'&&g.z-lap>1208)tap(g,'e')
  })
  for(const name of ['货车车厢','巴士车顶','自动扶梯扶手','海港滑线','空调外机','雨棚弹跳','渡轮甲板'])
   assert(moves.has(name),name+' '+[...moves])
  assert.equal(g.y,0)
 }
})
test('missing the cable or taking the flat bypass needs no reset',()=>{
 for(const x of [2.55,0,-2.75]){
  const g=setup(1120,x);run(g,1248)
  assert(!g.grind&&!g.air&&g.y===0)
 }
})
test('garage returns to lower road, steering stays inside both edges',()=>{
 for(const key of ['a','d']){
  const g=setup(674,3.9);let last=5.6
  const moves=run(g,727,g=>{
   if(g.loop!=null){
    g.press(key);assert(g.x>=3&&g.x<4.9&&g.y<=last);last=g.y
   }else g.release(key)
  })
  assert(last<.04&&moves.has('停车楼螺旋速降')&&g.y===0)
 }
})
test('timed car ollie clears the roof without lateral displacement',()=>{
 const g=setup(79,-3.1);tap(g,' ')
 run(g,100,g=>{if(Math.abs(g.z-87)<2.1)assert(g.y>1.61&&Math.abs(g.x+3.1)<.01)})
 assert(g.chain>=2)
})
test('normal demo links two distinct moving train cars to the port',()=>{
 const s=readFileSync('src/main.js','utf8'),g=new Ride(3101)
 const drive=new Function('game',s.slice(s.indexOf('function playDemo'),s.indexOf('function loop('))+';return playDemo')(g)
 const moves=run(g,1255,drive)
 for(const name of ['列车冲浪','跨车厢飞跃','海港滑线','雨棚弹跳','渡轮甲板'])assert(moves.has(name),name)
})
