import {tourLineHeight,tourLineX,tourIsRail} from './lines.js'
import {tourSign} from './paint.js'

const tourLipColor=0x65ffce,tourRailColor=0xfdd66c,tourSteel=0x314360
function tourChevron(m,x,s,y,color,width=.65,dy=0){
 for(const r of [-1,1]){
  const a=x+r*width,b=x+.03*r
  m.quad([a,y,s],[b,y+dy,s+.6],[b,y+dy,s+.84],[a,y,s+.24],color,4)
 }
}
function tourDrawLip(m,p,area){
 const {x,w,z,len,code,side}=p,b=z+len
 const h=(s,xx)=>tourLineHeight(p,s,xx)+.018
 const col=code==='A'?0x2d5063:code==='B'?0x556b93:0xb14887
 const subdivisions=code==='B'?8:1
 for(let i=0;i<subdivisions;i++){
  const a=x-w+2*i*w/subdivisions,r=a+2*w/subdivisions
  m.ribbon(z,b,.6,s=>[a,h(s,a),s],s=>[r,h(s,r),s],col,code==='A'?7:8)
 }
 for(const d of [-1,1]){
  const edge=x+d*w
  m.ribbon(z,b,.7,s=>[edge,.02,s],s=>[edge,h(s,edge),s],tourSteel,8)
  m.ribbon(z,b,.5,s=>[edge,h(s,edge)+.014,s],s=>[edge-d*.1,h(s,edge-d*.1)+.014,s],tourLipColor,4)
 }
 for(let i=1;i<4;i++){
  const s=z+len*i/4
  tourChevron(m,x,s,h(s,x)+.063,tourLipColor,.68,h(s+.65,x)-h(s,x))
 }
 m.box(x,0,b,w*2,h(b,x),.12,tourSteel,5)
 const rim=x+side*1.48
 m.box(rim,.01,z-.88,.1,2.37,.12,0x1d3357)
 m.box(rim,.6,z-.88,.13,.57,.14,tourLipColor,4)
 tourSign(m,rim,1.89,z-.96,2.08,.72,'极限路线')
 for(let j=0;j<4;j++)tourChevron(m,x,z-14+j*3,.051,tourLipColor,.54)
}
function tourDrawRail(m,p,area){
 const {x,w,z,len,code,side}=p,b=z+len
 const X=s=>tourLineX(p,s),Y=s=>tourLineHeight(p,s)
 if(code==='W'){
  const wall=x+side*.57,edge=wall+side*.17
  m.ribbon(z,b,1,s=>[wall,.03,s],s=>[wall,3.87,s],0x46517d,8)
  for(const h of [.34,1.38,3.87])m.ribbon(z,b,1,s=>[wall-side*.05,h,s],s=>[wall-side*.05,h+.083,s],h===1.38?tourRailColor:area.edge,4)
  for(let s=z;s<b;s+=3.13){
   m.box(edge,0,s,.31,4.05,.15,tourSteel)
   for(const j of [0,1])for(const a of [-1,1]){
    const u=wall-side*.065
    m.bar([u,2.52,s+.92+j*.56],[u,2.52+.5*a,s+.29+j*.56],.073,tourRailColor,4,4)
   }
  }
  m.box(wall,.03,z,.19,3.9,.13,0xffc240,5)
  return
 }
 if(code==='E'){
  for(let s=z;s<b-.5;s+=.93){
   m.box(x+side*.54,.015,s+.46,.96,Y(s)-.58,.94,0x435778,6)
   m.box(x+side*.54,Y(s)-.54,s,.96,.049,.08,0xffcd6e,4)
  }
 }
 if(code==='L'){
  m.ribbon(z,b,.8,s=>[x-w,Y(s),s],s=>[x+w,Y(s),s],0xacbace,6)
  for(const d of [-1,1]){
   m.ribbon(z,b,1,s=>[x+d*w,0,s],s=>[x+d*w,Y(s),s],0x465676,6)
   const u=x+d*(w+.012)
   m.ribbon(z,b,.8,s=>[u,Y(s)-.117,s],s=>[u,Y(s),s],tourRailColor,4)
  }
  m.box(x,0,z,.8,p.h,.084,0xfbc344,5)
 }else{
  for(let s=z;s<b;s+=1.4){
   const end=Math.min(s+1.4,b)
   m.bar([X(s),Y(s)-.07,s],[X(end),Y(end)-.07,end],.083,tourRailColor,4,6)
  }
  for(let s=z;s<b;s+=3.34){
   m.box(X(s),.025,s,.081,Y(s)-.069,.105,tourSteel)
   m.box(X(s),.036,s,.32,.093,.26,0x455470)
   m.box(X(s),Y(s)-.43,s,.09,.21,.12,area.edge,4)
  }
 }
 for(const d of [-1,1]){
  const u=x+d*.86
  m.ribbon(z,b,1,s=>[u,.036,s],s=>[u+.058,.036,s],0xfed674,14)
 }
 tourChevron(m,x,b-2.9,.054,tourRailColor,.71)
}
function tourDrawDeck(m,p,area){
 const {x,z,w,h,len,code}=p,b=z+len
 const raised=code==='M',glass=code==='G',bus=code==='D',spring=code==='U',box=code==='T'
 const col=({P:0x9a603d,D:0xf2a82d,T:0xcc5139,M:0xfd983a,G:0x58bad6,U:0xe84072})[code]
 const style=glass?18:box||bus||raised?8:7
 const top=s=>tourLineHeight(p,s)
 if(raised){
  for(let s=z+4;s<b;s+=6)for(const d of [-1,1]){
   m.box(x+d*.81,0,s,.242,top(s)-.35,.21,0xffb336,5)
   m.box(x+d*.81,.14,s,.257,.14,.23,tourSteel)
  }
 }
 const dynamic=m.colors.length
 if(raised)for(let s=z+4;s<b;s+=6)for(const d of [-1,1]){
  m.box(x+d*.81,top(s)-.8,s,.2,.57,.18,0x37445c)
 }
 m.ribbon(z,b,.82,s=>[x-w,top(s),s],s=>[x+w,top(s),s],col,style)
 for(const d of [-1,1]){
  const a=x+d*w
  m.ribbon(z,b,.9,s=>[a,top(s),s],s=>[a,box?.06:bus?.23:top(s)-.33,s],col,style)
  m.ribbon(z,b,1,s=>[a,top(s)+.025,s],s=>[a-d*.08,top(s)+.025,s],tourLipColor,4)
  if(glass||spring||code==='P'){
   for(let s=z+1;s<b;s+=4.2)m.box(a,0,s,.14,top(s),.17,tourSteel)
  }
  if(bus){
   for(let s=z+.9;s<b;s+=1.7)m.box(a,.78,s,.045,.53,1.53,0x294874,2)
   for(let s=z+1.3;s<b;s+=6.32)m.bar([a-.12,.27,s],[a+.12,.27,s],.29,0x18263d,0,8)
  }
  if(box)for(let s=z+.2;s<b;s+=.78)m.box(a,.094,s,.06,top(s)-.22,.074,0x873b39)
  if(spring)for(let s=z;s<b-.2;s+=1.28)m.box(x,h+.018,s+.31,w*2,.032,.63,0xfff2db)
 }
 for(const s of [z,b]){
  const offset=s===z?-1:1,h=top(s)
  m.box(x,bus?.26:box?.03:h-.34,s,w*2,bus?h-.26:box?h-.03:.34,.13,col,style)
  if(bus){
   m.box(x,.69,s+.09*offset,w*1.84,.62,.074,0x273b55,2)
   for(const d of [-1,1])m.box(x+w*d*.81,.36,s+.09*offset,.36,.15,.073,0xff4a56,4)
  }
  if(box)for(const d of [-1,1])m.box(x+.33*d,.12,s+.1*offset,.074,h-.24,.079,0xe6e9e7)
 }
 for(let s=z+2;s<b-4;s+=5.1){
  m.ribbon(s-.71,s+.71,.47,u=>[x-.042,top(u)+.036,u],u=>[x+.042,top(u)+.036,u],0xfff7db,14)
 }
 for(const v of [3.76,2.41])tourChevron(m,x,b-v,h+.065,spring?0xffce32:tourLipColor)
 // The GPU and gameplay share the hydraulic stroke and the simulation clock.
 if(raised)for(let i=dynamic+3;i<m.colors.length;i+=4)m.colors[i]+=32
}
export function tourLineGeometry(m,area,start){
 for(const l of m.route.linesAt(start))for(const p of l.parts){
  if(p.z<start||p.z>=start+80)continue
  if(p.type==='lip')tourDrawLip(m,p,area)
  else if(tourIsRail(p))tourDrawRail(m,p,area)
  else tourDrawDeck(m,p,area)
 }
}
