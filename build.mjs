import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
const source=f=>read(f,'utf8')
mkdirSync('dist',{recursive:true})
const js="globalThis.atlasSource='data:image/jpeg;base64,"+read('Resources/atlas.jpg').toString('base64')+"';globalThis.skySource='data:image/jpeg;base64,"+read('Resources/sky.jpg').toString('base64')+"';globalThis.soraGLB='"+read('Resources/Sora.glb').toString('base64')+"';\n"+['glb','ride','world','scene','hud','main'].map(n=>source('src/'+n+'.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')
const lib=source('Resources/three.module.min.js'),core=source('Resources/three.core.min.js')
const boot=`const blob=s=>URL.createObjectURL(new Blob([s],{type:"text/javascript"}));
const ref=blob(${JSON.stringify(core)});
const mod=blob(${JSON.stringify(lib)}.replaceAll('./three.core.min.js',ref));
const T=await import(mod);URL.revokeObjectURL(mod);URL.revokeObjectURL(ref);`
const body=('try{'+boot+'\n'+js+'\n}catch(e){document.getElementById("loading").textContent="无法启动，请使用支持 WebGL 2 的桌面浏览器并启用硬件加速。\\n"+e.message;console.error(e);window.captureError?.(String(e.stack))}').replaceAll('</script','<\\/script')
const html=source('index.html').replace('<script type="module" src="src/main.js"></script>',()=>'<script type="module">'+body+'</script>\n<!--'+source('Resources/LICENSE')+'-->')
write('dist/疾速滑行.html',html)

write('dist/疾速滑行-v5.5-实时演示.html',html.replace('<title>','<title>实时演示 · '))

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
write('dist/疾速滑行-v5.5-贴墙复测.html',wall)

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
write('dist/疾速滑行-v5.5-岔路复测.html',forkRun)

// Reproducible rail session. Keep the release game and its records separate.
const practice=html.replace('<title>','<title>换杆练习 · ')
 .replace(/Shift   蹬地加速.*?双键   转体/,'Shift 冲刺   ·   橙线末端空格起跳   ·   下降右键接杆   ·   空格 + 短按 D 换线   ·   再点右键')
 .replace('let best=0',`function startAlley(){
  Object.assign(game,new Ride(3101),{z:54,distance:54,v:18,idx:1,manualLine:true,coast:true,x:-.85,spawnAt:206})
 }
 startAlley()
 let best=0`)
 .replace("if(demo&&k==='backspace')","if(k==='backspace'){startAlley();return}if(demo&&k==='backspace')")
 .replace('if(!window.renderTest&&!demo)try{localStorage.setItem(\'shiomi.endless.best\',best)}catch{}','')
write('dist/疾速滑行-v5.5-换杆练习.html',practice)
