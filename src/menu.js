import {tourLineBook} from './tour/lines.js'
import {tourIncidents} from './tour/incidents.js'
import {tourRegions} from './tour/route.js'
import {controlActions,keyName} from './controls.js'
import {Ride,difficultyProfiles} from './ride.js'
import {journeyStyles} from './journey.js'
export const practiceRoutes=[
 ['train','双线列车','920 m','登上移动列车，练习车顶换乘。'],
 ['extreme','海底检修捷径','978 m','连续跳跃、下蹲与避让检修车。'],
 ['park','碗池与半管','517 m','练习压坡、跨壁、换杆和漂移。'],
 ['street','街头特技','253 m','练习特技接滑、蹬墙反跳和空中翻板。'],
 ['harbor','潮汐货港','1120 m','练习滑杆、雨棚弹跳和渡轮连段。'],
 ['matrix','障碍矩阵','680 m','连续跃过货箱、下蹲避让悬挂牌、闪避横移货箱。'],
 ['lift','动态升降梁','2762 m','下蹲穿越升降横梁，随后闪避横穿电车。'],
 ['mountain','云岭盘山道','1452 m','穿过山地弯道，跳跃接山脊长杆。'],
 ['construction','高架施工区','1962 m','连续跳跃货箱并下蹲通过门架。'],
 ['maintenance','地铁检修区','2340 m','低姿穿过局部动态升降梁。'],
 ['roof','天台捷径','2032 m','跨越屋顶连桥，接雨棚后回到街道。'],
 ['crisis','动态危机','660 m','限时连续上跳、下蹲和侧闪，赢取稀有道具。'],
 ['motion','极限动势','258 m','高速贴墙接滑、蹬墙反跳与落地恢复。'],
 ['line','极限连线','258 m','交替完成贴墙、空中特技和地面平衡，保持连线。'],
 ['lantern','星灯高街','200 m','穿过灯廊，沿薄荷色滑杆连续接滑。']
]
export function newPractice(id){
 const escape=['train','extreme','matrix','lift','construction','maintenance','crisis'].includes(id),g=new Ride(3101,escape?'escape':'free')
 const start={lantern:{z:200,v:17,x:1.85,coast:true},train:{z:920,v:13,x:-7.8,coast:true,time:4,arrival:0},extreme:{z:978,v:18,x:-3.55,coast:true},park:{z:517,v:19,x:1.45,coast:true},street:{z:253,v:15,x:-3.65,coast:false},harbor:{z:1120,v:16,x:2.55,coast:true},motion:{z:258,v:24,x:-3.65,coast:false},line:{z:258,v:24,x:-3.65,coast:false},crisis:{z:660,v:18,x:0,coast:false},matrix:{z:680,v:18,x:0,coast:false},lift:{z:2762,v:18,x:0,coast:false},mountain:{z:1452,v:15,x:-3.45,coast:false},construction:{z:1962,v:17,x:0,coast:false},maintenance:{z:2340,v:17,x:1.25,coast:true},roof:{z:2032,v:14,x:2.55,coast:true}}[id]
 if(!start)throw Error('Unknown practice route')
 Object.assign(g,start,{distance:start.z,manualLine:true})
 g.y=g.roof=g.coast?Math.max(g.route.park(g.z,g.x),g.route.roof(g.z,g.x)):0
 g.stream();g.idx=g.spots.findIndex(s=>s.z>g.z);if(g.idx<0)g.idx=g.spots.length
 if(escape){g.pursuit.z=g.z-28;g.pursuit.grace=5;g.obstacleStream();g.pickupStream();g.boostStream()}
 if(['matrix','lift','construction','maintenance','crisis'].includes(id)){g.started=false;g.practiceNoCapture=true;g.pursuit.grace=100}
 return g
}
export function createGameMenu(root,{bindings,onOpen,onResume,onStart,onRestart,canResume,career,display,onDisplay}){
 if(!root?.querySelector)return null
 let atlasLegend=false,world='tour',panel=null,returnPanel='home',waiting=null,message=''
 const content=root.querySelector('.menu-content')
 const button=(id,title,extra='')=>'<button type="button" data-menu="'+id+'" '+extra+'>'+title+'</button>'
 const icons={
  free:'M2 17 9 5l4 7 3-4 6 9ZM6 11l3 2 2-3M2 21h20',
  escape:'M13 2 3 14h7l-1 8 12-13h-8Z',
  practice:'M3 16h17l2-3M3 16l-1-3M7 20h1m8 0h1M5 8l7-4 7 4-7 4Z',
  map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',
  key:'M2 6h20v13H2ZM5 10h1m3 0h1m3 0h1m3 0h1M7 15h10',
  screen:'M2 4h20v13H2zM8 21h8m-4-4v4M6 8h5m-5 3h3',
  star:'M12 2l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  arrow:'M4 12h16M13 5l7 7-7 7'
 }
 const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[id]+'"/></svg>'
 const modeButton=(id,name,desc)=>button(id,icon(id)+'<span><strong>'+name+'</strong><small>'+desc+'</small></span>'+icon('arrow'),'class="race-mode '+id+'"')
 const choice=id=>button('world:'+id,id==='tour'?'世界巡游':'经典街区','aria-pressed="'+(world===id)+'"')
 function homepage(){
  const long=world==='tour'
  return '<div class="race-home"><div class="race-logo"><div><i></i> SWIFTLIGHT</div><h1>疾光</h1><p>万里长坡 <b>/</b> 10.0</p></div>'+
   '<div class="race-top">'+(career?button('career',icon('star')+'生涯与涂装 · Lv.'+career.level):'')+(display?button('display',icon('screen')+'画面与声音'):'')+button('settings',icon('key')+'自定义按键')+'</div>'+
   '<div class="race-start"><div class="race-choice">'+choice('tour')+choice('classic')+'</div>'+
   (canResume()?button('resume','继续当前局'+icon('arrow'),'class="resume-run"'):'')+
   modeButton('free','自由滑行',long?'雪山出发 · 25 区域无缝穿越':'樱花坡出发 · 自由选路')+
   modeButton('escape','极限逃亡','追捕避障 · 三档难度')+
   modeButton('practice','专项练习','15 项动作与路线训练')+
   '</div><div class="race-map">'+button('atlas',icon('map')+'巡游地图')+button('maps','经典地图直达')+'</div></div>'
 }
 function atlas(){
  const flags=career?.profile.atlas??[]
  const count=mask=>flags.filter(x=>x&mask).length
  const progress=[['已到达',count(1),25],['特技线',count(2)+count(4),50],['追光门',count(8),25],['突发事件',count(16)+count(32),50]]
  const tools='<div class="tour-progress">'+progress.map(([k,v,n])=>'<span>'+k+' <b>'+v+'</b> / '+n+'</span>').join('')+
   button('atlas-info',atlasLegend?'收起详情':'查看路线与事件','aria-pressed="'+atlasLegend+'"')+'</div>'
  const key=k=>bindings.label(k)
  const legend=atlasLegend?'<section class="tour-guide"><p><b>薄荷色箭头</b>　沿箭头上坡腾空，'+(bindings.assist==='off'?'下落时按':'按住')+' '+key('g')+' 接滑，临近末端按 '+key(' ')+' 换杆或登顶。</p>'+
   '<p><b>金色追光门</b>　跟随虚线换向，连续穿过三道门，按住 '+key('w')+' 短时加速。漏门可继续滑行。</p>'+
   '<p><b>红色预警</b>　提前观察障碍，跳跃、压低身体或侧向绕行。下一圈将遇到该区的另一场事件。</p></section>':''
  let cards=''
  for(const a of tourRegions){
   const num=String(a.index+1).padStart(2,'0')
   if(a.index%5===0)cards+='<h2>'+a.chapter+'</h2>'
   const mask=flags[a.index]||0
   const row=(title,bit)=>'<span class="atlas-row'+(mask&bit?' lit':'')+'">'+(mask&bit?'✓':'○')+' '+title+'</span>'
   const more=atlasLegend?'<span class="atlas-items">'+tourLineBook[a.id].map(([name],i)=>row(name,2<<i)).join('')+
    row('追光连穿',8)+tourIncidents[a.id].map((event,i)=>row(event.name,16<<i)).join('')+'</span>':''
   cards+=button('route:tour/'+a.id,'<small>'+num+'　'+(a.start/1000).toFixed(2)+' km'+(mask&1?'　✓':'')+'</small><strong>'+a.name+'</strong><span>'+a.landmark+'</span>'+more,'style="--edge:#'+a.edge.toString(16).padStart(6,'0')+'"')
  }
  return '<header class="menu-heading"><h1>巡游地图<span>16 km</span></h1><p>点击区域可直达练习。只有从起点开始的正式滑行会记录探索进度。</p></header>'+tools+legend+'<div class="tour-atlas">'+cards+'</div><div class="menu-footer">'+button('maps','经典地图直达')+button('home','返回玩法选择')+'</div>'
 }
 function graphics(){
  const rows=Object.entries(display.choices).map(([key,[title,...choices]])=>{
   return '<div class="view-choice" role="group" aria-label="'+title+'"><strong>'+title+'</strong><div>'+
    choices.map(([id,label])=>button('view:'+key+':'+id,label,'aria-pressed="'+(display.values[key]===id)+'"')).join('')+'</div></div>'
  })
  return '<header class="menu-heading"><h1>画面与声音</h1><p>自动画质按帧率调整清晰度。跟拍与路线提示用于世界巡游，音效默认关闭。</p></header>'+
   '<div class="view-options">'+rows.join('')+'</div><p class="view-message" aria-live="polite">'+message+'</p>'+
   '<div class="menu-footer">'+button('view-defaults','恢复默认')+button('back','完成','class="primary"')+'</div>'
 }
 function render(){
  root.hidden=!panel
  if(!panel)return
  root.setAttribute('aria-label',panel==='settings'?'键位设置':panel==='display'?'画面与声音':'玩法菜单')
  root.dataset.panel=panel
  if(panel==='home'){
   content.innerHTML=homepage()
  }else if(panel==='display'&&display){
   content.innerHTML=graphics()
  }else if(panel==='atlas'){
   content.innerHTML=atlas()
  }else if(panel==='difficulty'){
   content.innerHTML='<header class="menu-heading"><h1>选择逃亡难度<span>'+(world==='tour'?'世界巡游':'经典街区')+'</span></h1><p>两次连续失误才会被抓；每档成绩独立统计。技能与自由操控不变。</p></header><div class="mode-grid difficulty-grid">'+Object.entries(difficultyProfiles).map(([id,p],i)=>'<button class="difficulty-card '+id+'" data-menu="difficulty:'+id+'"><span class="difficulty-level">'+['轻松','均衡','挑战'][i]+'</span><strong>'+p.name+'</strong><span>'+p.description+'</span><p>'+p.rules+'</p><em>开始滑行 →</em></button>').join('')+'</div><div class="menu-footer">'+button('home','返回玩法选择')+'</div>'
  }else if(panel==='maps'){
   const maps=['lantern','mountain','construction','roof','maintenance','harbor','park','train']
   content.innerHTML='<header class="menu-heading"><h1>地图直达</h1><p>选择起点进入练习，不影响生涯。自由滑行每 1280 米一轮，云岭等区域从第二轮开始出现。</p></header><div class="practice-list map-list">'+maps.map(id=>{
    const [,name,distance,desc]=practiceRoutes.find(r=>r[0]===id)
    return '<button data-menu="route:'+id+'"><span><strong>'+name+'</strong><small>'+desc+'</small></span><em>'+distance+' →</em></button>'
   }).join('')+'</div><div class="menu-footer">'+button('home','返回玩法选择')+'</div>'
  }else if(panel==='practice'){
   content.innerHTML='<header class="menu-heading"><h1>专项练习</h1><p>练习成绩不计入正式模式纪录</p></header><div class="practice-list">'+practiceRoutes.map(([id,name,distance,desc])=>'<button data-menu="route:'+id+'"><span><strong>'+name+'</strong><small>'+desc+'</small></span><em>'+distance+' →</em></button>').join('')+'</div><div class="menu-footer">'+button('home','返回玩法选择')+'</div>'
  }else if(panel==='career'&&career){
   const p=career.profile,m=career.mission('free'),e=career.mission('escape')
   content.innerHTML='<header class="menu-heading"><h1>滑板生涯<span>Lv.'+career.level+'</span></h1><p>经验 '+Math.floor(p.xp%100)+' / 100 · '+p.completed+' 项任务完成</p></header><div class="career-stats"><div><strong>'+Math.floor(p.stats.distance)+' m</strong><small>累计里程</small></div><div><strong>'+p.stats.tricks+'</strong><small>成功特技</small></div><div><strong>'+p.bestLine+'</strong><small>最佳连线</small></div><div><strong>'+p.stats.avoid+'</strong><small>闪避</small></div></div><div class="career-missions">'+[[m,'自由滑行'],[e,'极限逃亡']].map(([task,label])=>'<div><strong>'+label+' · '+task.name+'</strong><span>'+Math.floor(task.progress)+' / '+task.goal+' · '+task.reward+' XP</span><progress max="'+task.goal+'" value="'+task.progress+'"></progress></div>').join('')+'</div><h2>滑板涂装</h2><div class="skin-grid">'+journeyStyles.map(s=>'<button data-menu="skin:'+s.id+'" '+(s.level>career.level?'disabled':'')+' class="'+(p.style===s.id?'selected':'')+'"><i style="background:'+s.swatch+'"></i><strong>'+s.name+'</strong><small>'+ (p.style===s.id?'使用中':s.level>career.level?'Lv.'+s.level+' 解锁':'已解锁')+'</small></button>').join('')+'</div><h2>成就</h2><div class="achievement-list">'+career.achievements().map(a=>'<div><span>'+a.name+'</span><strong>'+(a.progress>=a.goal?'✓ 已达成':Math.floor(a.progress)+' / '+a.goal)+'</strong></div>').join('')+'</div><div class="menu-footer">'+button('home','返回玩法选择')+'</div>'
  }else if(panel==='pause'){
   content.innerHTML='<header class="menu-heading"><h1>已暂停</h1></header><div class="pause-actions">'+button('resume','继续滑行','class="primary"')+button('settings','自定义按键')+(display?button('display','画面与声音'):'')+button('restart','重新挑战')+button('home','返回玩法选择')+'</div>'
  }else{
   content.innerHTML='<header class="menu-heading"><h1>自定义按键</h1><p>点击键位后按下新键或鼠标按钮。Esc 取消改键。</p></header><div class="assist-settings preset-settings"><span>快捷键方案</span>'+[['one','方案一 · WASD'],['two','方案二 · ESDF']].map(([id,name])=>button('preset:'+id,name,bindings.preset===id?'class="selected" aria-pressed="true"':'aria-pressed="false"')).join('')+'</div><div class="binding-list">'+controlActions.map(([a,name])=>'<div class="binding-row"><label>'+name+'</label><button type="button" data-bind="'+(a===' '?'jump':a)+'" class="'+(waiting===a?'listening':'')+'">'+(waiting===a?'等待输入…':bindings.label(a))+'</button></div>').join('')+'<div class="binding-row"><label>暂停 / 取消</label><span>Esc（固定）</span></div></div><div class="assist-settings"><span>接滑辅助</span>'+[['off','关闭'],['standard','标准'],['enhanced','增强']].map(([id,name])=>button('assist:'+id,name,bindings.assist===id?'class="selected" aria-pressed="true"':'aria-pressed="false"')).join('')+'</div><p class="binding-message" aria-live="polite">'+message+'</p><div class="menu-footer">'+button('reset','恢复默认')+button('back','完成','class="primary"')+'</div>'
  }
 }
 function show(next){if(next==='settings'||next==='display')returnPanel=panel||'pause';panel=next;waiting=null;message='';onOpen();render();content.scrollTop=0}
 function close(){panel=null;waiting=null;render();onResume()}
 root.addEventListener('click',e=>{
  const bind=e.target.closest('[data-bind]')
  if(bind){waiting=bind.dataset.bind==='jump'?' ':bind.dataset.bind;message='';render();return}
  const id=e.target.closest('[data-menu]')?.dataset.menu
  if(!id)return
  if(display&&(id.startsWith('view:')||id==='view-defaults')){
   const [,key,value]=id.split(':')
   const ok=id==='view-defaults'?display.reset():display.set(key,value)
   message=ok?'已保存到这台设备。':'设置已应用到本次游戏。'
   onDisplay?.();render()
   content.querySelector?.('[data-menu="'+id+'"]')?.focus({preventScroll:true})
   return
  }
  if(id==='atlas-info'){atlasLegend=!atlasLegend;render();content.querySelector('[data-menu="atlas-info"]').focus({preventScroll:true});return}
  if(id.startsWith('world:')){world=id.slice(6);render();return}
  if(id.startsWith('skin:')&&career){career.select(id.slice(5));render();return}
  if(id==='escape'){show('difficulty');return}
  if(id==='free'||id.startsWith('route:')||id.startsWith('difficulty:')){panel=null;render();onStart(id.startsWith('difficulty:')?'escape:'+id.slice(11):id,world);return}
  if(id==='resume'){close();return}
  if(id==='restart'){panel=null;render();onRestart();return}
  if(id.startsWith('preset:')){waiting=null;bindings.setPreset(id.slice(7));message='快捷键方案已切换。';render();return}
  if(id.startsWith('assist:')){waiting=null;bindings.setAssist(id.slice(7));message='接滑辅助已应用。';render();return}
  if(id==='reset'){waiting=null;message=bindings.reset()?'已恢复默认并保存。':'已恢复默认（当前会话）。';render();return}
  if(id==='back'){show(returnPanel);return}
  show(id)
 })
 return {
  show,close,get opened(){return panel!==null},
  escape(){if(waiting!==null){waiting=null;message='已取消改键。';render()}else if(panel==='settings'||panel==='display')show(returnPanel);else if(panel==='atlas'||panel==='maps'||panel==='practice'||panel==='difficulty'||panel==='career')show('home');else if(panel&&canResume())close();else if(!panel)show('pause')},
  capture(code,e){
   if(waiting===null)return false
   // A button click may select the action, but the next physical key/mouse input is captured.
   if(code==='Escape'){waiting=null;message='已取消改键。';render();return true}
   if(e.altKey||e.metaKey||e.ctrlKey){message='不支持系统组合键。';render();return true}
   const result=bindings.assign(waiting,code)
   if(result.ok){waiting=null;message=result.saved?'键位已保存。':'键位已应用（当前会话）。'}else message=result.error
   render();return true
  }
 }
}
