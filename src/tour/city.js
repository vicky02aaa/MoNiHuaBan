import {tourTint} from './mesh.js'
import {tourSign} from './paint.js'
import {tourTree} from './terrain.js'

const tourBlocks=['arches','avenue','towers','market','rain','flyover','park','blossom']
const tourDocks=['port','site','mill','rail','dam']
const tourAds=['旧书店','果物屋','甜品社','流星百货','晴海酒店','星空剧场','海风食堂','清凉汽水','咖啡']
const cityLights=[0xff426c,0x55f8e4,0xffb248,0x8f94ff,0x52beff]
const towerGlass=[0x36455b,0x627c91,0x90819e,0x314a79,0x4a8cb2]
const wallPlaster=[0xf4c392,0xe69b78,0xe0c5b2,0xc77d64,0xffdca3]
function tourShop(m,x,z,side,area,rng){
 const market=area.id==='market',antique=area.id==='arches'
 const h=market?5+rng()*4:antique?8+rng()*7:13+rng()*34
 const w=7+rng()*3,d=10.6,front=x-side*w/2
 const facade=(antique||market?wallPlaster:towerGlass)[Math.floor(rng()*5)]
 const trim=cityLights[Math.floor(rng()*5)]
 m.box(x,-2,z,w,h+2,d,facade,market||antique?16:2)
 m.box(x,h,z,w+.43,.44,d+.48,market?0x273458:0xcad2d3)
 if(antique||market){
  for(const k of [-1,1]){
   const a=x+k*(w*.5+.42)
   m.quad([a,h+.35,z-5.6],[a,h+.35,z+5.6],[x,h+2.88,z+5],[x,h+2.88,z-5],k>0?0xb34439:0x8a3b36,7)
   m.quad([a,h+.35,z-5.6],[x,h+.35,z-5.6],[x,h+2.88,z-5],null,0xffcc94)
  }
 }else{
  m.box(x,h+.43,z,2.4,1.22,3.6,0x596779,8)
  m.box(front+.17*side,3.54,z,.8,h-3,1.09,0x202e47)
  m.box(front-.25*side,3.54,z,.07,h-3,.4,trim,4)
 }
 m.box(front,.12,z,.23,3.41,10,0x202b46)
 for(let i=-1;i<2;i++){
  m.box(front-.15*side,.41,z+i*3.1,.15,2.32,2.94,market?0xffc485:0x6ca0bc,market?14:2)
  m.box(front-.2*side,1.94,z+i*3.1,.13,.083,2.95,0x203c61)
 }
 for(let i=-5;i<=5;i++){
  const k=i%2!==0?trim:market||antique?0xffeed0:0x364867
  m.box(front-.56*side,3,z+i,.98,.245,.98,k)
  m.box(front-side,2.72,z+i,.16,.32,.98,k)
 }
 m.box(front-.5*side,3.49,z-4.62,2.34,1.1,.26,0x233451)
 tourSign(m,front-.5*side,3.54,z-4.76,2.23,1,tourAds[Math.floor(rng()*tourAds.length)])
 m.box(front-.5*side,4.6,z-4.62,2.35,.071,.36,trim,4)
 if(market)for(let i=0;i<4;i++){
  const s=z-4.2+i*2.72
  m.cone(front-1.22*side,2.06,s,.3,.72,.27,0xff6046,8,1,4)
  m.box(front-1.22*side,1.9,s,.13,.22,.13,0xffcb5c,4)
 }
}
function tourPalm(m,x,z,h){
 const r=Math.sign(x)
 m.bar([x,0,z],[x+r*.6,h,z],.21,0x85554a,0,6)
 for(let i=0;i<9;i++){
  const a=i*2.4,c=Math.cos(a),s=Math.sin(a),w=i%2?3.9:3.44
  const p=[x+r*.6,h,z],b=[x+c*w,h-.3-i%3*.43,z+s*w]
  for(const side of [-1,1]){
   const mid=[x+c*1.8-s*.65*side,h+.84,z+s*1.8+c*.65*side]
   m.quad(p,mid,b,null,i%2?0x278969:0x56b970)
  }
 }
}
export function tourCrane(m,x,z,color=0xff9823){
 const sign=Math.sign(x)
 m.box(x,-9,z,1.52,37,1.52,0x4a5165)
 for(let i=0;i<6;i++){
  m.box(x,4*i,z,1.66,.32,1.66,color)
  m.bar([x-.76,4*i,z-.82],[x+.76,4*i+4,z-.82],.16,color)
 }
 m.box(x,25,z,3,2,3,color)
 m.box(x,25.55,z-1.52,2.67,1.18,.12,0x24334d)
 m.box(x-8*sign,23,z,32,1.35,1.49,color,5)
 m.bar([x,30,z],[x-23*sign,24,z],.103,0x25334e)
 m.bar([x,30,z],[x+7*sign,24,z],.13,0x25334e)
 m.box(x,27,z,.6,3.25,.6,color)
 m.box(x-17*sign,16,z,.09,7,.09,0x1c2b48)
 m.box(x-17*sign,15,z,.51,1,.51,color,5)
}
export function tourUrban(m,area,start,rng,close){
 const {id,edge}=area
 for(const side of [-1,1]){
  if(tourBlocks.includes(id)&&!close){
   for(let i=0;i<6;i++){
    const x=side*(29+rng()*26),z=start+i*14+2
    const w=9+rng()*8,h=area.chapter==='都市'?22+rng()*76:6+rng()*22
    const y=id==='towers'?-52:-12
    m.box(x,y,z,w,h-y,13,towerGlass[Math.floor(rng()*5)],2)
    m.box(x,h,z,w+.4,.67,13.6,0x394969)
    if(i%2===0)m.box(x,h+.58,z,w*.6,3.2,6,0x42536b,8)
   }
  }
  if(['market','avenue','rain','arches'].includes(id)&&close){
   for(let i=0;i<6;i++)tourShop(m,side*(15.7+rng()*.76),start+6+i*13,side,area,rng)
  }
  if(id==='towers'&&!close){
   for(let i=0;i<4;i++){
    const z=start+i*20+11,x=side*(16+rng()*2)
    const top=rng()*37
    m.box(x,-58,z,11,58+top,16,0x274872,2)
    m.box(x,top,z,11.4,.57,16.28,0x75baff,14)
    m.box(x,top+.55,z,8.37,3,11.16,0x30465e,8)
    m.box(x-side*5.48,-36,z-7.78,.25,36+top,.24,edge,4)
   }
  }
  if(id==='beach'){
   if(close)for(let z=start+4;z<start+80;z+=13)tourPalm(m,side*(9.8+rng()*1.7),z,5+rng()*3)
   if(!close&&side===1)for(let i=0;i<4;i++){
    const z=start+8+i*20
    m.box(22,-6,z,12,9,11,i%2?0xffd685:0xffab73,16)
    m.box(22,3,z,13,.54,12,0x268e99)
    m.cone(12,0,z,.064,2.53,.064,0xf9e4ba)
    m.cone(12,2.5,z,1.92,.87,.24,i%2?0xf65254:0xffc744,10)
   }
  }
  if(tourDocks.includes(id)&&!close){
   for(let i=0;i<4;i++){
    const z=start+10+i*20
    if(id==='mill'){
     const x=side*(13+rng()*4),h=17+rng()*18
     m.cone(x,-9,z,5,h,3,0x6c4451,12)
     m.cone(x,h-9,z,3.2,1.1,3.3,0xee6133,12,1,4)
     m.cone(x,h-8,z,2.1,6,1.5,0x733538,12)
     for(let j=0;j<3;j++)m.bar([x-side*4,3+j,z-10],[x-side*4,3+j,z+10],.36,j===0?0xee8941:0x92a0ad)
    }else if(id==='dam'){
     m.box(side*13,-30,z,6,41,10,0x8193a2,6)
     m.box(side*13,11,z,7.1,2,11,0xffb23c,5)
     m.box(side*12,13,z,4.6,3,5.5,0x375575,2)
     m.box(side*13,-19,z+10,2,25,10,0x37b0df,3)
    }else if(id==='rail'){
     const x=side*11.7
     for(const k of [-1,1]){
      m.ribbon(z-10,z+10,1,s=>[x+k*.73,.225,s],s=>[x+k*.88,.225,s],0x939cb9,8)
     }
     for(let j=0;j<13;j++)m.box(x,.08,z-9+j*1.5,2.54,.12,.3,0x534e61,7)
     m.box(x+side*3,-6,z,.34,13.08,.37,0x43546c)
     m.box(x,6.85,z,6,.21,.24,0x495b7e)
     m.box(x+side*4,-8,z,1,10.9,20,0x5b6681,6)
     m.box(x+side*4,2.9,z,1,.15,20,edge,4)
    }else{
     m.box(side*18,-22,z,20,22,20,0x566176)
     for(let k=0;k<(id==='site'?1:3);k++)for(let j=0;j<3;j++){
      const x=side*(11+j*3),c=[0xe46644,0x33658b,0x338686,0xe7b856][Math.floor(rng()*4)]
      m.box(x,.13+k*2.85,z,2.93,2.82,12.5,c,8)
      m.box(x,1+k*2.85,z-6.3,1.86,.43,.12,0xfff5de)
     }
    }
   }
  }
  if(id==='flyover'&&!close){
   for(let i=0;i<4;i++){
    const z=start+10+20*i,y=side>0?6:-3
    m.box(14*side,-27,z,1.83,27+y,2.32,0x586981)
    m.box(14*side,y,z,9,1.35,20,0x8e9ca7)
    m.box(10*side,y+1.36,z,.3,.6,20,0xffdb5b,5)
   }
  }
  if(close&&['park','avenue','rain','arches','market','flyover'].includes(id)){
   for(let i=0;i<4;i++){
    const z=start+6+i*20,x=side*8.75
    m.cone(x,0,z,.14,5.5,.081,0x243551,6)
    m.bar([x,5.26,z],[x-side*1.33,6.21,z],.089,0x374665)
    m.box(x-side*1.65,6.17,z,1,.144,.41,0xffef9f,4)
    if(id==='avenue'||id==='park')tourTree(m,side*9.7,z%2?.15:0,z+8,4.66,id==='park'?0x4ebb91:0x90ad54)
   }
  }
 }
}
