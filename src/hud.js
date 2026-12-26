import {clamp,finish,spots} from './ride.js'
export function overlay(canvas){
 const c=canvas.getContext('2d'),ink='#102641',light='#fffdf5',gold='#ffe34d',mint='#60ffe5',red='#ff542c'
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
 return function(g,t,best){
  const W=canvas.width,H=canvas.height
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H)
  const scale=Math.min(W/1060,H/720),w=W/scale,h=H/scale,mid=w*.5
  c.scale(scale,scale)
  const dark=c.createLinearGradient(0,0,0,176);dark.addColorStop(0,'#0b356654');dark.addColorStop(1,'#0b356600')
  bar(0,0,w,176,dark)
  bar(31,31,46,23,red,6);text('01',56,43,16,light,'center',true)
  text('潮 见 坂   /   SHIOMI',91,43,16,light,'left',true,true)
  text(fmt(g.total),32,88,54,light,'left',true,true)
  text('PTS',44+String(fmt(g.total)).replace(/,/g,'').length*31+(fmt(g.total).split(',').length-1)*14,99,14,gold,'left',true,true)
  if(g.count){
   bar(30,124,187,31,ink,6)
   text('连招  ×'+g.count,45,140,16,mint)
   text('+'+fmt(g.combo),205,140,18,light,'right',true)
  }else text('最高分  '+fmt(best),35,135,15,light,'left',false,true)
  text(String(Math.floor(g.v*3.6)).padStart(2,'0'),w-106,56,50,light,'right',true,true)
  text('km/h',w-35,67,18,light,'right',true,true)
  bar(w-231,91,194,6,'#14395f87',3)
  bar(w-231,91,Math.max(4,194*g.z/finish),6,gold,3)
  text('终点  '+Math.ceil(finish-g.z)+' m',w-34,119,16,light,'right',false,true)
  if(!g.started){
   let x=mid,y=h-138
   bar(x-144,y,288,55,ink,12);bar(x-144,y,9,55,mint,12)
   chip('W',x-109,y+12,41);text('按住蹬地出发',x-47,y+28,22)
   text('››',x+103+Math.sin(t*5)*3,y+26,28,gold,'center',true)
   bar(x-453,h-61,906,42,'#102641e8',9)
   text('A / D   转向      S   刹车      空格   蓄力跳      J   翻板      K   横滑 / 抓板 / 磨杆      J + K   转体      Esc   暂停',x,h-39,16,light,'center')
  }else if(g.paused||g.done){
   bar(0,0,w,h,'#061b36a0')
   bar(mid-234,h*.5-162,468,324,ink,23);bar(mid-213,h*.5-162,462,7,mint,1)
   text(g.done?'抵达潮见港':'已暂停',mid,h*.5-95,40,light,'center',true)
   text(g.done?fmt(g.total)+'  PTS':'ESC   继续滑行',mid,h*.5-24,g.done?44:25,gold,'center',true)
   text(g.done?'特技  '+g.hit+' / '+spots.length+'     摔倒  '+g.falls+'     时间  '+g.time.toFixed(2)+' s':'收圈时按键 · 连续完成四次动作锁分',mid,h*.5+32,17,light,'center')
   bar(mid-123,h*.5+78,246,42,red,8);text('Backspace   重新挑战',mid,h*.5+99,18,light,'center')
  }else{
   const q=g.prompt()
   if(q){
    let x=mid+222,y=h*.46,k=q.key.split('').map(a=>a===' '?'空格':a.toUpperCase()).join(' + ')
    round(x,y,48,'#0d2547ec')
    c.strokeStyle='#ffffffaa';c.lineWidth=2;c.beginPath();c.arc(x,y,48,0,7);c.stroke()
    c.strokeStyle=q.delta<.3?gold:mint;c.lineWidth=5;c.beginPath();c.arc(x,y,48+q.delta*24,0,7);c.stroke()
    text(k,x,y+1,k.length>3?19:26,q.delta<.3?gold:light,'center',true)
    bar(x-79,y+86,158,33,ink,6);text(q.name,x,y+103,17,light,'center')
   }
   if(g.ttl>0){
    c.save();c.globalAlpha=clamp(g.ttl*5,0,1)
    text(g.grade,mid,h*.192,37,g.fail?'#ff947e':gold,'center',true,true)
    text(g.msg,mid,h*.192+37,20,light,'center',false,true)
    c.restore()
   }
   if(g.charge){bar(mid-60,h-98,120,7,ink,2);bar(mid-60,h-98,120*clamp(g.charge/.48,0,1),7,mint,2)}
   if(g.z<45||g.z>finish-32)text(g.z<45?'圆环收拢时按下提示键':'潮见港就在前方',mid,h-48,18,light,'center',false,true)
   text('ESC   暂停     /     BACKSPACE   重来',w-30,h-28,13,light,'right',true,true)
  }
 }
}
