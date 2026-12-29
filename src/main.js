import {tourDemoStep} from './tour/showcase.js'
import {createRideSound} from './ride-sound.js'
import {createDisplay} from './display.js'
import {tourRegions} from './tour/route.js'
import * as T from '../Resources/three.module.min.js'
import {Ride} from './ride.js'
import {createJourney} from './journey.js'
import {view} from './scene.js'
import {overlay} from './hud.js'
import {createBindings,createInputRouter} from './controls.js'
import {createGameMenu,newPractice} from './menu.js'
const sea=document.getElementById('sea'),hud=document.getElementById('hud')
if(!globalThis.soraGLB){
 const bytes=new Uint8Array(await (await fetch('Resources/Sora.glb')).arrayBuffer())
 let raw=''
 for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
 globalThis.soraGLB=btoa(raw)
}
if(typeof Image!=='undefined'){
 const panorama=new Image()
 panorama.src=globalThis.skySource||'Resources/sky.jpg'
 const atlas=new Image()
 atlas.src=globalThis.atlasSource||'Resources/atlas.jpg'
 await Promise.all([panorama.decode(),atlas.decode()])
 globalThis.detailAtlas=atlas
 globalThis.coastSky=panorama
}
const demo=location.hash==='#demo'||location.hash==='#tour-demo'||location.hash.startsWith('#tour-demo/')||document.title.includes('实时演示')
const tourPreview=location.hash==='#tour-demo'||location.hash.startsWith('#tour-demo/')||document.title.includes('巡游演示')
const tourStart=tourPreview?tourRegions.find(r=>r.id===location.hash.split('/')[1])?.id||'summit':location.hash.startsWith('#tour/')?tourRegions.find(r=>r.id===location.hash.slice(6))?.id:null
const tourDirect=tourStart||location.hash==='#tour'||location.hash==='#chase'
const mode=tourDirect?(location.hash==='#chase'?'escape':'free'):location.hash==='#free'?'free':location.hash==='#escape'||document.title.includes('无限逃亡')?'escape':'free'
let storage;try{storage=demo?null:localStorage}catch{}
const controls=createBindings(storage),career=createJourney(storage)
const careerAllowed=!demo&&!window.renderTest&&!/练习|复测|直达/.test(document.title)
const direct=!!tourDirect||demo||/练习|复测|直达|自由滑行/.test(document.title)||['#escape','#free'].includes(location.hash)||!!window.renderTest
const departure=tourStart||(!direct||tourDirect?'summit':null)
const game=new Ride(demo||tourStart?3101:undefined,direct?mode:'free',undefined,departure),render=view(T,sea),ui=overlay(hud,k=>controls.label(k))
const display=(!demo||tourPreview)&&typeof createDisplay==='function'?createDisplay(storage,!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches):null
game.display=display
const sound=display&&!demo&&!window.renderTest&&typeof createRideSound==='function'?createRideSound(display,window.AudioContext):null
if(sound){
 addEventListener('pointerdown',sound.unlock)
 addEventListener('keydown',sound.unlock)
 addEventListener('blur',sound.mute)
 addEventListener('pagehide',sound.stop)
}
let practiceMode=tourStart?'tour/'+tourStart:null,sessionChanged=false
let chosen=direct,menu,router
let best=0
career.begin(game);let careerSaveAt=0
const recordKey=()=>game.departure?'shiomi.tour.'+game.mode+'.'+game.difficulty:game.mode==='escape'?'shiomi.escape.best'+(game.difficulty==='standard'?'':'.'+game.difficulty):'shiomi.endless.best'
try{best=Number(localStorage.getItem(recordKey()))||0}catch{}
let needsPaint=true
function resize(){
 needsPaint=true
 let w=innerWidth,h=innerHeight,scale=Math.min(devicePixelRatio,1920/w,1200/h)
 if(window.renderTest){w=window.renderTest.w;h=window.renderTest.h;scale=1}
 hud.width=Math.round(w*scale);hud.height=Math.round(h*scale)
 const ratio=window.renderTest?1:Math.min(1,Math.max(480/hud.width,display?.scale??1))
 render.resize(Math.max(1,Math.round(hud.width*ratio)),Math.max(1,Math.round(hud.height*ratio)))
}
resize();addEventListener('resize',resize)
function refreshScore(){best=0;try{best=Number(localStorage.getItem(recordKey()))||0}catch{}}
function practiceGame(id){
 return id.startsWith('tour/')?new Ride(3101,'free','standard',id.slice(5)):newPractice(id)
}
function startMode(id,world){
 needsPaint=true
 router.clear()
 sessionChanged=chosen=true;practiceMode=id.startsWith('route:')?id.slice(6):null
 const [mode,difficulty]=id.split(':')
 Object.assign(game,practiceMode?practiceGame(practiceMode):new Ride(undefined,mode,difficulty,world==='tour'?'summit':null))
 game.menuOpen=false;game.paused=false;game.snapAssist=controls.assist
 refreshScore();if(practiceMode)best=0;career.begin(game);career.save()
}
function resetSession(){
 if(practiceMode){Object.assign(game,practiceGame(practiceMode));game.snapAssist=controls.assist;best=0}
 else game.press('backspace')
 career.begin(game);career.save()
 game.menuOpen=false;game.paused=false
}
function handleAction(k,pressed){
 needsPaint=true
 if(!pressed){game.release(k);return}
 if(menu?.opened){if(k==='escape')menu.escape();return}
 if(k==='escape'&&menu){menu.show('pause');return}
 if(k==='m'&&menu){menu.show('home');return}
 if(k==='backspace')router.clear()
 if(demo&&k==='backspace'){Object.assign(game,new Ride(3101,game.mode,game.difficulty,tourStart));return}
 if(tourPreview&&k!=='escape')return
 if(k==='backspace'&&practiceMode){resetSession();return}
 game.press(k);if(k==='backspace'){game.snapAssist=controls.assist;career.begin(game);career.save()};if(k==='m')refreshScore()
}
router=createInputRouter({game,bindings:controls,handle:handleAction,blocked:()=>!!menu?.opened,
 capture:(code,e)=>menu?.capture(code,e),mouseTarget:e=>e.target===hud&&!demo,
 onBlur:()=>{game.keys.clear();game.pumpWork=game.charge=game.compression=0;if(game.started&&!window.renderTest){if(menu&&!menu.opened)menu.show('pause');else game.pause()}}})
for(const ev of ['keydown','keyup','mousedown','mouseup','blur'])addEventListener(ev,e=>router[ev](e))
addEventListener('contextmenu',e=>{
 if(menu?.opened||e.target===hud&&game.started&&!game.paused)e.preventDefault()
})
if(!demo&&!window.renderTest)menu=createGameMenu(document.getElementById('game-menu'),{
 bindings:controls,career,display,onDisplay:()=>{sound?.unlock();resize()},onOpen:()=>{sound?.mute();display?.resetTiming();needsPaint=true;router.clear();game.pause();game.menuOpen=true},
 onResume:()=>{needsPaint=true;router.clear();game.paused=false;game.menuOpen=false},onStart:startMode,
 onRestart:()=>{router.clear();handleAction('backspace',true);game.paused=false;game.menuOpen=false},
 canResume:()=>chosen
})
if(menu&&!direct)menu.show('home')
game.snapAssist=controls.assist
addEventListener('pagehide',()=>career.save())
function paint(time){
 const eligible=careerAllowed&&!practiceMode
 const complete=career.observe(game,eligible);game.journeyStyle=career.style
 if(eligible&&(complete||performance.now()-careerSaveAt>1000)){career.save();careerSaveAt=performance.now()}
 if(game.bank>best){
  best=game.bank
  if(!window.renderTest&&!demo&&!practiceMode)try{localStorage.setItem(recordKey(),best)}catch{}
 }
 render.draw(game,time);ui(game,time,best,eligible?career:null)
}
// Record only the game canvases, without requesting screen or microphone access.
let captureFrame
if(demo&&window.MediaRecorder&&hud.captureStream){
 const button=document.createElement('button')
 button.textContent='录制 60 秒'
 button.style.cssText='position:fixed;bottom:14px;right:18px;background:#102641;color:#bdf6e7;border:0;padding:8px 14px;border-radius:6px;cursor:pointer'
 document.body.appendChild(button)
 button.onclick=()=>{
  if(button.disabled)return
  const output=document.createElement('canvas')
  output.width=hud.width&~1;output.height=hud.height&~1
  const ctx=output.getContext('2d'),chunks=[]
  let stream
  try{
   stream=output.captureStream(30)
   const rec=new MediaRecorder(stream,{videoBitsPerSecond:7000000})
   const finish=()=>{
    captureFrame=null;stream.getTracks().forEach(track=>track.stop())
    button.disabled=false;button.textContent='录制 60 秒'
   }
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   rec.onstop=()=>{
    finish()
    if(!chunks.length)return
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType}))
    link.download=(tourPreview?'疾光-世界巡游-':'樱海来风-')+Date.now()+(rec.mimeType.includes('mp4')?'.mp4':'.webm')
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
   }
   captureFrame=()=>{for(const source of [sea,hud])ctx.drawImage(source,0,0,output.width,output.height)}
   rec.start();button.disabled=true;button.textContent='游戏画面录制中…'
   setTimeout(()=>{if(rec.state==='recording')rec.stop()},60000)
  }catch{
   captureFrame=null;stream?.getTracks().forEach(track=>track.stop())
   button.textContent='浏览器不支持录制'
  }
 }
}
let prev=performance.now(),budget=0,frames=0,fps=0,origin=prev

function playDemo(){
 if(game.tour){tourDemoStep(game);return}
 if(game.paused||game.pursuit?.caught)return
 if(!game.keys.has('w'))game.press('w')
 // In the escape replay, use ordinary controls to negotiate the same warning volumes.
 const hazard=game.nextObstacle(38)
 // Deterministic demonstration uses the same keys and energy rules as a player.
 if(game.mode==='escape'&&!game.skill.active){
  const s=game.skill,near=hazard&&hazard.z-game.z<22
  if(s.uses.dash===0&&s.energy>=50&&!near){game.press('f');game.release('f')}
  else if(s.uses.dash>0&&s.energy>=40&&s.cooldown.shield<=0&&hazard&&(hazard.kind==='duck'&&hazard.z-game.z<17||hazard.kind==='side'&&hazard.z-game.z<10&&Math.abs(game.x-hazard.x)<hazard.w+.6)){game.press('r');game.release('r')}
  else if(s.energy>=70&&s.cooldown.dash<=0&&!near){game.press('f');game.release('f')}
 }

 // Escape showcase uses the safe gap between independently moving trains.
 if(game.mode==='escape'&&game.coast&&game.z%1280>=878&&game.z%1280<948){
  const error=-.85-game.x-game.vx*.13
  for(const [key,sign] of [['a',-1],['d',1]])if(sign*error>.12)game.press(key);else game.release(key)
  for(const key of [' ','g','c','shift','k'])game.release(key)
  return
 }
 if(game.mode==='escape'&&hazard&&hazard.z-game.z<Math.max(29,game.v*1.15)){
  const gap=hazard.z-game.z,target=hazard.kind==='side'?-Math.sign(hazard.baseX)*2.65:0
  const error=target-game.x-game.vx*.13
  for(const [key,sign] of [['a',-1],['d',1]])if(sign*error>.12)game.press(key);else game.release(key)
  game.release('shift');game.release('k')
  if(hazard.kind==='jump'&&gap<game.v*.38+1.2&&gap>0&&!game.air&&!game.grind){game.release(' ');game.press(' ')}
  if(hazard.kind!=='jump')game.release(' ')
  if(hazard.kind==='duck'&&gap<Math.max(9,game.v*.44))game.press('c');else game.release('c')
  return
 }
 if(game.mode==='escape'&&!game.air&&!game.grind){
  const pad=game.boostPads.find(p=>!p.used&&!!p.coast===game.coast&&p.z-game.z<22&&p.z+p.len>game.z)
  if(pad){
   game.release('c');game.release(' ');game.release('k');game.release('shift')
   const error=pad.x-game.x-game.vx*.13
   for(const [key,sign] of [['a',-1],['d',1]])if(sign*error>.12)game.press(key);else game.release(key)
   return
  }
 }
 if(game.mode==='escape'&&game.z<110){game.release('c');game.release(' ');game.release('a');game.release('d')}
 const active=game.z>22&&game.z<85||game.z>189&&game.z<233||game.z>311&&game.z<358||game.z>642&&game.z<789
 if(active&&!game.keys.has('shift'))game.press('shift')
 if(!active)game.release('shift')
 const station=game.z%1280
 if(station>539.6&&station<543)game.press('c')
 else game.release('c')
 if(station>1158&&station<1168&&game.coast&&!game.grind){game.press('g');game.release('g')}
 if(station>1208&&station<1215&&game.air&&game.action.type==='jump'){game.press('e');game.release('e')}
 if(game.z>=137&&game.z<153)game.press('e');else game.release('e')
 // Steer through a pair of linked bends, then set up the rail line.
 if(game.z>24&&game.z<154){
  const {z,coast,air,grind,action}=game
  const x=z<34&&!coast?3.25:coast?1.92:z<116?-1:2.45
  const error=x-game.x-game.vx*.115
  for(const [key,sign] of [['a',-1],['d',1]]){
   if(sign*error>.11)game.press(key)
   else game.release(key)
  }
  if(coast){
   const tap=k=>{game.press(k);game.release(k)}
   if(z>=51&&z<53&&!air&&!grind)tap(' ')
   if(grind&&grind.style==='board'&&grind.held>.22)tap('j')
   if(grind&&grind.style==='fifty'&&grind.held>.22)tap('j')
   if(grind&&z>=grind.z+grind.len-(grind.z>100?5:2)){
    tap(' ')
    if(z>115){game.press('shift');game.press('j');tap('k');game.release('j');game.release('shift')}
    else tap('j')
   }else if(air&&z<115&&game.vy<0&&game.y<1.09&&action.type!=='grab')tap('g')
   else if(air&&z>121&&action.type==='tre'&&action.t>.55)tap('k')
  }
 }else if(game.z>486&&game.z<637){
  const {z,coast,air,grind}=game
  const target=!coast?3.65:z<539?2.45:z<559?-2.55:z<578?2.61:1.45
  const delta=target-game.x-game.vx*.115
  for(const [k,s] of [['a',-1],['d',1]])if(!grind&&!game.pivotTime&&!game.crossWall&&s*delta>.13)game.press(k);else game.release(k)
  if(coast&&z>527&&z<529&&game.roof>.51&&!air&&!game.slide){game.press('k');game.release('k')}
  if(coast&&z>556&&z<558&&game.roof>.51&&!air){
   game.press(' ');game.release(' ');game.press('k');game.release('k')
  }
  if(z>585&&z<599&&!game.keys.has('k'))game.press('k')
  if(z>=599)game.release('k')
  if(air&&z>=605&&z<612&&game.vy<0&&game.y<1.48){game.press('g');game.release('g')}
  if(grind&&z>617){game.press(' ');game.release(' ')}
 }else if(game.z>642&&game.z<789){
  const {z,coast,air,action}=game
  const error=(coast?0:3.6)-game.x-game.vx*.1
  for(const [k,sign] of [['a',-1],['d',1]])if(sign*error>.12)game.press(k);else game.release(k)
  if(coast&&(z>710&&z<712||z>747&&z<749&&game.roof===3.5)&&!air){game.press(' ');game.press('j');game.release('j')}
  if(z>715&&z<747||z>751)game.release(' ')
  if(air&&action.type==='heel'&&action.t>.42){game.press('k');game.release('k')}
 }else if(game.z>=794&&game.z%1280>=794){
  const u=game.z%1280
  if(u>921&&u<923&&game.onCarriage!=null&&!game.air){game.press(' ');game.release(' ');game.press('q');game.release('q')}
  const goal=!game.coast&&u<830?3.6:u<884?-1.55:u<905?1.06:u<940?3.1:u<1043?-1.55:u<1110?2.8:u<1246?2.55:0
  const delta=goal-game.x-game.vx*.11
  for(const [k,s] of [['a',-1],['d',1]])if(!game.grind&&s*delta>.11)game.press(k);else game.release(k)
  for(const start of [858,880,899,977,1006,1039,1056,1090]){
   if(u>=start&&u<start+.6&&!game.air&&!game.keys.has(' '))game.press(' ')
   if(u>start+5&&u<start+6)game.release(' ')
  }
  if(game.air&&game.vy<0&&(u>=866&&u<880||u>=984&&u<1039||u>=1050&&u<1090)){
   game.press('g');game.release('g')
  }
 }else if(game.z>=154){
  game.release('a');game.release('d')
  game.manualLine=false
  if(game.grind?.type==='wall'&&game.z>283&&game.z<293){
   game.press(' ');game.release(' ');game.press('q');game.release('q')
  }
  if(game.action?.type==='shove'&&game.action.t>.32){game.press('e');game.release('e')}
  for(const entry of [179,209,243,279]){
   if(game.z>=entry&&game.z<entry+1&&!game.air&&!game.grind&&!game.slide){
    game.press('k');game.release('k')
   }
  }
 }
 const q=game.prompt()
 if(q&&q.delta<.045){
  for(const k of q.key)game.press(k)
  for(const k of q.key)game.release(k)
 }
}
function loop(now){
 if(display&&game.started&&!game.paused&&!game.pursuit?.caught&&display.sample(now-prev))resize()
 budget+=Math.min(.1,(now-prev)/1000);prev=now
 while(budget>=1/120){game.snapAssist=controls.assist;if(demo)playDemo();game.step(1/120);budget-=1/120}
 sound?.update(game)
 if(needsPaint||!game.paused||captureFrame){paint(game.started?game.time:now/1000);needsPaint=false}
 if(demo){
  frames++
  if(now-origin>=500){fps=Math.round(frames*1000/(now-origin));origin=now;frames=0}
  const c=hud.getContext('2d')
  c.save();c.setTransform(1,0,0,1,0,0)
  const scale=hud.height/720;c.scale(scale,scale)
  c.fillStyle='#102641';c.fillRect(20,675,244,29)
  c.fillStyle='#60ffe5';c.font='bold 15px Microsoft YaHei';c.fillText('实时演示    '+fps+' FPS    ·    自动按键',34,695);c.restore()
 }
 captureFrame?.()
 requestAnimationFrame(loop)
}
paint(0);document.getElementById('loading').hidden=true
if(window.renderTest)await window.renderTest.start({game,paint,sea,hud,playDemo})
else requestAnimationFrame(loop)
