import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,visualWeather,cameraCorridor} from '../src/ride.js'
import {newPractice} from '../src/menu.js'
test('roof expansion uses a wide physical corridor and excludes old street furniture',()=>{
 const g=new Ride(3101),r=g.route
 for(let z=1955;z<2057;z+=.5){assert.equal(r.pavement(z).branch,5.1);assert.equal(r.street(z).length,0);assert.equal(r.stairs(z).length,0)}
 assert(r.street(61).length>0)
 for(let z=2033;z<2039;z+=.01)assert(Math.abs(r.roof(z+.01,2.55)-r.roof(z,2.55))<.004)
})
test('outer rail camera is pulled inward and maintains rear corridor margin',()=>{
 const r=new Ride(3101).route
 for(const [z,x,coast] of [[1465,-3.45,false],[275,-3.7,false],[2035,2.55,true]]){
  const back=5,mid=r.center(z-back)+(coast?r.fork(z-back):0)
  const c=cameraCorridor(r,z,x,coast,true,back,mid+x)
  assert(c.clearance>=.65);assert(Math.abs(c.lane)<Math.abs(x));assert(Number.isFinite(c.x))
 }
})
test('rain fades at boundaries, repeats and never enters enclosed tunnel',()=>{
 const r=new Ride(3101).route
 assert.equal(visualWeather(r,2035,true).rain,1)
 assert.equal(visualWeather(r,2035+2560,true).rain,1)
 assert.equal(visualWeather(r,2348,true).rain,0)
 assert.equal(visualWeather(r,2348,true).tunnel,true)
 for(let z=0;z<2560;z++){const x=visualWeather(r,z,false).rain;assert(x>=0&&x<=1)}
})
test('combo effects tier up with continuous clean trick chain and expire',()=>{
 const g=new Ride(3101);g.press('w')
 for(let i=0;i<8;i++)g.award('测试特技'+i,80,'Clean')
 assert.equal(g.comboTier,3);assert.equal(g.fxChain,8);assert(g.comboFX>0)
 for(let i=0;i<600;i++)g.step(1/120)
 assert.equal(g.comboFX,0);assert.equal(g.fxChain,0)
 g.award('新连段',80,'Clean');assert.equal(g.comboTier,1)
})
test('roof direct route traverses deck and continuation without losing contact',()=>{
 const g=newPractice('roof');g.press('w')
 for(let i=0;i<800&&g.z<2047;i++){g.step(1/120);assert(Math.abs(g.y-g.route.roof(g.z,g.x))<.15)}
 assert(g.z>=2047&&g.falls===0)
})
