import {tourNotice} from './tour/obstacles.js'
import {clamp,pickupSpecs,challengeSpecs} from './ride.js'
export function overlay(canvas,label=k=>({' ':'空格',j:'左键',k:'右键',escape:'Esc',backspace:'Backspace'}[k]||k.toUpperCase())){
 const key=k=>label(k).replace('鼠标','')
 const c=canvas.getContext('2d'),ink='#242541',light='#fffdf5',gold='#ffdd8e',mint='#a5f6e4',red='#f06c87'
 function text(str,x,y,s,col=light,align='left',italic=false,shadow=false){
  c.save();c.fillStyle=col;c.textAlign=align;c.textBaseline='middle'
  c.font=(italic?'italic ':'')+'900 '+s+'px "Arial Black",Arial,"Microsoft YaHei",sans-serif'
  if(shadow){c.shadowColor='#07245299';c.shadowBlur=7;c.shadowOffsetY=3}
  c.fillText(str,x,y);c.restore()
 }
 function bar(x,y,w,h,fill,tilt=0){
  c.beginPath();c.moveTo(x+tilt,y);c.lineTo(x+w+tilt,y);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath();c.fillStyle=fill;c.fill()
 }
 function round(x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 const fmt=n=>Math.round(n).toLocaleString('en-US')
 function chip(k,x,y,w){
  bar(x,y,w,30,light,4);text(k,x+w/2+2,y+16,16,ink,'center',true)
 }
 return function(g,t,best,career){
  const W=canvas.width,H=canvas.height
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);if(g.menuOpen)return
  const scale=Math.min(W/1060,H/720),w=W/scale,h=H/scale,mid=w*.5
  c.scale(scale,scale)
  const sun=c.createRadialGradient(w*.78,h*.09,0,w*.78,h*.09,w*.55)
  sun.addColorStop(0,'#ffe7ac32');sun.addColorStop(.55,'#ffb69c0c');sun.addColorStop(1,'#fa949800')
  c.fillStyle=sun;c.fillRect(0,0,w,h)
  if(g.v>13&&!g.paused){
   c.save()
   c.strokeStyle='rgba(225,249,255,'+Math.min(.42,(g.v-13)*.046)+')'
   for(let i=0;i<32;i++){
    let a=i*2.399,k=(t*1.57+i*.631)%1
    const dx=w*.58*Math.cos(a),dy=h*.68*Math.sin(a)
    c.lineWidth=.7+1.1*k;c.beginPath()
    c.moveTo(mid+dx*(.7+k*.28),h*.43+dy*(.7+k*.28))
    c.lineTo(mid+dx*(.74+k*.38),h*.43+dy*(.74+k*.38));c.stroke()
   }
   c.restore()
  }
  const dark=c.createLinearGradient(0,0,0,176);dark.addColorStop(0,'#211d49a8');dark.addColorStop(1,'#211d4900')
  bar(0,0,w,176,dark)
  bar(31,31,46,23,red,6);text('∞',56,42,29,light,'center',true)
  text('疾 光   /   10.0',91,43,16,light,'left',true,true)
  const points=fmt(g.total),size=Math.min(54,470/points.length)
  text(points,32,88,size,light,'left',true,true)
  text('PTS',46+(points.replace(/,/g,'').length*.59+(points.split(',').length-1)*.29)*size,99,14,gold,'left',true,true)
  if(g.count){
   bar(30,124,187,31,ink,6)
   text(g.chain+' 连   ×'+g.mult.toFixed(1),45,140,16,mint)
   text('+'+fmt(g.combo),205,140,18,light,'right',true)
  }
  text('最高锁分  '+fmt(best),35,g.count?177:135,15,light,'left',false,true)
  if(career&&g.started&&!g.paused&&!g.pursuit?.caught){const m=career.mission(g.mode),y=g.line.count>=2?(g.count?230:188):(g.count?190:148);bar(31,y,220,47,'#19344be8',5);text('Lv.'+career.level+'  '+m.name,43,y+12,14,mint);text(career.toast&&g.time-career.toast.time<2.5?'完成 +'+career.toast.reward+' XP':Math.floor(m.progress)+' / '+m.goal,239,y+30,13,light,'right');bar(31,y+44,220*clamp(m.progress/m.goal,0,1),3,mint,2)}
  if(g.line.count>=2){const l=g.line,y=g.count?194:152;bar(31,y,186,27,'#17384de8',5);text('极限连线 ×'+l.count,43,y+13,15,l.tier===3?gold:mint);text(l.left.toFixed(1)+'s',205,y+13,14,light,'right',true);bar(31,y+27,186*l.left/5,3,mint,2)}
  text(String(Math.floor(g.v*3.6)).padStart(2,'0'),w-106,56,50,light,'right',true,true)
  text('km/h',w-35,67,18,light,'right',true,true)
  const distance=g.distance<1000?Math.floor(g.distance)+' m':(Math.floor(g.distance/10)/100).toFixed(2)+' km'
  if(g.tour){
   const area=g.route.regionAt(g.z)
   bar(w-312,91,275,36,'#17233ce8',7)
   text(String(area.index+1).padStart(2,'0'),w-282,110,17,gold,'center',true)
   bar(w-263,99,1.5,20,'#638da2')
   bar(w-312,127,275,3,'#173b50',1)
   bar(w-312,127,275*(g.z%640)/640,3,mint,1)
  }else bar(w-274,91,237,36,'#242541dd',7)
  const uSea=g.z%1280
  text(g.loop!=null?'螺旋速降':g.route.expansion(g.z,g.coast)?.name??(g.coast&&uSea>=1122&&uSea<1246?'潮汐货港':g.coast&&uSea>=800?(uSea<880?'潮汐商街':uSea<960?'海湾地铁站':uSea<1120?'鲸落隧道':uSea<1190?'海岸铁路':'跨海大桥'):g.coast?(g.route.pavement(g.z).bend?(g.z%1280<480?"内环近道":"观景外环"):g.route.pavement(g.z).shop?"潮见横丁":"湖上支线"):g.route.label(g.z)),w-254,110,15,mint)
  text(distance,w-47,110,20,light,'right',true)
  if((g.pump||g.charge)&&!(g.duck>.1&&g.nextObstacle?.(18)?.kind==='duck')){
   bar(w-208,143,170,29,ink,6)
   text(g.pump?'压坡加速':g.charge>=1?'蓄满   ·   '+key(' ')+' 起跳':'蓄力  '+Math.round(g.charge*100)+'%',w-123,158,15,g.pump?mint:gold,'center')
   bar(w-208,172,170*g.charge,4,gold,3)
  }else if(g.stroke){
   bar(w-208,143,170,29,ink,6)
   text(key('shift')+'   蹬地  × '+g.strokes,w-120,158,15,g.impulse>.1?gold:mint,'center')
   bar(w-208,172,170*g.stroke,4,gold,3)
  }
  const p=g.pursuit
  if(p){
   const gap=p.nearest??p.gap,team=1+p.wings.length,bx=mid-113,by=34
   bar(bx,by,226,54,'#182038df',5)
   text(p.caught?'已被抓捕':p.strikes?'危险 · '+Math.ceil(p.warning)+'秒':'追捕中 · '+g.difficultyProfile.name,mid,by+16,20,p.strikes?red:mint,'center',true)
   text(p.respite>0?'甩开追兵 · '+Math.ceil(p.respite)+'s':p.caught?'追捕结束':('追兵 '+team+' 名 · '+gap.toFixed(1)+' m'),mid,by+42,15,gap<5?red:mint,'center')
   if(!p.respite&&!p.caught)bar(bx,by+55,226*clamp(1-gap/32,0,1),4,gap<5?red:gold,2)
   if(g.extreme?.chain>0&&g.extreme.chain<3&&g.coast&&g.z%1280>=984&&g.z%1280<1036)text('检修捷径 '+g.extreme.chain+'/3',mid,by+88,14,gold,'center',true,true)
   if(g.avoided||g.obstacleHits)text('闪避 '+g.avoided+'    碰撞 '+g.obstacleHits,mid,by+70,14,light,'center',false,true)
   if(p.time<1.6&&!p.caught&&g.ttl<=0)text('追捕开始 · '+key('w')+' 滑行 / '+key(' ')+' 跳 / '+key('c')+' 蹲',mid,h*.24,20,gold,'center',true,true)
  }
  if(g.started&&!g.paused&&!p?.caught&&g.mode==='escape'){
   const b=g.roadBoost
   if(b.left>0){
    bar(w-208,182,170,29,'#12394ee6',6);text('疾驰 ×'+b.chain+'  '+b.left.toFixed(1)+'s',w-124,197,15,mint,'center',true)
    bar(w-208,211,170*b.left/2.8,3,mint,3)
   }
   if(g.crisis){
    const e=g.crisis;bar(w-287,223,250,51,'#30243de9',5)
    text(e.name+'  '+e.progress+'/'+e.count+'  ·  '+Math.ceil(e.left)+'s',w-162,238,15,gold,'center',true)
    text('无碰撞连续通过 · '+pickupSpecs[e.reward].name,w-162,258,13,mint,'center')
    bar(w-287,274,250*clamp(e.left/e.duration,0,1),3,gold,3)
   }else if(g.crisisResult){const e=g.crisisResult;text(e.name+(e.won?' · 奖励已领取':' · 已错过'),w-155,238,15,e.won?mint:light,'center',true,true)}
   else if(g.challenge){
    const c=g.challenge,s=challengeSpecs[c.kind]
    bar(w-274,223,237,30,'#182038e4',5);text((c.kind==='stunt'?'1冲刺 + 2特技':s.name)+'  '+Math.floor(c.progress||0)+'/'+c.goal+'  ·  '+Math.ceil(c.left)+'s',w-155,238,15,gold,'center',true)
    bar(w-274,253,237*clamp(c.left/s.duration,0,1),3,mint,3)
   }else if(g.challengeResult){const r=g.challengeResult;text(r.name+(r.won?' · 完成奖励':' · 已结束'),w-155,238,15,r.won?mint:light,'center',true,true)}
  }
  if(g.started&&!g.paused&&!p?.caught){
   const s=g.skill,bx=32,by=h-107
   bar(bx,by,233,76,'#142039e6',5)
   text('蓄能',bx+12,by+13,15,mint)
   text(Math.floor(s.energy)+' / 100',bx+220,by+13,16,light,'right',true)
   bar(bx+11,by+24,211,6,'#34445d',2);bar(bx+11,by+24,211*s.energy/100,6,'#7ce7e2',2)
   const state=(kind,cost)=>s.active===kind?s.left.toFixed(1)+'s':s.cooldown[kind]>.01?Math.ceil(s.cooldown[kind])+'s':s.active?'等待':s.energy>=cost?'就绪':cost+' 能量'
   const active=(kind,cost)=>s.active===kind?gold:s.energy>=cost&&!s.active&&s.cooldown[kind]<.01?mint:'#aab5ca'
   text(key('f')+'  冲刺',bx+12,by+45,14,active('dash',50));text(state('dash',50),bx+109,by+45,13,active('dash',50),'right')
   text(key('r')+'  护盾',bx+12,by+64,14,active('shield',40));text(state('shield',40),bx+109,by+64,13,active('shield',40),'right')
   if(s.dodgeChain>1)text('闪避 ×'+s.dodgeChain,bx+220,by+57,13,gold,'right',true)
   const it=g.items,activeItems=Object.entries(it.buff).filter(([k,v])=>v>0)
   if(g.mode==='escape'){
    let y=by-28
    if(it.count)text('道具  '+it.count+(it.riskChain===2?'  ·  琉璃双连':''),bx+8,y+12,14,mint)
    for(const [key,left] of activeItems){
     y-=27;const spec=pickupSpecs[key],col='#'+spec.color.toString(16).padStart(6,'0')
     bar(bx,y,233,23,'#142039d1',5);text(spec.name,bx+10,y+12,13,col);text(left.toFixed(1)+'s',bx+222,y+12,13,light,'right',true);bar(bx,y+21,233*left/spec.duration,2,col)
    }
    if(it.fx>0&&it.last){const spec=pickupSpecs[it.last];text(spec.desc,bx+230,by-16,13,gold,'right',false,true)}
   }
  }
  if(p?.caught){
   bar(0,0,w,h,'#10182aab')
   bar(mid-215,h*.5-130,430,260,ink,12)
   text('被追上了',mid,h*.5-77,42,light,'center',true)
   text('坚持 '+Math.floor(p.time)+' 秒  ·  甩开 '+p.escapes+' 次  ·  '+distance,mid,h*.5-13,18,mint,'center')
   text(key('backspace')+'  再挑战',mid,h*.5+48,23,gold,'center',true)
   text(key('m')+'  玩法选择',mid,h*.5+93,18,light,'center')
  }else if(!g.started){
   const veil=c.createLinearGradient(0,h*.48,0,h)
   veil.addColorStop(0,'#231d4300');veil.addColorStop(1,'#221739bb')
   c.fillStyle=veil;c.fillRect(0,h*.48,w,h*.52)
   text(g.departure?g.route.regionAt(g.z).name:'樱 海 来 风',44,h-176,48,light,'left',true,true)
   text(g.departure?'W O R L D    /    T O U R':'S A K U R A    /    C O A S T',49,h-136,15,'#ffe3cb','left',false,true)
   let x=mid,y=h-138
   bar(x-144,y,288,55,ink,12);bar(x-144,y,9,55,mint,12)
   chip(key('w'),x-109,y+12,41);text('按住滑行出发',x-47,y+28,22)
   text('››',x+103+Math.sin(t*5)*3,y+26,28,gold,'center',true)
   bar(x-453,h-61,906,42,'#242541e8',9)
   text(key('shift')+' 蹬地    '+key('a')+' / '+key('d')+' 转向    '+key('s')+' 刹车    '+key('c')+' 压坡    '+key(' ')+' 跳跃    '+key('j')+' 翻板    '+key('k')+' 漂移    '+key('g')+' 接滑',x,h-39,14,light,'center')
  }else if(g.paused){
   bar(0,0,w,h,'#061b36a0')
   bar(mid-234,h*.5-162,468,324,ink,23);bar(mid-213,h*.5-162,462,7,mint,1)
   text('已暂停',mid,h*.5-95,40,light,'center',true)
   text(key('escape')+'   继续滑行',mid,h*.5-24,25,gold,'center',true)
   text('特技  '+fmt(g.hit)+'     最长连招  '+fmt(g.bestChain)+'     里程  '+distance,mid,h*.5+32,17,light,'center')
   bar(mid-123,h*.5+78,246,42,red,8);text(key('backspace')+'   重新挑战',mid,h*.5+99,18,light,'center')
  }else{
   const stage=g.tour?.stage,event=stage?.active
   if(event&&!event.settled){
    const x=w-314,y=221,flash=stage.impact>0
    const next=event.gates.find(o=>!o.resolved&&!o.hit)
    const label=event.failed?'失误':event.phase<2?'预警':'突发'
    const hint=event.gates.length===1?event.gates[0].name:event.spec.hint
    bar(x,y,279,62,'#172135eb',7);bar(x+1,y,57,29,flash?gold:red,6)
    text(label,x+32,y+15,15,flash?ink:light,'center',true)
    text(event.spec.name,x+68,y+15,17,light,'left',true)
    text(event.clear+' / '+event.gates.length,x+268,y+15,15,mint,'right',true)
    text(hint,x+14,y+45,14,gold)
    if(next)text(Math.max(0,Math.ceil(next.z-g.z))+' m',x+265,y+45,14,mint,'right',true)
    bar(x,y+62,279*clamp((g.z-event.start+52)/206,0,1),3,red,2)
   }else if(stage?.outcome){
    const o=stage.outcome
    text(o.name+(o.won?' · 顺利通过':' · 已错过'),w-168,243,16,o.won?mint:gold,'center',true,true)
   }
   const lines=g.tour?.lines,cue=g.display?.values.hints==='hazard'?null:lines?.cue(g)
   if(cue){
    const {line,part,act,gap}=cue
    const x=line.side<0?31:w-267,y=h*.485
    const ready=act==='pop'&&gap<2.8
    const dir=line.side<0?'← '+key('a'):key('d')+' →'
    const hold=g.snapAssist==='off'?'落下时按':'按住'
    const name=act==='turn'?dir+'   '+line.name:line.name+'    '+Math.max(0,lines.progress)+' / '+line.parts.length
    const detail=act==='turn'?'特技入口 · '+Math.ceil(gap)+' m':
     act==='catch'?hold+' '+key('g')+'   '+part.name:
     act==='land'?'落向 '+part.name:act==='pop'?(ready?key(' ')+' 现在起跳':key(' ')+' 起跳 · '+Math.ceil(gap)+' m'):'顺坡起跳'
    bar(x,y,230,55,'#162842df',6)
    text(name,x+17,y+15,16,lines.flash?gold:mint,'left',true)
    text(detail,x+17,y+37,15,ready?gold:light)
    const f=act==='turn'?1-gap/59:act==='pop'?1-gap/part.len:lines.progress/line.parts.length
    bar(x,y+55,230*clamp(f,0,1),4,ready?gold:mint,3)
   }
   const slalom=g.tour?.slalom,race=slalom?.race
   if(race&&!race.done&&!cue&&race.marks[0].z-g.z<58&&g.display?.values.hints!=='hazard'){
    const target=race.marks[race.next],d=target.x-g.x
    const x=31,y=h*.485,dir=Math.abs(d)<.88?'保持方向':d<0?'← '+key('a')+' 向左':key('d')+' → 向右'
    bar(x,y,211,51,'#162842df',6)
    text('追光门   '+race.next+' / 3',x+15,y+14,16,gold,'left',true)
    text(dir+'   '+Math.ceil(target.z-g.z)+' m',x+15,y+35,15,slalom.flash?gold:mint)
    for(let i=0;i<3;i++)bar(x+i*72,y+51,67,4,i<race.next?gold:'#576779',3)
   }
   const alertDistance=g.tour?tourNotice(g.v,9):Math.max(36,g.v*1.6+8)
   const hazard=g.nextObstacle?.(alertDistance)
   if(hazard){
    const gap=Math.max(0,hazard.z-g.z),kind=hazard.kind,ready=g.tour&&kind==='deck'?g.tour.deckImpulse(g,hazard)>0:gap<Math.max(7,g.v*.42)
    const jp=key(' '),dk=key('c'),st=key('a')+' / '+key('d')
    const trip=kind==='deck'?(ready?jp+' 现在起跳':jp+' / '+st):kind==='duck'?dk:kind==='jump'?jp:['slow','wind','side','ice'].includes(kind)?st:key('w')
    const label=g.tour?trip+'   '+hazard.name:hazard.name?(kind==='jump'?jp:kind==='duck'?dk:st)+'   '+hazard.name+(hazard.matrixSize>1?' '+hazard.order+'/'+hazard.matrixSize:''):hazard.event==='pressure'?(kind==='jump'?jp+'   压力检修跨越':kind==='duck'?dk+'   检修低梁':st+'   避让检修车'):hazard.event==='station'?st+'   站台检修车':hazard.event==='work'?(kind==='jump'?jp+'   施工围挡':kind==='duck'?dk+'   施工低梁':st+'   施工避让'):kind==='jump'?jp+'   跃过围挡':kind==='duck'?dk+'   下蹲穿越':hazard.variant==='tram'?st+'   电车穿越':hazard.variant==='van'?st+'   车辆封路':st+'   侧向闪避'
    bar(mid-160,h-112,320,36,'#182038e9',6);text(label,mid,h-94,19,ready?gold:mint,'center',true)
    bar(mid-160,h-73,320*clamp(1-gap/alertDistance,0,1),4,ready?gold:mint,3)
    text(Math.ceil(gap)+' m',mid+181,h-94,15,light,'left',true)
   }
   if(!cue&&g.grind&&!hazard)text('接滑中 · '+g.grind.name,mid,h*.64,16,mint,'center',true,true)
   else if(!cue&&g.air&&g.keys.has('g')&&g.snapAssist!=='off'&&!hazard)text(key('g')+'  特技接滑 · 寻找设施',mid,h*.64,16,mint,'center',true,true)
   if(g.matrixFx>.02&&g.matrixChain.count>1)text('连续避障 × '+g.matrixChain.count,mid,h*.57,18,mint,'center',true,true)
   const q=g.prompt()
   if(q&&!hazard){
    let x=q.type==='wall'?Math.max(110,mid-365):mid+245,y=h*.43,k=q.key.split('').map(key).join(' + ')
    round(x,y,48,'#0d2547ec')
    c.strokeStyle='#ffffffaa';c.lineWidth=2;c.beginPath();c.arc(x,y,48,0,7);c.stroke()
    c.strokeStyle=q.delta<.3?gold:mint;c.lineWidth=5;c.beginPath();c.arc(x,y,48+q.delta*24,0,7);c.stroke()
    text(k,x,y+1,k.length>3?14:23,q.delta<.3?gold:light,'center',true)
    bar(x-79,y+86,158,33,ink,6);text(q.name,x,y+103,17,light,'center')
   }
   if(g.ttl>0){
    c.save();c.globalAlpha=clamp(g.ttl*5,0,1)
    text(g.grade,mid,h*.192,37,gold,'center',true,true)
    text(g.msg,mid,h*.192+37,20,light,'center',false,true)
    c.restore()
   }
   if(g.coast&&uSea>1146&&uSea<1172&&g.x>1&&!g.grind){
    bar(mid-110,h-65,220,34,ink,6)
    text(key('g')+'   扶手接滑线',mid,h-48,16,mint,'center')
   }
   if(g.balanceTime>.16){
    bar(mid-91,h-102,182,30,ink,6)
    text((g.noseBalance?'前轮':'后轮')+'平衡   '+g.balanceTime.toFixed(1)+' s',mid,h-87,16,mint,'center')
   }
   if(g.z<45&&!hazard){
    bar(mid-198,h-65,396,34,'#242541d9',7)
    text(key('j')+' / '+key('e')+' 后前轮平衡   ·   空中 '+key('q')+' / '+key('e')+' 转板   ·   '+key(' ')+' 收板',mid,h-48,16,light,'center')
   }
   if(g.display?.values.counter==='on'){
    const label={high:'高',medium:'中',low:'低'}[g.display.active]
    text((g.display.fps??'–')+' FPS   ·   画质'+label,w-30,h-54,13,mint,'right',true,true)
   }
   text(key('m')+'  玩法选择     /     '+key('escape')+'   暂停     /     '+key('backspace')+'   重来',w-30,h-28,13,light,'right',true,true)
  }
 }
}
