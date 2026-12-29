import {smoothTour,mixSeed,clamp} from '../math.js'
import {tourWidth,tourLength} from './route.js'
import {finishTour,tourRng,tourTint,tourMix} from './mesh.js'
import {tourSign} from './paint.js'

export const tourSeaAreas=new Set(['falls','dam','beach','port','span','reef','fair'])
const tourMountainAreas=new Set(['summit','resort','ridge','forest','falls','mesa','pass','blossom'])
const tourAlpine=new Set(['summit','resort','ridge'])
export function tourGround(m,area,start,rng){
 const end=start+80,id=area.id
 const strip=(l,r,h,col,style=0,a=start,b=end,step=1)=>m.ribbon(a,b,step,s=>[l,h,s],s=>[r,h,s],col,style)
 const style=area.material==='glass'?18:finishTour[area.material]??1
 const next=m.route.regionAt(end+1)
 const paving=z=>tourMix(area.paving,next.paving,smoothTour((z-start-32)/48))
 strip(-tourWidth,tourWidth,0,paving,64+style)
 // The separator, paint and guard line all share the actual pavement vertices.
 for(const side of [-1,1]){
  const near=tourWidth*side,far=near+side*.64
  m.ribbon(start,end,1,s=>[near,0,s],s=>[far,.1,s],0x34394c)
  m.ribbon(start,end,1,s=>[far,.1,s],s=>[far,-1.1,s],0x2d3657)
  strip(near-side*.39,near-side*.28,.022,0xfff7db)
  strip(near-side*1.02,near-side*.68,.016,tourTint(area.paving,.8))
  for(let s=start;s<end;s+=4){
   const col=s%8?0xf9fcff:area.edge
   strip(near-side*.23,near,.027,col,14,s,s+3.9)
  }
  if(['flyover','span','dam','towers','ridge','falls','rail','site','fair'].includes(id)){
   for(let s=start;s<end;s+=4){
    m.box(far,.045,s,.17,.87,.2,0x445874)
    m.bar([far,.88,s],[far,.88,s+4],.076,0xbad6e8,0,4)
    m.bar([far,.45,s],[far,.45,s+4],.037,area.edge,14,4)
   }
  }else if(id==='reef'){
   strip(far,far+side*1.84,.075,0x264a6e,18)
   strip(far+side*1.61,far+side*1.84,.084,area.edge,14)
  }else if(!tourAlpine.has(id)){
   strip(far,far+side*6,.085,area.material==='wood'?0x855f4d:0x797c8c,6)
  }
  // Alternating kilometre ticks and snow stakes convey speed at the periphery.
  for(let s=start+4;s<end;s+=8){
   const h=tourAlpine.has(id)?1.78:.74
   m.box(near+side*.24,0,s,.105,h,.12,0x253650)
   m.box(near+side*.24,h-.44,s,.135,.39,.15,s%16<8?area.edge:0xfffbef,4)
  }
 }
 if(['asphalt','wet','concrete'].includes(area.material)&&id!=='park'){
  for(let s=start;s<end;s+=8)strip(-.075,.075,.018,0xf6efc9,0,s,s+3)
 }
 // The first/last part of each sector carries the adjacent region's horizon.
 for(const side of [-1,1]){
  const sea=tourSeaAreas.has(id),alpine=tourAlpine.has(id),cliff=tourMountainAreas.has(id)
  const base=sea?-18:id==='towers'||id==='flyover'?-40:-7
  if(id==='reef'){
   m.ribbon(start,end,4,z=>[side*7.84,-17,z],z=>[side*52,-15+3*Math.sin(z*.11),z],0x1a5f79)
   m.ribbon(start,end,4,z=>[side*52,-15+3*Math.sin(z*.11),z],z=>[side*73,8*Math.sin(z*.06),z],0x19506b)
   continue
  }
  const edge=z=>[side*7.84,alpine?-.16:base,z]
  const outer=z=>[side*120,base-2,z]
  if(!cliff||sea)m.ribbon(start,end,4,edge,outer,sea?0x228dad:0x515870,sea?3:0)
  if(!cliff)continue
  // Independent faceted ridgelines with a continuous boundary at cell seams.
  const height=(z,r)=>mixSeed(m.route.seed+side*92+r,z*7)%100/100
  const profile=(s,k)=>{
   const drop=side===-1&&(id==='ridge'||id==='pass'||id==='falls')
   const floor=k===0?-.27:k===1?(drop?-17:.5+height(s,3)*4):k===2?(drop?-28:3+height(s,4)*10):k===3?(drop?-6:11)+height(s,5)*22:31+height(s,6)*40
   const x=[7.84,12+height(s,0)*3,23+height(s,1)*5,46+height(s,0)*16,94+height(s,2)*21][k]
   return [side*x,floor,s]
  }
  const colors=alpine?[0xe8f7ff,0xbbcee2,0x677d99,0xa7bfd3]:id==='mesa'?[0xedb179,0xcb7650,0xb15738,0xc17759]:[0x699f66,0x438474,0x397068,0x627993]
  if(side<0&&['ridge','pass','falls'].includes(id)){
   // A hanging valley below the road, backed by distant crags.
   for(let j=0;j<4;j++){
    const s=start+j*20,x=-(29+height(s,4)*10)
    tourPine(m,x,-27,s,17+height(s,5)*8,alpine)
   }
  }
  for(let k=0;k<4;k++){
   for(let s=start;s<end;s+=8){
    const a=profile(s,k),b=profile(s,k+1),c=profile(s+8,k+1),d=profile(s+8,k)
    const color=colors[k],v=.8+rng()*.25
    m.quad(a,b,c,null,tourTint(color,v))
    m.quad(a,c,d,null,tourTint(color,v+.095))
   }
  }
 }
 if(start%tourLength===0)tourWelcome(m,area,start+25)
}
function tourWelcome(m,area,z){
 const {edge,index}=area
 for(const side of [-1,1]){
  const x=side*8
  m.box(x,-1,z,.52,10.6,.52,0x26334b)
  m.box(x,.12,z,.75,2.4,.8,edge,5)
  m.box(x-.29*side,2.52,z-.12,.13,6.1,.23,edge,4)
  m.bar([x,5.55,z],[side*5,8.45,z],.22,0x313f59)
  m.box(x+1.5*side,3.75,z,.1,5.8,.1,0x253650)
  m.box(x+2*side,6,z,1,3.44,.07,edge)
  for(let i=0;i<3;i++)m.box(x+2*side,6.28+i*.42,z-.07,1,.17,.06,0xffffff)
 }
 m.box(0,8.41,z,16.6,.53,.6,0x27354b)
 m.box(0,8.19,z-.22,16.6,.16,.22,edge,4)
 m.box(0,7.94,z-.32,6.13,2.26,.3,0x142442)
 tourSign(m,0,8,z-.49,5.98,2.12,index)
}
export function tourPine(m,x,y,z,size,snow=false){
 m.cone(x,y,z,size*.047,size*.61,size*.025,0x724431,5)
 for(let i=0;i<3;i++){
  const r=size*(.255-i*.048),h=size*(.46-i*.025)
  const k=y+size*(.21+i*.22)
  m.cone(x,k,z,r,h,0,[0x17515c,0x226d66,0x328179][i],6)
  if(snow)m.cone(x,k+h*.16,z,r*.92,h*.94,0,0xe6f9ff,6)
 }
}
export function tourTree(m,x,y,z,size,col){
 m.cone(x,y,z,size*.07,size*.77,size*.035,0x6e453a,6)
 for(let i=0;i<4;i++){
  const a=i*Math.PI*2/3,dx=i===3?0:Math.cos(a)*.22,dz=i===3?0:Math.sin(a)*.22
  const X=x+dx*size,Z=z+dz*size,Y=y+(i===3?.78:.54)*size,R=size*(i===3?.37:.28)
  m.cone(X,Y,Z,R*.73,R*.56,R,tourTint(col,.84),7)
  m.cone(X,Y+R*.56,Z,R,R*.76,R*.51,tourTint(col,1+i*.033),7)
 }
}
export function tourNatural(m,area,start,rng,close){
 const {id}=area,ice=tourAlpine.has(id)
 if(close&&ice)tourTrailSide(m,id,start)
 for(const side of [-1,1]){
  if(['ridge','pass','falls'].includes(id)&&side<0)continue
  const step=close?10:8
  for(let s=start+3;s<start+80;s+=step){
   const z=s+rng()*3,x=side*(close?10.3+rng()*2.9:18+rng()*12)
   const h=close?4.2+rng()*4.2:8+rng()*12
   if(id==='blossom'&&close){
    tourTree(m,x,-.31,z,h*.8,0xff9eb2)
   }else if(id==='mesa'){
    if(!close){
     const r=4+rng()*3
     m.cone(x,-4,z,r,h,r*.8,0xa44b33,7)
     m.cone(x,h-4,z,r*.85,h*.45,r*.42,0xde7445,7)
     m.cone(x,h*1.45-4,z,r*.5,1,r*.43,0xffb968,7)
    }else{
     m.cone(x,-.6,z,.29,3.6,.21,0x56876d,6)
     for(const k of [-1,1]){
      m.bar([x,1,z],[x+k*.78,1.38,z],.165,0x558464)
      m.cone(x+k*.78,1.34,z,.17,k>0?1:.6,.14,0x719467,5)
     }
    }
   }else if(id==='ridge'||id==='summit'&&rng()<.48){
    const r=close?2.1:6.4
    m.cone(x,-1,z,r,h*.69,r*.49,0x637997,6)
    m.cone(x,h*.69-1,z,r*.58,h*.29,0,0xeaf7fb,6)
   }else if(ice||id==='forest'||id==='pass'||id==='falls'){
    tourPine(m,x,close?-1:-2,z,h,ice)
   }else if(!close)tourTree(m,x,0,z,h*.73,0x75b490)
  }
 }
 if(!close&&id==='falls'&&start%160===0){
  for(let i=0;i<6;i++){
   const z=start+8+i*8
   m.quad([16,-11,z],[16,-11,z+8],[21,25+i%3,z+8],[21,25+i%3,z],i%2?0x78ceda:0x70beda,3)
   m.bar([16,-1,z],[19,24,z],.2,0xcdfaff,14)
  }
 }
}

function tourTrailSide(m,id,start){
 const station=Math.floor(start/80)
 for(const side of [-1,1]){
  const s=start+22,inside=side*8.24
  // A short rope boundary keeps the valley open to view on the inside.
  if(id!=='ridge'){
   const x=side*8.08
   for(let j=0;j<=5;j++){
    const z=start+6+j*4
    m.box(x,-.43,z,.085,1.58,.091,0xff503f)
    m.box(x,1.06,z,.095,.16,.099,0x263956)
    if(j<5)for(const h of [.47,.98]){
     m.bar([x,h,z],[x,h-.16,z+2],.023,0xeb694a,0,4)
     m.bar([x,h-.16,z+2],[x,h,z+4],.023,0xeb694a,0,4)
    }
   }
  }
  if(station%2===Number(side===1)){
   const pole=inside+side*.47,z=start+58
   m.cone(pole,-.38,z,.053,4.77,.032,0x2c3549,5)
   const color=station%3?0xf93a56:0xffb347
   for(let j=0;j<6;j++){
    const x=pole+side*.47*Math.sin(j*.39),y=4.2-j*.51
    const a=[x,y,z+j*.09],b=[x+side*1.3,y,z+j*.11]
    const c=[pole+side*(1.3+.47*Math.sin((j+1)*.39)),y-.51,z+(j+1)*.11]
    const d=[c[0]-side*1.3,y-.51,z+(j+1)*.09]
    m.quad(a,b,c,d,j===1||j===4?0xffede6:color,14)
   }
  }
  if(id==='ridge'||(id==='summit'&&station%3!==1)||side!==(station%2?-1:1))continue
  const x=side*16,z=s+10,y=3.15,front=x-side*3.44
  m.box(x,-1,z,6.8,y+4.46,9.4,0x904531,7)
  m.box(x,6.93,z,7,.57,9.62,0xf1ebdd)
  for(let j=0;j<4;j++){
   const u=z-3.4+j*2.28
   m.box(front,4.37,u,.11,1.28,1.47,0x20364e)
   m.box(front-.07*side,4.46,u,.08,1.07,1.26,j%3?0xffbf68:0xffe0ac,14)
   m.box(front-.13*side,4.45,u,.05,1.14,.084,0x443343)
  }
  for(const k of [-1,1]){
   const a=x+4.15*k,b=x-.12*k
   m.quad([a,7.19,z-5.32],[a,7.19,z+5.32],[b,10.79,z+5.32],[b,10.79,z-5.32],0xedfaff)
   for(const r of [-1,1])m.quad([a,7.15,z+4.7*r],[x,7.15,z+4.7*r],[x,10.77,z+4.7*r],null,0x904531,7)
  }
  m.box(x+side*1.68,8.2,z+3,.94,3.76,.94,0x76525e,6)
  m.box(x+side*1.68,11.85,z+3,1.13,.22,1.13,0xfffcf3)
  tourSign(m,front,6.1,z-4.88,3.27,1.2,id==='resort'?'雪具租赁':'观景台')
 }
}
