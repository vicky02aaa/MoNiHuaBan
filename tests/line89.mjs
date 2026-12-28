import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ride,lineCategory,lineLandingLoss} from '../src/ride.js'
import {newPractice} from '../src/menu.js'

test('line counts different clean action families, not repeats, pickups or bypasses',()=>{
 const g=new Ride(3101);g.press('w')
 g.award('双桥滑杆',100,'Clean');assert.equal(g.line.count,1)
 g.line.left=2;g.award('前桥滑杆',100,'Perfect');assert.equal(g.line.count,1);assert.equal(g.line.left,2)
 g.award('翻板',100,'Clean');g.award('蹬墙反跳',100,'Perfect')
 assert.equal(g.line.count,3);assert.equal(g.line.best,3);assert.equal(g.line.tier,2)
 g.award('低姿穿越',100,'Clean',false,'dodge');assert.equal(g.line.count,3)
 g.award('后轮平衡',100,'Clean');assert.equal(g.line.tier,3)
 g.award('转体 360°',100,'Sketchy');assert.equal(g.line.count,0);assert.equal(g.line.best,4)
})
test('line timeout freezes during pause and momentum loss reduction is bounded',()=>{
 const g=new Ride(3101);g.press('w');g.award('花坛',100,'Clean');g.award('翻板',100,'Clean')
 assert.equal(g.line.count,2);g.paused=true;g.step(1);assert.equal(g.line.left,5);g.paused=false
 for(let i=0;i<610;i++)g.step(1/120)
 assert.equal(g.line.count,0);assert.equal(g.line.best,2)
 for(let loss=0;loss<=.1;loss+=.005){assert.equal(lineLandingLoss(loss,1),loss);assert(lineLandingLoss(loss,4)>=loss*.8-1e-9);assert(lineLandingLoss(loss,4)<=loss)}
})
test('practice keeps normal controls and records clean wall exits',()=>{
 const g=newPractice('line');g.press('w')
 const until=(fn)=>{for(let i=0;i<1800&&!fn();i++)g.step(1/120);assert(fn(),JSON.stringify({z:g.z,x:g.x,air:g.air,grind:g.grind?.name,line:g.line}))}
 until(()=>g.z>=263);g.press(' ');g.release(' ');g.press('g');until(()=>g.grind?.type==='wall');g.release('g')
 until(()=>g.z>=277);g.press(' ');g.release(' ');g.press('q');g.release('q');until(()=>!g.air)
 assert.equal(g.line.count,2);g.press('j');for(let i=0;i<70;i++)g.step(1/120);g.release('j');g.endManual()
 assert.equal(g.line.count,3);assert.equal(g.falls,0);assert(lineCategory('蹬墙反跳')==='wall')
})
