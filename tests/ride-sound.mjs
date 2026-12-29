import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/ride.js'
import {wheelSoundFrame,createRideSound} from '../src/ride-sound.js'
import {createDisplay} from '../src/display.js'

test('speed changes the wind and contact noise, air cuts the wheels and a pause is silent',()=>{
 const g=new Ride(3101,'free','standard','summit')
 assert.equal(wheelSoundFrame(g).moving,false)
 g.press('w');g.v=16
 g.tour.material='wood'
 const slow=wheelSoundFrame(g)
 g.v=26
 const fast=wheelSoundFrame(g)
 assert(fast.wind>slow.wind&&fast.roll>slow.roll&&fast.frequency>slow.frequency)
 g.tour.material='ice'
 assert(wheelSoundFrame(g).frequency>fast.frequency)
 g.press(' ')
 const flying=wheelSoundFrame(g)
 assert(flying.air&&!flying.roll&&flying.wind>fast.wind)
 g.pause();assert.equal(wheelSoundFrame(g).moving,false)
})
test('muted play never starts audio, only one context is used and disabling it disconnects the graph',()=>{
 const display=createDisplay()
 let count=0,connected=0,closed=0,stopped=0
 const param=()=>({setTargetAtTime(x,t,r){assert(Number.isFinite(x+t+r))}})
 class Audio{
  constructor(){count++;this.sampleRate=44100;this.currentTime=0;this.state='running'}
  createBuffer(){return {getChannelData(){return new Float32Array(800)}}}
  createGain(){return {gain:param(),connect(){connected++},disconnect(){connected--}}}
  createBufferSource(){return {connect(){},playbackRate:{},start(){},stop(){stopped++}}}
  createBiquadFilter(){return {connect(){},Q:{},frequency:param()}}
  close(){closed++;return Promise.resolve()}
 }
 const sound=createRideSound(display,Audio)
 const g=new Ride(3101,'free','standard','forest')
 g.press('w');g.v=16
 sound.unlock();sound.update(g);assert.equal(count,0)
 display.set('sound','soft');sound.unlock();sound.unlock()
 for(let i=0;i<360;i++){
  if(i===180)g.press(' ')
  g.step(1/120)
  sound.update(g)
 }
 sound.mute();assert.equal(count,1)
 display.set('sound','off');sound.unlock()
 assert.equal(closed,1);assert.equal(stopped,5);assert.equal(connected,5)
 sound.stop()
 assert.equal(closed,1)
 assert.doesNotThrow(()=>createRideSound(display,null).unlock())
 display.set('sound','full')
 assert.doesNotThrow(()=>createRideSound(display,class{constructor(){throw Error('no device')}}).unlock())
})
