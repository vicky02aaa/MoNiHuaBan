import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
const source=f=>read(f,'utf8')
mkdirSync('dist',{recursive:true})
const js="globalThis.atlasSource='data:image/jpeg;base64,"+read('Resources/atlas.jpg').toString('base64')+"';globalThis.skySource='data:image/jpeg;base64,"+read('Resources/sky.jpg').toString('base64')+"';globalThis.soraGLB='"+read('Resources/Sora.glb').toString('base64')+"';\n"+['glb','math','display','ride-sound','tour/lines','tour/route','tour/obstacles','tour/incidents','tour/line-ride','tour/slalom','tour/session','tour/showcase','tour/mesh','tour/paint','tour/terrain','tour/city','tour/landmarks','tour/line-mesh','tour/props','tour/life','tour/slalom-mesh','tour/particles','tour/incident-mesh','tour/world','tour/camera','ride','world','scene','controls','journey','menu','hud','main'].map(n=>source('src/'+n+'.js').replace(/^(?:import .*|export \{.*\})$/gm,'').replace(/^export /gm,'')).join('\n')
const lib=source('Resources/three.module.min.js'),core=source('Resources/three.core.min.js')
const boot=`const blob=s=>URL.createObjectURL(new Blob([s],{type:"text/javascript"}));
const ref=blob(${JSON.stringify(core)});
const mod=blob(${JSON.stringify(lib)}.replaceAll('./three.core.min.js',ref));
const T=await import(mod);URL.revokeObjectURL(mod);URL.revokeObjectURL(ref);`
const body=('try{'+boot+'\n'+js+'\n}catch(e){document.getElementById("loading").textContent="无法启动，请使用支持 WebGL 2 的桌面浏览器并启用硬件加速。\\n"+e.message;console.error(e);window.captureError?.(String(e.stack))}').replaceAll('</script','<\\/script')
const escapeHtml=source('index.html').replace('<link rel="stylesheet" href="src/menu.css">',()=>'<style>'+source('src/menu.css')+'</style>').replace('<script type="module" src="src/main.js"></script>',()=>'<script type="module">'+body+'</script>\n<!--'+source('Resources/LICENSE')+'-->')
write('dist/疾光.html',escapeHtml)
write('dist/疾光-v10.0-巡游演示.html',escapeHtml.replace('<title>','<title>实时演示 · 巡游演示 · '))
write('dist/疾光-v10.0-逃亡演示.html',escapeHtml.replace('<title>','<title>实时演示 · '))
const html=escapeHtml.replace('无限逃亡','自由滑行')
write('dist/疾光-v10.0-自由滑行.html',html)

write('dist/疾光-v10.0-实时演示.html',html.replace('<title>','<title>实时演示 · '))

// Focused wall replay, driven by the regular 120 Hz game loop.
const wall=html.replace('<title>','<title>实时演示 · 贴墙复测 · ')
 .replace(/function playDemo\(\)\{[\s\S]*?function loop\(now\)\{/,`function startWall(){
  Object.assign(game,new Ride(3101),{z:258,x:-3.65,idx:5,v:17,distance:258})
  game.press('w')
 }
 startWall()
 function playDemo(){
  if(game.paused)return
  if(game.z>315||game.z<258)startWall()
  const cue=game.prompt()
  if(cue&&cue.delta<.04)for(const key of cue.key){game.press(key);game.release(key)}
 }
 function loop(now){`)
write('dist/疾光-v10.0-贴墙复测.html',wall)

// Deterministic late turn just beyond the lake turnoff, with normal controls.
const forkRun=html.replace('<title>','<title>实时演示 · 右岔路 · ')
 .replace(/function playDemo\(\)\{[\s\S]*?function loop\(now\)\{/,`function startFork(){
  Object.assign(game,new Ride(3101),{z:3859,x:3.8,idx:11,v:15.58,distance:3859,manualLine:true})
  game.press('w')
 }
 startFork()
 function playDemo(){
  if(game.paused)return
  if(game.z>4001||game.z<3859)startFork()
  if(game.time<.25)game.press('d')
  else game.release('d')
  if(game.time>.7){
   const error=game.x+.11*game.vx
   if(error>.22)game.press('a')
   else game.release('a')
  }
 }
 function loop(now){`)
write('dist/疾光-v10.0-岔路复测.html',forkRun)

// Reproducible rail session. Keep the release game and its records separate.
const practice=html.replace('<title>','<title>动作练习 · ')
 .replace(/^let best=0$/m,`function startPark(){
  Object.assign(game,new Ride(3101),{z:517,distance:517,v:19,x:1.45,coast:true,idx:9,manualLine:true})
 }
 startPark()
 let best=0`)
 .replace("if(demo&&k==='backspace')","if(k==='backspace'&&!sessionChanged){startPark();game.menuOpen=false;return}if(demo&&k==='backspace')")
 .replace('if(!window.renderTest&&!demo&&!practiceMode)try{localStorage.setItem(recordKey(),best)}catch{}','')
write('dist/疾光-v10.0-动作练习.html',practice)

// Station shown in the reported screenshot, with the normal game controls.
const basin=practice.replace('动作练习 · ','540 米复测 · ')
 .replace('z:517,distance:517,v:19,x:1.45','z:540,distance:540,v:26/3.6,x:-.85,lean:-.25,turn:-.11')
 .replace('\n }\n startPark()', '\n  game.y=game.roof=game.route.park(game.z,game.x)\n }\n startPark()')
write('dist/疾光-v10.0-540米复测.html',basin)

const ocean=practice.replace('动作练习 · ','海底都市 · ')
 .replace('z:517,distance:517,v:19,x:1.45,coast:true,idx:9,manualLine:true})','z:798,distance:798,v:19,x:3,manualLine:true});game.stream();game.idx=game.spots.findIndex(s=>s.z>game.z)')
write('dist/疾光-v10.0-海底直达.html',ocean)
const marineEscape=ocean.replace('海底都市 · ','海底逃亡练习 · ').replace('自由滑行','无限逃亡')
 .replace('new Ride(3101),{z:798,distance:798,v:19,x:3,manualLine:true}',"new Ride(3101,'escape'),{z:880,distance:880,v:18,x:-.85,coast:true,manualLine:true}")
 .replace('game.stream();game.idx=game.spots.findIndex(s=>s.z>game.z)','game.stream();game.idx=game.spots.findIndex(s=>s.z>game.z);game.pursuit.z=game.z-28;game.pursuit.grace=5;game.obstacleStream();game.pickupStream();game.boostStream()')
write('dist/疾光-v10.0-海底逃亡练习.html',marineEscape)
const railYard=marineEscape.replace('海底逃亡练习 · ','双线列车练习 · ')
 .replace('z:880,distance:880,v:18,x:-.85,coast:true,manualLine:true}', 'z:920,distance:920,v:13,x:-7.8,coast:true,manualLine:true,time:4,arrival:0}')
 .replace('game.stream();game.idx=', 'game.y=game.roof=game.route.park(game.z,game.x);game.stream();game.idx=')
write('dist/疾光-v10.0-双线列车练习.html',railYard)
const extremePractice=railYard.replace('双线列车练习 · ','极限捷径练习 · ')
 .replace('z:920,distance:920,v:13,x:-7.8,coast:true,manualLine:true,time:4,arrival:0','z:978,distance:978,v:18,x:-3.55,coast:true,manualLine:true')
write('dist/疾光-v10.0-极限捷径练习.html',extremePractice)



const flow=practice.replace('动作练习 · ','动量练习 · ')
 .replace('z:517,distance:517,v:19,x:1.45,coast:true,idx:9,manualLine:true})','z:550,distance:550,v:16,x:3,coast:true,idx:9,manualLine:true});game.y=game.roof=game.route.park(game.z,game.x)')
write('dist/疾光-v10.0-动量练习.html',flow)

const street=practice.replace('动作练习 · ','街头练习 · ')
 .replace('z:517,distance:517,v:19,x:1.45,coast:true,idx:9','z:253,distance:253,v:15,x:-3.65,coast:false,idx:5')
write('dist/疾光-v10.0-街头练习.html',street)

const port=practice.replace('动作练习 · ','海港练习 · ')
 .replace('z:517,distance:517,v:19,x:1.45,coast:true,idx:9,manualLine:true})','z:1120,distance:1120,v:16,x:2.55,coast:true,idx:9,manualLine:true});game.stream();game.idx=game.spots.findIndex(s=>s.z>game.z)')
write('dist/疾光-v10.0-海港练习.html',port)

// Focused continuous connection practice on the existing street fixtures.
const transfer=practice.replace('动作练习 · ','接滑练习 · ')
 .replace('z:517,distance:517,v:19,x:1.45,coast:true,idx:9,manualLine:true})','z:51,distance:51,v:16,x:1.92,coast:true,idx:1,manualLine:true});game.stream();game.idx=game.spots.findIndex(s=>s.z>game.z)')
write('dist/疾光-v10.0-接滑练习.html',transfer)

// Direct practice routes share the normal game and existing world.
for(const [id,title] of [['lantern','星灯高街练习'],['line','极限连线练习'],['motion','极限动势练习'],['crisis','动态危机练习'],['matrix','障碍矩阵练习'],['lift','动态升降梁练习'],['mountain','云岭练习'],['construction','施工练习'],['maintenance','检修练习'],['roof','天台练习']]){
 const focused=practice.replace('动作练习 · ',title+' · ').replace(/Object.assign\(game,new Ride\(3101\),\{z:517[^\n]+/, 'Object.assign(game,newPractice('+JSON.stringify(id)+'))')
 write('dist/疾光-v10.0-'+title+'.html',focused)
}
