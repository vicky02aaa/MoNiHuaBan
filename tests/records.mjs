import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Ride} from '../src/ride.js'
import {createJourney} from '../src/journey.js'
test('save secured high score immediately with no finish or reset required',()=>{
 const src=readFileSync('src/main.js','utf8')
 const g=new Ride(9),values=new Map(),storage={setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)}
 const factory=new Function('career','careerAllowed','demo','game','window','localStorage','render','ui','practiceMode',
 src.slice(src.indexOf('let best='),src.indexOf('function resize'))+src.slice(src.indexOf('function paint'),src.indexOf('let prev='))+';return paint')
 const paint=factory(createJourney(),false,false,g,{},storage,{draw(){}},()=>{},null)
 const preview=factory(createJourney(),false,true,g,{},storage,{draw(){}},()=>{},null)
 g.bank=900;preview(0);assert.equal(values.size,0)
 g.bank=260;g.combo=43;paint(0)
 assert.equal(Number(values.get('shiomi.endless.best')),260)
 g.press('backspace');paint(0);assert.equal(Number(values.get('shiomi.endless.best')),260)
})
test('no finish overlay or remaining-distance countdown in endless mode',()=>{
 const ui=readFileSync('src/hud.js','utf8')
 assert(!/finish|抵达潮见港|终点/.test(ui))
 assert(ui.includes('g.distance'))
})
