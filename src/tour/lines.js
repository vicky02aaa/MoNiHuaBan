import {clamp,mixSeed,smoothTour} from '../math.js'

// Each pair is a different sequence of transfers, authored for the terrain.
// The player chooses their line by steering. A route is never selected by a menu
// or a lane lock, and missing a link leaves the rest of the street playable.
export const tourLineBook={
 summit:[['初雪飞线','ARPC'],['冰崖回声','BLRCW']],
 resort:[['缆车借道','SMLR'],['雪场跳岛','APUCL']],
 ridge:[['乘风而上','ACGW'],['风机检修线','BMRET']],
 forest:[['松涛树桥','APRL'],['树梢换杆','BRCPC']],
 falls:[['水帘蹦床','SUPR'],['飞瀑天梯','AELGW']],
 mesa:[['红岩滑道','BLPW'],['风蚀峡口','ARULC']],
 pass:[['山路追车','ADCR'],['悬壁转接','BRLDW']],
 blossom:[['花街挑檐','APUC'],['风铃梯廊','SEPRW']],
 arches:[['钟楼扶手','AELP'],['拱顶穿梭','BCURG']],
 park:[['碗池冲线','BRCW'],['双桥换刃','SLRCL']],
 avenue:[['晨班车顶','ADLR'],['金色天桥','ACDGE']],
 towers:[['天台跨层','SRGC'],['双塔飞渡','AMGLW']],
 market:[['灯市雨棚','SURP'],['檐间翻板','APUPE']],
 rain:[['雨巷连跳','AUDE'],['霓虹回廊','SEUGC']],
 flyover:[['匝道超车','BDLC'],['环线捷径','ARDCW']],
 site:[['塔吊升降','AMTR'],['跳箱工坊','SLMTC']],
 mill:[['热浪滑管','BRMT'],['熔炉跃迁','ACMRW']],
 rail:[['枕木换轨','ATCR'],['车厢接力','SMTET']],
 metro:[['站台速降','SETR'],['末班快线','ATGEC']],
 dam:[['水闸腾跃','BMRW'],['溢洪飞桥','AGLMC']],
 beach:[['椰风弹床','SPUC'],['浪尖回切','BLUPW']],
 port:[['堆场穿越','ATRL'],['卸货连台','ADMTR']],
 span:[['钢索滑翔','ACRT'],['跨海飞车','BDGCW']],
 reef:[['蓝鲸观景窗','SGCR'],['深海弹射','AGUMW']],
 fair:[['星轮弹跳','SUGL'],['游园终曲','BEMUC']]
}
export const tourLinks={
 A:['起跳坡','lip',.93,15],B:['曲壁碗池','lip',1.26,22],S:['弹性起跳垫','lip',.45,11],
 R:['长滑杆','rail',1.13,33],C:['弧形滑杆','rail',1.31,36],L:['石阶滑台','ledge',1.04,32],
 W:['贴墙滑行','wall',1.38,31],E:['上行扶手','rail',1.13,33],
 P:['木廊屋顶','deck',1.41,30],T:['集装箱顶','deck',1.77,32],G:['玻璃天桥','deck',1.95,34],
 D:['巴士车顶','deck',1.52,29],M:['液压升降台','deck',1.42,32],U:['弹力雨棚','deck',1.22,31]
}
export const tourLineX=(r,z)=>r.x+(r.arc||0)*Math.sin(Math.PI*clamp((z-r.z)/r.len,0,1))**2
export const tourIsRail=r=>r.type==='rail'||r.type==='wall'||r.type==='ledge'
export function tourLineHeight(p,z,x=p.x,t=0){
 const u=clamp((z-p.z)/p.len,0,1)
 // Bevel the leading edge of tall decks after a low launch. Their tops
 // become flat again before the exit marks, including on the moving lifts.
 const top=p.h-(p.bevel||0)*(1-smoothTour((z-p.z)/7))
 switch(p.code){
 case 'A':return p.h*u*u
 case 'B':return p.h*(.5-.5*Math.cos(u*2.67*Math.PI))*u+
   .52*clamp(Math.abs(x-p.x)/p.w,0,1)**2*Math.sin(u*Math.PI)
 case 'S':return p.h*smoothTour(u)
 case 'M':return top+.26*Math.sin(t*1.81)
 case 'E':return p.h+.72*smoothTour(u)
 default:return top
 }
}
export function tourLinePair(area,n,seed){
 const pair=mixSeed(seed,n+80411),side=pair&2?1:-1
 return tourLineBook[area.id].map(([name,pattern],i)=>{
  const hash=mixSeed(pair,i+181),id=n*2+i,sign=i?-side:side
  const start=n*640+(i?302:42)+(hash>>>9)%15
  const parts=[]
  let z=start
  for(const [index,code] of [...pattern].entries()){
   const [label,type,h,length]=tourLinks[code],key=mixSeed(hash,index+177)
   const len=length+key%4,arc=code==='C'?sign*((key&4)?.52:-.54):0
   const w=type==='lip'?1.23:type==='deck'?(code==='G'?1.24:1.15):type==='wall'?.33:type==='ledge'?.4:.07
   const center=sign*(code==='W'?5.91:5.6)
   const bevel=index===1?({SG:.98,SM:.68,AG:.62,AM:.35,AT:.4})[pattern.slice(0,2)]||0:0
   const part={bevel,line:id,lineName:name,index,total:pattern.length,code,name:label,type,h,z,x:center,len,arc,side:sign,w,
    base:type==='wall'?740:code==='C'?630:code==='E'?590:460,key:'g',min:4}
   parts.push(part)
   z+=len+4+(key>>>13)%3
  }
  const end=parts.at(-1).z+parts.at(-1).len
  return {area:area.id,id,name,pattern,parts,start,end,side:sign,x:sign*5.6}
 })
}
export function validTourLine(line){
 const {start,end,parts}=line
 if(parts[0].type!=='lip'||end-start>216||parts.length<4||Math.floor(start/640)!==Math.floor(end/640))return false
 return parts.every((r,i)=>{
  const last=parts[i-1]
  if(last&&(r.z<last.z+last.len+4||r.z>last.z+last.len+6))return false
  return Math.abs(r.x)-Math.abs(r.arc)-r.w>=4.25&&Math.abs(r.x)+Math.abs(r.arc)+r.w<7&&r.h>0&&r.h<2.2
 })
}

