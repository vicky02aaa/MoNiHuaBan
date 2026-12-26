import * as T from '../Resources/three.module.min.js'
import {Ride,center,road,floor,edge,finish,spots,cars,clamp} from './ride.js'
import {view} from './scene.js'
import {overlay} from './hud.js'
const sea=document.getElementById('sea'),hud=document.getElementById('hud')
const game=new Ride(),render=view(T,sea),ui=overlay(hud)
let best=0,stored=false
try{best=Number(localStorage.getItem('shiomi.best'))||0}catch{}
function resize(){
 let w=innerWidth,h=innerHeight,scale=Math.min(devicePixelRatio,1920/w,1200/h)
 if(window.renderTest){w=window.renderTest.w;h=window.renderTest.h;scale=1}
 hud.width=Math.round(w*scale);hud.height=Math.round(h*scale);render.resize(hud.width,hud.height)
}
resize();addEventListener('resize',resize)
const arrows={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}
for(let ev of ['keydown','keyup'])addEventListener(ev,e=>{
 if(ev==='keydown'&&(e.altKey||e.metaKey||e.ctrlKey))return
 const k=arrows[e.key.toLowerCase()]||e.key.toLowerCase()
 if(!['w','s','a','d','j','k',' ','escape','backspace'].includes(k))return
 e.preventDefault()
 if(e.repeat)return
 if(ev==='keydown')game.press(k);else game.release(k)
})
addEventListener('blur',()=>{game.keys.clear();if(game.started&&!game.done&&!window.renderTest)game.pause()})
function paint(time){
 if(game.done&&!stored){
  best=Math.max(best,game.total);stored=true
  if(!window.renderTest)try{localStorage.setItem('shiomi.best',best)}catch{}
 }else if(!game.done)stored=false
 render.draw(game,time);ui(game,time,best)
}
let prev=performance.now(),budget=0
function loop(now){
 budget+=Math.min(.1,(now-prev)/1000);prev=now
 while(budget>=1/120){game.step(1/120);budget-=1/120}
 paint(game.started?game.time:now/1000);requestAnimationFrame(loop)
}
paint(0);document.getElementById('loading').hidden=true
if(window.renderTest)await window.renderTest.start({game,paint,sea,hud})
else requestAnimationFrame(loop)
