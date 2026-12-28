from pathlib import Path
def read(f):return Path(f).read_text(encoding='utf-8')
def write(f,s):Path(f).write_text(s,encoding='utf-8')
def patch(f,changes):
 s=read(f)
 for a,b in changes:
  if a not in s: raise Exception(f+' missing '+a[:120])
  s=s.replace(a,b,1)
 write(f,s)
s=read('src/ride.js')
start=s.index('// Breakaway road-work obstacles:')
end=s.index('// Pickup stations',start)
s=s[:start]+"""// Shared canonical obstacle volumes: generation, swept collision, AI and meshes.
export const obstacleForms=Object.freeze({
 hurdle:{kind:'jump',name:'跨越矮栏',h:.46,depth:.20},
 pipe:{kind:'jump',name:'跃过管线',h:.48,depth:.25},
 crate:{kind:'jump',name:'跃过货箱',h:.53,depth:.28},
 curb:{kind:'jump',name:'跨越路台',h:.38,depth:.29},
 canopy:{kind:'duck',name:'低姿穿过雨棚',bottom:1.14,h:1.49,depth:.21},
 gantry:{kind:'duck',name:'下蹲穿越门架',bottom:1.12,h:1.43,depth:.22},
 sign:{kind:'duck',name:'避开悬挂牌',bottom:1.13,h:1.51,depth:.18},
 lift:{kind:'duck',name:'下蹲穿越升降梁',bottom:1.26,h:1.56,depth:.22,lift:.10,postTop:1.72},
 trolley:{kind:'side',name:'避让巡检车',h:1.12,depth:.52,w:1.12,motion:.68},
 container:{kind:'side',name:'避让横移货箱',h:1.48,depth:.72,w:1.32,motion:.64},
 shuttle:{kind:'side',name:'避让穿行车辆',h:1.62,depth:.76,w:1.36,motion:.59,variant:'van'},
 tram:{kind:'side',name:'避让横穿电车',h:1.83,depth:.82,w:1.62,motion:.48,variant:'tram'}
})
export function obstacleParts(o){
 const x=o.x,w=o.w,top=o.postTop??o.h
 if(o.kind==='duck')return [{x,w,h:o.h,bottom:o.bottom},{x:x-w,w:.085,h:top,bottom:0},{x:x+w,w:.085,h:top,bottom:0}]
 return [{x,w,h:o.h,bottom:0}]
}
export function obstacleOverlap(o,x,y,height,r=.32){
 return obstacleParts(o).some(b=>Math.abs(x-b.x)<b.w+r&&y<b.h+.025&&y+height>b.bottom-.025)
}
export function obstacleHeight(duck){return 1.78-.79*clamp(duck,0,1)}
export function obstacleState(o,time){
 const x=o.kind==='side'?o.baseX+(o.motion??.65)*Math.sin(time*(o.variant==='tram'?1.05:1.75)+o.phase):o.baseX
 const dy=o.lift?o.lift*Math.sin(time*1.6+o.phase):0
 return {x,bottom:o.baseBottom==null?o.bottom:o.baseBottom+dy,h:o.baseH==null?o.h:o.baseH+dy}
}
// Each generated matrix preserves a continuous outer bypass.
export function validateObstacleMatrix(route,items){
 if(!items.length)return true
 for(let i=0;i<items.length;i++){
  const o=items[i],surface=route.pavement(o.z)
  if(surface.joined||Math.abs(route.curvature(o.z))>.045)return false
  if(o.kind==='jump'&&(o.h>.55||o.depth>.3))return false
  if(o.kind==='duck'&&(o.bottom-(o.lift||0)<1.10||o.bottom+(o.lift||0)>=1.5))return false
  if(i&&o.z-items[i-1].z<28+o.depth+items[i-1].depth)return false
 }
 return [-3.65,3.65].some(x=>items.every(o=>{
  const probe={...o,x:o.baseX,w:o.w+(o.kind==='side'?(o.motion??.65):0)}
  return Math.abs(x)+.42<route.pavement(o.z).main&&!obstacleOverlap(probe,x,0,1.78,.42)
 }))
}
export function makeObstacles(route,block){
 const base=block*160,seed=mixSeed(route.seed,block+318)
 const shape=(kind,z,i,sign)=>({id:block*4+i,kind,z,baseX:kind==='side'?sign*1.65:0,x:kind==='side'?sign*1.65:0,w:kind==='side'?1.08:kind==='duck'?2.44:2.16,h:kind==='side'?1.12:kind==='duck'?1.42:.45,bottom:kind==='duck'?1.12:0,depth:kind==='side'?.65:.18,phase:(seed%31)*.21,hit:false,resolved:false,near:false})
 if(block===0)return [shape('jump',33,0,1),shape('duck',54,1,1),shape('side',75,2,1)]
 const orders=[['jump','duck','side'],['duck','jump','duck'],['side','jump','duck'],['jump','jump','duck'],['duck','side','jump'],['side','duck','side']]
 const forms={jump:['hurdle','pipe','crate','curb'],duck:['canopy','gantry','sign','lift'],side:['trolley','container','shuttle','tram']}
 const order=orders[seed%orders.length],out=[],sign=seed&8?1:-1
 const sections=[block*2-1,block*2,block*2+1,block*2+2].filter(n=>n>=0).map(n=>route.section(n))
 const features=sections.flatMap(s=>s.spots),parked=sections.flatMap(s=>s.cars)
 for(let z=base+22+seed%7;z<base+144&&out.length<3;z+=4){
  if(out.length&&z-out.at(-1).z<30||features.some(s=>z>s.z-8&&z<s.z+(s.len||0)+(s.type==='wall'?21:9))||parked.some(c=>Math.abs(c.z-z)<8))continue
  if([-2,0,2].some(d=>Math.abs(route.curvature(z+d))>.045||route.pavement(z+d).joined))continue
  const i=out.length,kind=order[i],choices=forms[kind],form=choices[mixSeed(seed,i+23)%choices.length]
  const o={...shape(kind,z,i,sign),...obstacleForms[form],form,matrix:block,order:i+1,event:'work'}
  if(o.lift){o.baseBottom=o.bottom;o.baseH=o.h}
  if(!validateObstacleMatrix(route,[...out,o]))continue
  out.push(o)
 }
 return out.map(o=>({...o,matrixSize:out.length}))
}
"""+s[end:]
write('src/ride.js',s)
patch('src/ride.js',[
 ("const oldX=o.x\n   if(o.kind==='side')o.x=o.baseX+(o.motion??.65)*Math.sin(this.time*(o.variant==='tram'?1.05:1.75)+o.phase)","const oldX=o.x,oldBottom=o.bottom,oldH=o.h\n   if(o.kind==='side'||o.lift)Object.assign(o,obstacleState(o,this.time))"),
 ("const probe={...o,x:oldX+(o.x-oldX)*t}","const probe={...o,x:oldX+(o.x-oldX)*t,bottom:(oldBottom??0)+((o.bottom??0)-(oldBottom??0))*t,h:oldH+(o.h-oldH)*t}"),
 (" function landmark(z){",""" function wallLinks(n){
  const sectionData=section(n),links=[]
  for(const wall of sectionData.spots.filter(s=>s.type==='wall')){
   const start=wall.z+wall.len+3
   const end=Math.min((n+1)*blockSize-3,...sectionData.cars.filter(c=>c.z>start).map(c=>c.z-6))
   if(end-start>=8)links.push({...wall,z:start,len:Math.min(15,end-start),linked:true,name:'接续墙面',base:1200})
  }
  return links
 }
 function landmark(z){"""),
 ("return {spiral,port,lineHeight,park,roof,span,light,stairs,street,railX,seed,","return {spiral,port,lineHeight,park,roof,span,light,stairs,street,wallLinks,railX,seed,"),
 ("this.fromRail=null;this.crossWall","this.fromRail=null;this.fromWall=false;this.practiceNoCapture=false;this.crossWall"),
 ("this.launch('jump',5.65,{...g,base:g.base*(.36+.64*meters),grade:meters>.92?'Perfect':'Clean'});this.fromRail=g.z","this.launch('jump',5.65,{...g,base:g.base*(.36+.64*meters),grade:meters>.92?'Perfect':'Clean'});this.fromRail=g.z;this.fromWall=g.type==='wall'"),
 ("this.charge=this.compression=0;this.fromRail=null","this.charge=this.compression=0;this.fromRail=null;this.fromWall=false"),
 ("const candidates=this.coast?this.route.street(this.z):this.spots.filter(r=>r.len)","const candidates=this.coast?this.route.street(this.z):[...this.spots.filter(r=>r.len),...this.route.wallLinks(Math.floor(this.z/blockSize))]"),
 ("if(wall)return !this.wallKick&&this.x>=x-.15&&this.y>=.52&&this.y<=h+.65","if(wall)return (!this.wallKick||this.fromWall&&r.linked&&this.wallKick<.32)&&this.x>=x-.15&&this.y>=.52&&this.y<=h+.95"),
 ("name:wall?'贴墙滑行':swap&&r.name.includes('阶梯')?'空中换杆':r.name","name:wall?(swap&&this.fromWall?'空中换墙':'贴墙滑行'):swap&&r.name.includes('阶梯')?'空中换杆':r.name"),
 ("this.air=false;this.action=null;this.vy=this.lift=this.turn=this.vx=this.slide=0\n  this.say(this.grind.name,'辅助吸附'","this.air=false;this.action=null;this.wallKick=0;this.vy=this.lift=this.turn=this.vx=this.slide=0\n  this.say(this.grind.name,'辅助吸附'"),
 ("if(!this.coast&&this.spots.some(s=>s.type==='wall'","if(!this.coast&&[...this.spots,...this.route.wallLinks(Math.floor(this.z/blockSize))].some(s=>s.type==='wall'"),
 ("this.launch('jump',g.port?-2.6:1);this.fromRail=g.z","this.launch('jump',g.port?-2.6:1);this.fromRail=g.z;this.fromWall=g.type==='wall'"),
 ("while(this.boostBlock*160<=this.z+165)","while(this.boostBlock*160<=this.z+140)"),
 (" mistake(kind,distinct=false){"," mistake(kind,distinct=false){\n  if(this.practiceNoCapture)return false"),
 ("this.obstacleHits=0;this.extreme=","this.obstacleHits=0;this.matrixChain={id:-1,count:0,best:0};this.matrixFx=0;this.extreme="),
 ("if(o.extreme!=null)this.extreme.chain=0","if(o.extreme!=null)this.extreme.chain=0\n      if(o.matrix!=null)this.matrixChain={id:o.matrix,count:0,best:this.matrixChain.best}"),
 ("    this.avoided++\n    this.award","""    this.avoided++
    if(o.matrix!=null){
     const m=this.matrixChain
     if(m.id!==o.matrix){m.id=o.matrix;m.count=0}
     if(o.order===m.count+1&&(o.near||o.kind==='side')){m.count++;m.best=Math.max(m.best,m.count);this.matrixFx=.38}
     else m.count=0
    }
    this.award"""),
 (" advance(dt){"," advance(dt){\n  this.matrixFx=Math.max(0,this.matrixFx-dt)")
])
s=read('src/ride.js').replace("o.variant?{...o,x:o.baseX,w:o.w+o.motion}:o","o.kind==='side'?{...o,x:o.baseX,w:o.w+(o.motion??.65)}:o")
write('src/ride.js',s)
patch('src/world.js',[("for(const s of spots){","for(const s of [...spots,...route.wallLinks(n)]){")])
patch('src/scene.js',[
 ("const solid=new T.Group();root.add(solid)\n  if(o.variant)","const solid=new T.Group();root.add(solid)\n  const movingHead=o.lift?new T.Group():null,headBottom=o.bottom\n  if(movingHead)solid.add(movingHead)\n  if(o.variant)"),
 ("}else if(o.kind==='side'&&o.event){","""}else if(o.form==='container'){
   const w=o.w*2,d=o.depth*2,h=o.h
   gateMesh(solid,pressureGate,0,h*.5,0,w,h,d)
   for(let i=0;i<7;i++)for(const side of [-1,1])gateMesh(solid,gateTrim,(i-3)*w/7,h*.5,side*(d*.5-.015),.043,h*.85,.036)
   for(const side of [-1,1])gateMesh(solid,warningMat,0,h*.16,side*(d*.5-.01),w*.94,.14,.024)
   for(const x of [-w*.35,w*.35])gateMesh(solid,pressureLamp,x,h-.08,0,.18,.12,.20)
  }else if(o.kind==='side'&&o.event){"""),
 ("}else for(const part of obstacleParts({...o,x:0})){","""}else for(const [partIndex,part] of obstacleParts({...o,x:0}).entries()){
   const layer=movingHead&&partIndex===0?movingHead:solid
   const form=o.form,paint=form==='pipe'||form==='lift'?gateTrim:form==='sign'||form==='canopy'?cyanGate:form==='crate'||form==='curb'?pressureGate:o.event==='pressure'?pressureGate:o.kind==='side'?redGate:warningMat"""),
 ("gateMesh(solid,o.event==='pressure'?pressureGate:o.kind==='side'?redGate:warningMat,part.x,(part.h+bottom)/2,0,wide,h,o.depth*2)","gateMesh(layer,paint,part.x,(part.h+bottom)/2,0,wide,h,o.depth*2)"),
 ("const stripes=Math.max(3,Math.floor(wide/.42))","const stripes=form==='pipe'?6:form==='crate'?4:form==='canopy'||form==='sign'?3:Math.max(3,Math.floor(wide/.42))"),
 ("gateMesh(solid,i%2?darkGate:o.event==='pressure'?pressureLamp:brightGate,x,(part.h+part.bottom)/2,side*(o.depth+.009),wide/stripes*.88,h*.60,.015)","gateMesh(layer,i%2?darkGate:o.event==='pressure'?pressureLamp:brightGate,x,(part.h+part.bottom)/2,side*(o.depth+.009),wide/stripes*.88,h*.60,.015)"),
 ("for(const x of [-o.w*.8,o.w*.8])gateMesh(solid,pressureLamp","for(const x of [-o.w*.8,o.w*.8])gateMesh(movingHead??solid,pressureLamp"),
 ("return {root,solid,collapsed}","return {root,solid,collapsed,movingHead,headBottom}"),
 ("const {root,solid,collapsed}=entry,pt=","const {root,solid,collapsed,movingHead,headBottom}=entry,pt="),
 ("solid.visible=!o.hit;collapsed.visible=o.hit","if(movingHead)movingHead.position.y=o.bottom-headBottom\n   root.userData.bounds={depth:o.depth,w:o.w,h:o.postTop??o.h,z:o.z}\n   solid.visible=!o.hit;collapsed.visible=o.hit"),
 ("const orbit=spring('orbit',.12*","const kickOrbit=spring('wallExit',g.wallKick?.13:0,11)\n  const orbit=spring('orbit',kickOrbit+.12*"),
 ("const approach=g.coast&&g.air&&g.vy<0&&g.z%1280>599&&g.z%1280<606?ease((g.z%1280-599)/6)*ease(1-Math.abs(g.x-1.45)):0","const approach=g.coast&&g.air&&g.vy<0&&g.z%1280>599&&g.z%1280<606?ease((g.z%1280-599)/6)*ease(1-Math.abs(g.x-1.45)):g.air&&g.keys.has('g')&&g.snapAssist!=='off'?.26:0"),
 ("for(const entry of challengeNodes.values())if(entry.solid.visible&&camera.position.distanceTo(entry.root.position)<3.15&&entry.root.position.y+1.8>camera.position.y)entry.solid.visible=false","""for(const entry of challengeNodes.values()){
   const bounds=entry.root.userData.bounds
   if(!entry.solid.visible||!bounds||bounds.z>g.z+.5)continue
   entry.root.updateMatrixWorld(true)
   const local=entry.root.worldToLocal(camera.position.clone())
   if(Math.abs(local.x)<bounds.w+.6&&Math.abs(local.z)<bounds.depth+1.05&&local.y<bounds.h+.55&&local.y>-.4)entry.solid.visible=false
  }"""),
 ("const wall=g.coast?null:g.spots.find(s=>s.type==='wall'&&g.z>s.z-16&&g.z<s.z+s.len+22)\n  const safe=wall?ease((g.z-wall.z+16)/13)*ease((wall.z+wall.len+22-g.z)/13)*ease((-.45-g.x)/2.1):0","""const walls=g.coast?[]:[...g.spots,...g.route.wallLinks(Math.floor(g.z/80)),...g.route.wallLinks(Math.max(0,Math.floor(g.z/80)-1))].filter(s=>s.type==='wall'&&g.z>s.z-16&&g.z<s.z+s.len+22)
  const wall=walls[0]
  const safe=Math.max(0,...walls.map(w=>ease((g.z-w.z+16)/13)*ease((w.z+w.len+22-g.z)/13)))*ease((-.45-g.x)/2.1)"""),
 ("s.visible=!loop&&!!(gr||slide>.09||g.land>.08||g.scrape)","s.visible=!loop&&!!(gr||slide>.09||g.land>.08||g.scrape||g.matrixFx>0)")
])
patch('src/hud.js',[
 ("const hazard=g.nextObstacle?.(36)","const hazard=g.nextObstacle?.(Math.max(36,g.v*1.6+8))"),
 ("const label=hazard.event","const label=hazard.name?(kind==='jump'?jp:kind==='duck'?dk:st)+'   '+hazard.name+(hazard.matrixSize>1?' '+hazard.order+'/'+hazard.matrixSize:''):hazard.event"),
 ("1-gap/36","1-gap/Math.max(36,g.v*1.6+8)"),
 ("   const q=g.prompt()","   if(g.matrixFx>.02&&g.matrixChain.count>1)text('连续避障 × '+g.matrixChain.count,mid,h*.57,18,mint,'center',true,true)\n   const q=g.prompt()")
])
patch('src/main.js',[
 (" if(game.mode==='escape'&&hazard&&hazard.z-game.z<Math.max(29,game.v*1.15)){",""" // Escape showcase uses the safe gap between independently moving trains.
 if(game.mode==='escape'&&game.coast&&game.z%1280>=878&&game.z%1280<948){
  const error=-.85-game.x-game.vx*.13
  for(const [key,sign] of [['a',-1],['d',1]])if(sign*error>.12)game.press(key);else game.release(key)
  for(const key of [' ','g','c','shift','k'])game.release(key)
  return
 }
 if(game.mode==='escape'&&hazard&&hazard.z-game.z<Math.max(29,game.v*1.15)){""")
])
patch('src/menu.js',[
 (" ['harbor','潮汐货港','1120 m','练习滑杆、雨棚弹跳和渡轮连段。']"," ['harbor','潮汐货港','1120 m','练习滑杆、雨棚弹跳和渡轮连段。'],\n ['matrix','障碍矩阵','680 m','连续跃过货箱、下蹲避让悬挂牌、闪避横移货箱。'],\n ['lift','动态升降梁','2762 m','下蹲穿越升降横梁，随后闪避横穿电车。']"),
 ("const escape=id==='train'||id==='extreme'","const escape=['train','extreme','matrix','lift'].includes(id)"),
 ("harbor:{z:1120,v:16,x:2.55,coast:true}","harbor:{z:1120,v:16,x:2.55,coast:true},matrix:{z:680,v:18,x:0,coast:false},lift:{z:2762,v:18,x:0,coast:false}"),
 ("if(escape){g.pursuit.z=g.z-28;g.pursuit.grace=5;g.obstacleStream();g.pickupStream();g.boostStream()}","if(escape){g.pursuit.z=g.z-28;g.pursuit.grace=5;g.obstacleStream();g.pickupStream();g.boostStream()}\n if(id==='matrix'||id==='lift'){g.started=false;g.practiceNoCapture=true;g.pursuit.grace=100}")
])
for f in ['src/menu.js','index.html','src/hud.js','package.json','build.mjs']:
 write(f,read(f).replace('8.2','8.3'))
s=read('build.mjs')+r"""
// Direct practice routes share the normal game and existing world.
for(const [id,title] of [['matrix','障碍矩阵练习'],['lift','动态升降梁练习']]){
 const focused=practice.replace('动作练习 · ',title+' · ').replace(/Object.assign\(game,new Ride\(3101\),\{z:517[^\n]+/, 'Object.assign(game,newPractice('+JSON.stringify(id)+'))')
 write('dist/疾速滑行-v8.3-'+title+'.html',focused)
}
"""
write('build.mjs',s)
for p in Path('tests').glob('*.mjs'):
 s=read(p).replace('v8.2-','v8.3-')
 if p.name=='controls81.mjs':s=s.replace('expected=[920,978,517,253,1120]','expected=[920,978,517,253,1120,680,2762]').replace("i<2?'escape':'free'","i<2||i>=5?'escape':'free'")
 write(p,s)
s=read('README.md').replace('**v8.2 · 流畅接滑**','**v8.3 · 障碍矩阵**').replace('releases/tag/v8.2','releases/tag/v8.3').replace('五处直达练习','七处直达练习').replace('街头特技、潮汐货港。','街头特技、潮汐货港、障碍矩阵、动态升降梁。')
s=s.replace('## v8.2 流畅接滑',"""## v8.3 障碍矩阵

- 12 种障碍造型、六种随机动作顺序；跳跃、下蹲和动态侧闪之间限制最小间距，保留外侧通路。
- 升降横梁和横移货箱共用渲染及连续碰撞参数；动态提示距离跟随速度，成功连段反馈粒子。
- 新增双段墙面接续、按住接滑并转向完成空中换墙，离墙镜头平滑过渡。
- 两个新专项练习支持自由重试，不会因失误被抓。

[障碍矩阵练习](https://vicky02aaa.github.io/MoNiHuaBan/matrix.html) · [升降梁练习](https://vicky02aaa.github.io/MoNiHuaBan/lift.html) · [新版演示视频](https://github.com/vicky02aaa/MoNiHuaBan/releases/tag/v8.3)

![障碍矩阵](https://raw.githubusercontent.com/vicky02aaa/MoNiHuaBan/main/media/v8.3/matrix.png)

| 跳跃 | 动态下蹲 | 空中换墙 |
| --- | --- | --- |
| ![跳跃](https://raw.githubusercontent.com/vicky02aaa/MoNiHuaBan/main/media/v8.3/jump.png) | ![升降梁](https://raw.githubusercontent.com/vicky02aaa/MoNiHuaBan/main/media/v8.3/lift.png) | ![换墙](https://raw.githubusercontent.com/vicky02aaa/MoNiHuaBan/main/media/v8.3/wall-transfer.png) |

## v8.2 流畅接滑""")
write('README.md',s)
for n,entry in {'MEMORY.md':'v8.3 障碍矩阵：十二种设施、双墙接驳、两处专项练习，待远端验证。','决策点.md':'用户确认 v8.3–v9.0 分阶段开发；本阶段新增障碍矩阵、动态设施、转向接墙、保留无限地图与双键位。','事实.md':'v8.3 在 v8.2 基线重建；本地设备连接中断前 12 项新增专项通过，远端继续验收。','待办.md':'v8.3：完整回归、真实 Chromium、README、Pages、Release。'}.items():
 with (Path('MEMORY')/n).open('a',encoding='utf8') as f:f.write('\n2026-12-28 '+entry+'\n')

patch('src/ride.js',[
("""    const gate=!p.coast&&this.obstacles.find(o=>!o.hit&&Math.abs(p.z-o.z)<o.depth+.94&&obstacleOverlap(o,p.x,0,1.9,.48))
    if(gate)p.x=gate.kind==='side'?-Math.sign(gate.baseX)*3.45:-3.45""","""    // Return on a collision-free road position, including moving vehicles and trains.
    const width=p.coast?Math.max(1.3,this.route.pavement(Math.max(0,p.z)).branch-.65):3.5
    const lanes=[clamp(-2,-width,width),clamp(2,-width,width),-width,width,0]
    let found=false
    for(let back=0;back<=36&&!found;back+=.5){
     const z=this.z-18-back
     for(const x of lanes)if(this.patrolClear(p,z,x)){p.z=z;p.x=x;found=true;break}
    }
    // If no location is clear yet, stay out of view until the next retry.
    if(!found){p.respite=.5;return}
    p.gap=p.nearest=this.z-p.z""")
])
write('README.md',read('README.md').replace('[v8.1 Release](https://github.com/vicky02aaa/MoNiHuaBan/releases/tag/v8.3)','[v8.3 Release](https://github.com/vicky02aaa/MoNiHuaBan/releases/tag/v8.3)'))
