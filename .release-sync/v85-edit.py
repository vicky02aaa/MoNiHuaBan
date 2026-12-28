from pathlib import Path
def read(f):return Path(f).read_text(encoding='utf-8')
def write(f,s):Path(f).write_text(s,encoding='utf-8')
def patch(f,pairs):
 s=read(f)
 for a,b in pairs:
  if a not in s:raise ValueError(f+' missing '+a[:100])
  s=s.replace(a,b,1)
 write(f,s)
patch('src/ride.js',[
("const switchback=z=>z%period>=320&&z%period<640","""const switchback=z=>z%period>=320&&z%period<640
export const expansionSpecs=Object.freeze({
 mountain:Object.freeze({id:'mountain',name:'云岭盘山道',color:0xffcf72}),
 construction:Object.freeze({id:'construction',name:'高架施工区',color:0xffa257}),
 roof:Object.freeze({id:'roof',name:'天台捷径',color:0xff83c9}),
 maintenance:Object.freeze({id:'maintenance',name:'地铁检修区',color:0x76f9e8})
})
export function expansionAt(z,coast=false){
 if(z<0||Math.floor(z/period)%2!==1)return null
 const u=z%period
 if(u>=160&&u<480)return expansionSpecs.mountain
 if(u>=640&&u<800)return coast?expansionSpecs.roof:expansionSpecs.construction
 if(coast&&u>=960&&u<1120)return expansionSpecs.maintenance
 return null
}"""),
("const road=z=>elevation(z)+.21*profile(z,true)+2.8*ease((31-z)/22)","""const road=z=>elevation(z)+.21*profile(z,true)+2.8*ease((31-z)/22)
  +(expansionAt(z)?.id==='mountain'?1.8*Math.sin(Math.PI*(z%period-160)/320)**2:0)"""),
("if(n<8)return {spots:spots.filter(s=>s.z>=start&&s.z<end),cars:cars.filter(c=>c.z>=start&&c.z<end),area,label}","""if(n<8)return {spots:spots.filter(s=>s.z>=start&&s.z<end),cars:cars.filter(c=>c.z>=start&&c.z<end),area,label}
  const zone=expansionAt(start+2)
  if(zone?.id==='mountain'&&n%16===2)return {spots:[{z:start+24,x:-3.45,name:'山脊长杆',type:'rail',key:'g',base:1100,len:28,h:.69}],cars:[{z:start+65,x:3.6}],area,label:zone.name}
  if(zone?.id==='construction'){
   const second=n%16===9
   return {spots:[{z:start+(second?52:18),x:-3.45,name:second?'钢架滑杆':'施工滑台',type:second?'rail':'ledge',key:'g',base:850,len:second?16:18}],cars:[{z:start+74,x:3.65}],area,label:zone.name}
  }"""),
("const span=z=>spans.find(s=>z%1280>=s.start&&z%1280<s.end)","""const roofLink={id:'roofLink',start:753,end:759,left:1.35,right:4.9,h:t=>3.5-.65*ease(t)}
 const span=z=>expansionAt(z,true)?.id==='roof'&&z%period>=roofLink.start&&z%period<roofLink.end?roofLink:spans.find(s=>z%1280>=s.start&&z%1280<s.end)"""),
("return {spiral,port,lineHeight,park,roof,span,light,stairs,street,wallLinks,railX,seed,","return {expansion:expansionAt,spiral,port,lineHeight,park,roof,span,light,stairs,street,wallLinks,railX,seed,"),
("label:z=>names[landmark(z)]||styles[district(Math.floor(z/blockSize))]","label:z=>expansionAt(z)?.name||names[landmark(z)]||styles[district(Math.floor(z/blockSize))]"),
("if(id==='relaxed'&&block%3===2)return []","""if(expansionAt(base+80)?.id==='construction'){
  const entries=id==='relaxed'?[[54,'crate'],[106,'gantry']]:id==='extreme'?[[54,'crate'],[86,'gantry'],[118,'trolley']]:[[54,'crate'],[86,'gantry']]
  const items=entries.map(([offset,form],i)=>({...shape(obstacleForms[form].kind,base+offset,i,1),...obstacleForms[form],form,matrix:block,order:i+1,matrixSize:entries.length,event:'work',zoneId:'construction'}))
  if(validateObstacleMatrix(route,items))return items
 }
 if(id==='relaxed'&&block%3===2)return []"""),
(".concat(make(1074,3,'side',-3.55,.55,1.05,0,.36))",""".concat(make(1074,3,'side',-3.55,.55,1.05,0,.36))
  .concat(expansionAt(base+1068,true)?.id==='maintenance'?[{...make(1068,4,'duck',1.25,.62,1.56,1.26),...obstacleForms.lift,form:'lift',baseBottom:1.26,baseH:1.56,zoneId:'maintenance'}]:[])"""),
("this.matrixFx=0;this.extreme=","this.matrixFx=0;this.regionId=null;this.regionFx=0;this.extreme="),
("this.gainSkill(name,n,grade,big,source)","this.gainSkill(name,n,grade,big,source)\n  if(this.regionId&&grade!=='Sketchy'&&(big||source==='dodge'))this.regionFx=Math.max(this.regionFx,.65)"),
("this.crossWall=0;this.grind=info","this.crossWall=0;this.grind=info\n  if(this.regionId)this.regionFx=.8"),
("this.time+=dt;this.ttl-=dt;","const region=this.route.expansion(this.z,this.coast)\n  this.regionFx=Math.max(0,this.regionFx-dt)\n  if((region?.id??null)!==this.regionId){this.regionId=region?.id??null;this.regionFx=region?.id ? .9:0}\n  this.time+=dt;this.ttl-=dt;"),
])
# Simplify the region transition condition and keep its duration bounded.
write('src/ride.js',read('src/ride.js').replace("region?.id?.length?.valueOf()? .9:0","region?.id?.length?.valueOf()? .9:0").replace("region?.id?.length?.valueOf()? .9:0","region?.id?.length?.valueOf()? .9:0"))
patch('src/world.js',[
(" function* buildBlock(route,n){",""" // Expansion props are entirely outside the playable road envelope; road
 // interactions themselves come from the canonical section/obstacle definitions.
 function expansionDetails(route,z){
  const region=route.expansion(z),u=z%1280
  if(region?.id==='mountain'){
   const rock=0x607578,green=0x50876b,cream=0xffdc9b
   path(-10.8,-.55,z,7.2,2.5,2.02,rock)
   path(-7.3,.35,z,.42,1.55,2.02,0x889599)
   path(-7.3,1.16,z,.54,.12,2.02,cream)
   if(z%4===0){path(-7.5,2.27,z,.14,2.2,.14,0x3b5363);path(-7.5,3.3,z,.15,.08,4.01,cream)}
   if(z%10===0){
    for(let k=0;k<4;k++)shape(foothill,center(z)-14.2-k*3.1,road(z)+.5+k*2.1,z+k*1.6,6.6,6.2+k*2.1,10.6,k%2?rock:green)
    if(z%20===0)tree(center(z)-10.8,road(z)+1,z,false)
   }
   if(u===168||u===336||u===416)sign(center(z)-6.55,road(z)+3.25,z,3.5,.75,'云岭  ·  山道','#346259')
   if(u>=176&&u<=194&&u%4===0)path(-3.77,.04,z,.14,.02,3.92,0xffc369,0,true)
  }else if(region?.id==='construction'){
   const steel=0x4c5867,amber=0xffa43a,concrete=0x9fafa9
   path(-8.7,-.14,z,5.2,.29,2.01,concrete)
   path(-7.2,.85,z,.17,1.72,2.01,steel)
   path(-7.08,1.19,z,.10,.22,2.01,amber,0,true)
   if(z%4===0){path(-7.1,2.16,z,.12,2.45,.12,steel);path(-7.1,3.3,z,.14,.12,4.01,steel)}
   if(z%8===0){
    for(const x of [-10.4,-8.1])path(x,2.9,z,.16,5.8,.16,steel)
    for(const h of [2.7,5.6])path(-9.25,h,z,2.7,.18,2,amber)
    path(-9.25,4.15,z,3.26,.13,.12,steel,-.92)
    for(let i=0;i<3;i++)path(-12.1,.23+i*.3,z,2.1,.26,1.64,concrete)
   }
   if(u===674||u===734){
    for(const x of [-13,-12.2])path(x,7,z,.2,14,.2,amber)
    for(let i=1;i<=12;i++){path(-12.6,i*1.1,z,1.02,.12,.22,steel);path(-12.6,i*1.1,z,1.42,.13,.14,amber,.73)}
    path(-10,13.8,z,7.4,.36,.55,amber);path(-10,14.34,z,6.9,.14,.2,steel)
    path(-7.8,11,z,.05,5.2,.08,steel);path(-7.8,8.3,z,.37,.27,.37,amber)
   }
   if(u===686||u===722)sign(center(z)-6.5,road(z)+2.75,z,3.2,.74,u===686?'施工區  ·  跳':'施工區  ·  蹲','#9f5827')
   if(u>=684&&u<=756&&u%4===0)for(const x of [-4.18,4.18])path(x,.014,z,.2,.019,1.86,amber,0,true)
  }
 }
 function* buildBlock(route,n){"""),
("path(s.x,.4,z,.14,.79,.15,ink)","path(s.x,(s.h??.81)*.5,z,.14,(s.h??.81)-.02,.15,ink)"),
("path(s.x,.75,z,s.type==='rail'?.17:.92,.12,1.03,0xffac25)","path(s.x,(s.h??.81)-.06,z,s.type==='rail'?.17:.92,.12,1.03,0xffac25)"),
("const pavement=route.pavement(z)\n   path(0,-.046,z,2*pavement.main","const pavement=route.pavement(z)\n   expansionDetails(route,z)\n   path(0,-.046,z,2*pavement.main"),
("const walk=id==='walk',awning=id==='awning',terrace=id==='terrace'","const roofLink=id==='roofLink',walk=id==='walk',awning=id==='awning',terrace=id==='terrace'"),
("const color=awning?pink:walk||terrace?mint:orange","const color=roofLink?0xff87cc:awning?pink:walk||terrace?mint:orange"),
("walk?0x397488:terrace?0x397372:0x515670","roofLink?0x8f5678:walk?0x397488:terrace?0x397372:0x515670"),
("if(u===706)sign(center(z)+offset-3.12,road(z)+3.82,z,3.29,.75,'连廊  ↖','#167c83')","""if(u===706)sign(center(z)+offset-3.12,road(z)+3.82,z,3.29,.75,'连廊  ↖','#167c83')
      if(roofLink){
       for(const side of [-1,1])path(offset+2.65+side*.4,.045,z,.19,.026,1.16,0xffd5ee,side*.64,true)
       if(u===754)sign(center(z)+offset+3.05,road(z)+3.5,z,3.4,.72,'天台捷径  ↑','#93416f')
      }"""),
("const tube=u>=960&&u<1120,inside=u>=840&&u<960","""const tube=u>=960&&u<1120,inside=u>=840&&u<960
  if(route.expansion(z,true)?.id==='maintenance'){
   const amber=0xffbc55,blue=0x16425a
   for(const side of [-1,1]){
    path(side*5.71,.46,z,.18,.9,2.01,blue)
    path(side*5.85,.96,z,.16,.1,2.02,amber,0,true)
    if(u%8===0){
     path(side*6.14,.92,z,.72,1.75,1.28,0x375970)
     for(let i=0;i<3;i++)path(side*5.76,.55+i*.35,z,.04,.12,.86,i===2?0x6bffe4:amber,0,true)
     path(side*6.3,2.3,z,.14,4.55,.14,blue)
    }
   }
   if(u===1040||u===1064)board(1.25,4.8,4.0,.77,u===1040?'地铁检修区':'升降梁  ·  低姿','#735028')
  }"""),
])
patch('src/scene.js',[
("obstacleParts,pickupSpecs,metro,metroRoof}","obstacleParts,pickupSpecs,metro,metroRoof,expansionSpecs}"),
("const sparks=[]","const regionSparks=Object.fromEntries(Object.values(expansionSpecs).map(s=>[s.id,new T.MeshBasicMaterial({color:s.color,transparent:true,opacity:.87})]))\n const sparks=[]"),
("g.scrape||g.matrixFx>0)","g.scrape||g.matrixFx>0||g.regionFx>0)"),
("s.material=gr||g.scrape?s.userData.hot:spray","s.material=g.regionFx>0&&regionSparks[g.regionId]?regionSparks[g.regionId]:gr||g.scrape?s.userData.hot:spray"),
("let u=(i*.37+t*2.5)%1","let u=(i*.37+t*(g.regionFx>0?1.8:2.5))%1"),
("y+.13+u*(1-u)*((i%4)*.44)","y+.13+u*(1-u)*((i%4)*(g.regionFx>0?.85:.44))")
])
patch('src/menu.js',[
("['lift','动态升降梁','2762 m','下蹲穿越升降横梁，随后闪避横穿电车。']","""['lift','动态升降梁','2762 m','下蹲穿越升降横梁，随后闪避横穿电车。'],
 ['mountain','云岭盘山道','1452 m','穿过山地弯道，跳跃接山脊长杆。'],
 ['construction','高架施工区','1962 m','连续跳跃货箱并下蹲通过门架。'],
 ['maintenance','地铁检修区','2340 m','低姿穿过局部动态升降梁。'],
 ['roof','天台捷径','2032 m','跨越屋顶连桥，接雨棚后回到街道。']"""),
("['train','extreme','matrix','lift'].includes(id)","['train','extreme','matrix','lift','construction','maintenance'].includes(id)"),
("lift:{z:2762,v:18,x:0,coast:false}","lift:{z:2762,v:18,x:0,coast:false},mountain:{z:1452,v:15,x:-3.45,coast:false},construction:{z:1962,v:17,x:0,coast:false},maintenance:{z:2340,v:17,x:1.25,coast:true},roof:{z:2032,v:14,x:2.55,coast:true}"),
("g.y=g.roof=g.coast?g.route.park(g.z,g.x):0","g.y=g.roof=g.coast?Math.max(g.route.park(g.z,g.x),g.route.roof(g.z,g.x)):0"),
("if(id==='matrix'||id==='lift')","if(['matrix','lift','construction','maintenance'].includes(id))")
])
patch('src/hud.js',[
("text(g.loop!=null?'螺旋速降':g.coast","text(g.loop!=null?'螺旋速降':g.route.expansion(g.z,g.coast)?.name??(g.coast"),
(":'湖上支线'):g.route.label(g.z),w-254",":'湖上支线'):g.route.label(g.z)),w-254") if False else ("\"湖上支线\"):g.route.label(g.z),w-254","\"湖上支线\"):g.route.label(g.z)),w-254")
])
for f in ['src/menu.js','index.html','src/hud.js','package.json','build.mjs']:
 write(f,read(f).replace('8.4','8.5'))
patch('build.mjs',[("[['matrix','障碍矩阵练习'],['lift','动态升降梁练习']]","[['matrix','障碍矩阵练习'],['lift','动态升降梁练习'],['mountain','云岭练习'],['construction','施工练习'],['maintenance','检修练习'],['roof','天台练习']]")])
for f in Path('tests').glob('*.mjs'):
 s=read(f).replace('v8.4-','v8.5-')
 if f.name=='controls81.mjs':s=s.replace('expected=[920,978,517,253,1120,680,2762]','expected=[920,978,517,253,1120,680,2762,1452,1962,2340,2032]').replace("i<2||i>=5?'escape':'free'","[0,1,5,6,8,9].includes(i)?'escape':'free'")
 write(f,s)
# Keep all historic version sections; the current release link is updated.
s=read('README.md').replace('**v8.4 · 难度进阶**','**v8.5 · 地图拓展**').replace('releases/tag/v8.4','releases/tag/v8.5').replace('[v8.4 Release]','[v8.5 Release]').replace('七处直达练习','十一处直达练习')
s=s.replace('## v8.4 难度进阶',"""## v8.5 地图拓展

原有路线和开场保持不变，扩展区域每两个无限循环重复出现。山地与施工区位于主路，天台和地铁检修区是可选支线。

| 新区域 | 新互动 | 专项试玩 |
| --- | --- | --- |
| 云岭盘山道 | 新增山脊长杆、岩壁和护栏 | [进入](https://vicky02aaa.github.io/MoNiHuaBan/mountain.html) |
| 高架施工区 | 按难度生成货箱、门架、巡检车组合 | [进入](https://vicky02aaa.github.io/MoNiHuaBan/construction.html) |
| 地铁检修区 | 侧向可选动态升降梁、检修柜与信号灯 | [进入](https://vicky02aaa.github.io/MoNiHuaBan/maintenance.html) |
| 天台捷径 | 连接露台与雨棚的实体坡道 | [进入](https://vicky02aaa.github.io/MoNiHuaBan/roof.html) |

四区新增独立色彩粒子反馈。地图的路面高度、碰撞、专属特技设施与渲染使用同一套坐标；保留三档难度和自由操控。

![云岭盘山道](media/v8.5/mountain.png)

| 施工区 | 地铁检修区 | 天台捷径 |
| --- | --- | --- |
| ![](media/v8.5/construction.png) | ![](media/v8.5/maintenance.png) | ![](media/v8.5/roof.png) |

## v8.4 难度进阶""")
write('README.md',s)
for n,entry in {'MEMORY.md':'v8.5 地图拓展：四区交替出现，四个专项练习及区域彩色粒子。','决策点.md':'新地区与原有路线交替；场景装饰置于可玩范围之外，接滑、屋顶与障碍使用统一碰撞坐标。','事实.md':'山脊长杆、施工跳蹲组合、检修升降梁、屋顶接桥。','待办.md':'v8.5 进行完整回归、专场 Chromium 实测及发布。'}.items():
 with (Path('MEMORY')/n).open('a',encoding='utf8') as f:f.write('\n2026-12-28 '+entry+'\n')
