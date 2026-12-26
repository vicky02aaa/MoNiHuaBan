import * as T from '../Resources/three.module.min.js'
import {Ride} from './ride.js'
import {view} from './scene.js'
import {overlay} from './hud.js'
const sea=document.getElementById('sea'),hud=document.getElementById('hud')
if(!globalThis.soraGLB){
 const bytes=new Uint8Array(await (await fetch('Resources/Sora.glb')).arrayBuffer())
 let raw=''
 for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
 globalThis.soraGLB=btoa(raw)
}
const demo=location.hash==='#demo'||document.title.includes('实时演示')
const game=new Ride(demo?3101:undefined),render=view(T,sea),ui=overlay(hud)
let best=0
try{best=Number(localStorage.getItem('shiomi.endless.best'))||0}catch{}
function resize(){
 let w=innerWidth,h=innerHeight,scale=Math.min(devicePixelRatio,1920/w,1200/h)
 if(window.renderTest){w=window.renderTest.w;h=window.renderTest.h;scale=1}
 hud.width=Math.round(w*scale);hud.height=Math.round(h*scale);render.resize(hud.width,hud.height)
}
resize();addEventListener('resize',resize)
const arrows={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}
for(let ev of ['keydown','keyup'])addEventListener(ev,e=>{
 if(ev==='keydown'&&(e.altKey||e.metaKey||e.ctrlKey))return
 const k=/^Key[WASD]$/.test(e.code)?e.code.slice(3).toLowerCase():arrows[e.key.toLowerCase()]||e.key.toLowerCase()
 if(!['shift','w','s','a','d',' ','escape','backspace'].includes(k))return
 e.preventDefault()
 if(e.repeat)return
 if(demo&&k==='backspace'){Object.assign(game,new Ride(3101));return}
 if(ev==='keydown')game.press(k);else game.release(k)
})
for(const ev of ['mousedown','mouseup'])addEventListener(ev,e=>{
 const k=e.button===0?'j':e.button===2?'k':null
 if(!k)return
 if(ev==='mouseup'){game.release(k);return}
 if(e.target!==hud||game.paused||demo||!game.started)return
 e.preventDefault();game.press(k)
})
addEventListener('contextmenu',e=>{
 if(e.target===hud&&game.started&&!game.paused)e.preventDefault()
})
addEventListener('blur',()=>{game.keys.clear();if(game.started&&!window.renderTest)game.pause()})
function paint(time){
 if(game.bank>best){
  best=game.bank
  if(!window.renderTest&&!demo)try{localStorage.setItem('shiomi.endless.best',best)}catch{}
 }
 render.draw(game,time);ui(game,time,best)
}
let prev=performance.now(),budget=0,frames=0,fps=0,origin=prev

function playDemo(){
 if(game.paused)return
 if(!game.keys.has('w'))game.press('w')
 const active=game.z>22&&game.z<85||game.z>189&&game.z<233||game.z>311&&game.z<358
 if(active&&!game.keys.has('shift'))game.press('shift')
 if(!active)game.release('shift')
 // Steer through a pair of linked bends, then set up the rail line.
 if(game.z>24&&game.z<154){
  const x=game.z<32?1.7:game.z<46?-1.5:game.z<58?1.28:game.z<69?1.2:game.z<79?-.3:game.z<116?-1:2.45
  const error=x-game.x-game.vx*.115
  for(const [key,sign] of [['a',-1],['d',1]]){
   if(sign*error>.11)game.press(key)
   else game.release(key)
  }
 }else if(game.z>=154){
  game.release('a');game.release('d')
  game.manualLine=false
 }
 const q=game.prompt()
 if(q&&q.delta<.045){
  for(const k of q.key)game.press(k)
  for(const k of q.key)game.release(k)
 }
}
function loop(now){
 budget+=Math.min(.1,(now-prev)/1000);prev=now
 while(budget>=1/120){if(demo)playDemo();game.step(1/120);budget-=1/120}
 paint(game.started?game.time:now/1000)
 if(demo){
  frames++
  if(now-origin>=500){fps=Math.round(frames*1000/(now-origin));origin=now;frames=0}
  const c=hud.getContext('2d')
  c.save();c.setTransform(1,0,0,1,0,0)
  const scale=hud.height/720;c.scale(scale,scale)
  c.fillStyle='#102641';c.fillRect(20,675,244,29)
  c.fillStyle='#60ffe5';c.font='bold 15px Microsoft YaHei';c.fillText('实时演示    '+fps+' FPS    ·    自动按键',34,695);c.restore()
 }
 requestAnimationFrame(loop)
}
paint(0);document.getElementById('loading').hidden=true
if(window.renderTest)await window.renderTest.start({game,paint,sea,hud})
else requestAnimationFrame(loop)
