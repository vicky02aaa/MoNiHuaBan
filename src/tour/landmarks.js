import {tourSign} from './paint.js'
import {tourCrane} from './city.js'

function tourArch(m,z,span,h,r,c,style=0){
 for(let i=0;i<14;i++){
  const point=n=>[span*Math.cos(Math.PI*n/14),h+span*.66*Math.sin(Math.PI*n/14),z]
  m.bar(point(i),point(i+1),r,c,style,5)
 }
}
function tourPylon(m,z,x,c){
 m.box(x,-22,z,1.25,45,2,c)
 m.box(x,19.3,z,1.5,1.24,2.2,0xffdcc3,4)
 for(let i=-3;i<=3;i++){
  if(!i)continue
  m.bar([x,23,z],[x,.55,z+12*i],.12,0xedecf0)
 }
}
export function tourMonuments(m,area,start,rng){
 const {id,edge}=area
 const z=start+48,j=(start%640+640)%640/80
 switch(id){
 case 'summit':
  if(j%2===0){
   for(const s of [-1,1]){
    m.cone(12*s,-4,z,5.4,23,1.68,0xabcee7,6)
    m.bar([12*s,16,z],[3*s,22,z+2],3.3,0xdaf6ff)
   }
   m.bar([-4,22,z+2],[4,22,z+2],2.5,0xc7ebff)
   for(let i=-5;i<6;i++)m.cone(i*1.46,14+rng()*3,z+2,.045,5,.77,0xe2fbff,5)
  }
  break
 case 'resort':
  for(const s of [-1,1]){
   const x=s*11
   m.box(x,-2,z,.55,16,.55,0x344c63)
   m.box(x,14,z,4,.45,.4,0xe94546)
   for(let u=start;u<start+80;u+=4)m.bar([x-s*1.85,14,u],[x-s*1.85,14,u+4],.049,0x374259,0,4)
  }
  break
 case 'ridge':
  m.cone(-19,-32,z,1.76,64,.68,0xe8f4fb,9)
  m.box(-19,30.83,z,2.1,2.45,3.4,0xfff6e6,8)
  break
 case 'forest':
  for(const s of [-1,1]){
   m.cone(s*10,-2,z,1.56,18,1,0x774f41)
   m.cone(s*10,11,z,6,14,0,0x286756)
  }
  m.box(0,9,z,22,.59,3,0x875d38,7)
  for(let i=-10;i<=10;i+=2)m.box(i,9,z-1.5,.11,1.62,.11,0x825137)
  m.bar([-11,10.6,z-1.5],[11,10.6,z-1.5],.057,0x915f46)
  break
 case 'falls':
 case 'span':
  for(const s of [-1,1])tourPylon(m,z,s*8.72,id==='falls'?0x734d3a:edge)
  m.box(0,18,z,18,.82,1.79,edge);m.box(0,21,z,18,.64,1.74,edge)
  break
 case 'mesa':
  if(j%2){
   tourArch(m,z,13,6,3.6,0xdf7441)
   for(const s of [-1,1])m.cone(s*13,-3,z,5.48,11,3.42,0xc15732,6)
   m.box(0,14,z,13,1.2,7.4,0xe88c4e)
  }
  break
 case 'pass':
  if(j%3===1){
   for(let k=0;k<8;k++){
    const s=start+5+k*10
    for(const side of [-1,1])m.box(side*8.4,-3,s,1.36,11,1.45,0x8d9caa)
    m.box(0,8,s,19,1.2,10,0x8190a1)
    m.box(0,7.93,s,4,.1,.38,0xffe19c,4)
   }
  }
  break
 case 'blossom':
  for(let k=0;k<2;k++){
   const u=z+k*7
   for(const side of [-1,1])m.cone(side*8.49,-3,u,.62,13,.43,0xde4235,8)
   m.box(0,7.54,u,19,.47,.53,0xe4472a);m.box(0,9.16,u,21,.75,.87,0xde3e2d)
   m.box(0,9.88,u,22,.34,1.5,0x202e43);tourSign(m,0,7.96,u-.35,2.27,1.19,'神社')
  }
  break
 case 'arches':
  if(j%2===0){
   m.box(0,10,z,9,13,7,0xf7c494,16)
   m.cone(0,23,z,6.73,8,.15,0x6d4651,4)
   tourArch(m,z,9,3.77,1.45,0xe2a975)
   for(const side of [-1,1])m.box(side*9,-1,z,2.67,5,4.8,0xcc845d,6)
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    m.box(2.96*Math.cos(a),16.42+2.96*Math.sin(a),z-3.61,.3,.35,.12,0xfffbce,4)
   }
   m.bar([0,16.42,z-3.62],[1.86,17.42,z-3.62],.141,0x242c41)
   m.bar([0,16.42,z-3.62],[-1.43,18.42,z-3.62],.111,0x242c41)
  }
  break
 case 'park':
  for(const s of [-1,1]){
   const point=i=>[s*(8+6*Math.sin(i*.24)),.28+6*(1-Math.cos(i*.24)),z]
   for(let i=0;i<6;i++){
    const a=point(i),b=point(i+1),offset=(p,k)=>[p[0],p[1],z+k]
    m.quad(offset(a,-21),offset(a,21),offset(b,21),offset(b,-21),i%3?0x789dac:edge)
   }
   tourSign(m,s*13,5,z-21,4.2,2,'自由滑行')
  }
  break
 case 'avenue':
 case 'towers':
 case 'rain':
  m.box(0,12,z,28,3.9,5,0x3e6ca7,2)
  for(const h of [12,15.8])m.box(0,h,z,29,.38,5.31,edge,4)
  tourSign(m,0,12.41,z-2.81,8.5,3.42,j%2?'流星百货':'晴海酒店')
  if(id==='rain'){
   m.cone(25,-10,z,8,87,.76,0x543865,5)
   for(let n=0;n<4;n++)m.cone(25,48+n*3,z,7,.6,7,0xff64b9,12,1,4)
  }
  break
 case 'market':
  for(let i=0;i<4;i++){
   const u=start+12+i*20
   for(let x=-10;x<=10;x+=2){
    const y=8+x*x*.018
    m.bar([x-2,8+(x-2)**2*.018,u],[x,y,u],.04,0x31253c)
    m.cone(x,y-.96,u,.42,.91,.42,(i+x)%2===0?0xff5a55:0xffb647,6,1,4)
    m.box(x,y-1.14,u,.19,.23,.2,0xfe8080,4)
   }
  }
  break
 case 'flyover':
  m.box(0,10,z,58,1.89,11.4,0x667281)
  m.box(0,11.35,z-5.73,58,.68,.23,0xffb051,5)
  for(const side of [-1,1])m.box(side*10,-21,z,2.1,31,4.2,0x76879a)
  break
 case 'site':case 'port':
  tourCrane(m,j%2?11:-11,z,id==='port'?0xf85543:0xf5b937)
  break
 case 'mill':
  for(let i=0;i<4;i++){
   const s=z+i*4,c=i%2?0xc65f33:0x69708c
   tourArch(m,s,10,4,.52,c)
   for(const side of [-1,1])m.cone(side*10,-1,s,.61,5.1,.55,c,7)
  }
  break
 case 'rail':
  for(const s of [-1,1]){
   m.box(s*8.21,-1,z,.23,10,.22,0x39435b)
   m.box(s*6.9,7,z,.85,2.24,.42,0x21364b)
   m.box(s*6.9,7.8,z-.23,.61,.61,.052,s===1?0x5bffac:0xff5444,4)
  }
  m.box(0,8.85,z,32,.36,.4,0x3c5069)
  tourSign(m,0,7.63,z-.24,4,1.75,'注意列车')
  break
 case 'metro':case 'reef':
  for(let i=0;i<8;i++){
   const s=start+i*10
   if(s%640<15||s%640>617)continue
   tourArch(m,s,9.6,4,.17,i%2?edge:0x6686b1,i%2?4:0)
   for(const side of [-1,1]){
    m.box(side*9.6,-1,s,.35,5,.38,edge,4)
    m.box(side*8,.52,s,.23,.16,10,edge,4)
    if(id==='metro'){
     m.box(side*10,4.7,s,.6,5.3,10,0x304e72,6)
     m.box(side*10,0,s,.62,.46,10,0x304e72,6)
     m.box(side*14.1,-5,s,8,5,10,0x242943)
     m.box(side*15.5,0,s,1,10,10,0x263359)
     m.box(side*15,3.53,s,.34,.34,9.6,0xaffbf6,4)
    }
    else for(let k=0;k<3;k++){
     // Fan corals growing from the reef below the window sill.
     const x=side*(12+rng()*16),u=s+2.7*k,h=12+rng()*6,c=k%2?0x47d9b7:0xf27991
     m.cone(x,-20,u,3+rng()*2,8,1.45,0x367596,6)
     m.cone(x,-13,u,.52,h-5,.13,c,6)
     for(let j=-2;j<=2;j++){
      if(!j)continue
      const tip=[x+side*.48*j,h-18-Math.abs(j)*.45,u+j]
      m.bar([x,h-22,u],tip,.13,c,0,4)
      m.bar(tip,[tip[0],tip[1]+1.33,tip[2]+.14*j],.092,c,4,4)
     }
    }
   }
   if(id==='metro'){
    m.box(0,10.4,s,20,.72,10,0x1d3052)
    m.box(0,10.27,s,8.1,.14,.34,0xaeecff,4)
   }
  }
  if(id==='metro')tourSign(m,-3.6,7.35,z,6.1,2,'站台 02')
  break
 case 'dam':
  m.box(0,13,z,28,2.1,5,0xffc34b,5)
  tourSign(m,0,12.79,z-2.6,5.12,2.4,'检修中')
  break
 case 'beach':
  if(j%3===1){
   m.cone(-19,-20,z,6.42,43,3.21,0xfff6d2,14)
   m.cone(-19,10,z,4.35,5,4.09,0xdf4e38,14)
   m.cone(-19,23,z,4.22,4.4,4.17,0xffedab,14,1,4)
   m.cone(-19,27.4,z,5.37,4,.4,0xda3738,14)
  }
  break
 case 'fair':
  if(j%3===0){
   const x=j===3?30:-30
   for(const side of [-1,1])m.bar([x+side*8.8,-15,z-2],[x,22,z],.49,0xec5098)
  }
  for(let i=0;i<4;i++){
   const s=start+i*20,c=i%2?edge:0xffe748
   tourArch(m,s,9,3.8,.16,c,4)
   for(const r of [-1,1]){
    m.box(9*r,-6,s,.56,10,.76,0x36385d,8)
    m.box(8.77*r,.22,s-.39,.13,3.64,.13,c,4)
   }
  }
 }
}
