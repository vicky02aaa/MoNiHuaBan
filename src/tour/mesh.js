import {clamp,mixSeed} from '../math.js'

// Shared, indexed, flat-shaded batches. Inputs are [across, above road, station].
// Bake static meshes in block-local coordinates to preserve detail after long runs.
export const finishTour=Object.freeze({
 flat:0,road:1,glass:2,water:3,lamp:4,hazard:5,stone:6,wood:7,steel:8,sign:9,
 snow:10,ice:11,sand:12,wet:13,light:14,grass:15,window:16,mesh:17
})
export function tourRng(seed,id){
 let n=mixSeed(seed,id)
 return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
}
export function tourTint(rgb,k){
 const tint=n=>clamp(Math.round(n*k),0,255)
 return (tint(rgb>>>16)<<16)|(tint(rgb>>8&255)<<8)|tint(rgb&255)
}
export function tourMix(a,b,t){
 const blend=k=>Math.round(((a>>>k)&255)*(1-t)+((b>>>k)&255)*t)
 return blend(16)<<16|blend(8)<<8|blend(0)
}
export class TourMesh{
 constructor(route=null,start=0){
  this.route=route
  this.start=start
  this.origin=route?[0,route.road(start),-start]:[0,0,0]
  this.pos=[];this.colors=[];this.uv=[];this.indices=[]
  this.rows=new Map()
 }
 // Cache frames shared by adjacent strips, both shoulders and roadside props.
 point(x,h,s){
  if(!this.route)return [x,h,-s]
  let frame=this.rows.get(s)
  if(!frame){
   const p=this.route.map(s)
   frame=[p.x,this.route.road(s)-this.origin[1],p.z+this.start,Math.cos(p.angle),Math.sin(p.angle)]
   this.rows.set(s,frame)
  }
  return [frame[0]+x*frame[3],frame[1]+h,frame[2]+x*frame[4]]
 }
 vertex(v,color,style,u,w){
  this.pos.push(...v)
  this.colors.push(color>>>16,color>>>8&255,color&255,style)
  this.uv.push(u,w)
 }
 // Use face-specific quad dimensions for tiling (units in metres).
 quad(a,b,c,d,color,style=0,scale=1,uv=null){
  const i=this.pos.length/3,pt=this.point.bind(this)
  const A=pt(...a),B=pt(...b),C=pt(...c),D=d?pt(...d):null
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  const u=style&&!uv?distance(a,b)*scale:1,h=style&&!uv?distance(a,d||c)*scale:1
  const [x0,y0,x1,y1]=uv||[0,0,u,h]
  this.vertex(A,color,style,x0,y0);this.vertex(B,color,style,x1,y0);this.vertex(C,color,style,x1,y1)
  this.indices.push(i,i+1,i+2)
  if(D){this.vertex(D,color,style,x0,y1);this.indices.push(i,i+2,i+3)}
 }
 // x,z centre, y is the bottom. For long wall spans use ribbon().
 box(x,y,z,w,h,d,color,style=0,cap=null){
  const l=x-w*.5,r=x+w*.5,a=z-d*.5,b=z+d*.5,t=y+h
  const A=[l,y,a],B=[r,y,a],C=[r,y,b],D=[l,y,b]
  const E=[l,t,a],F=[r,t,a],G=[r,t,b],H=[l,t,b]
  this.quad(A,B,F,E,color,style)
  this.quad(C,D,H,G,tourTint(color,.73),style)
  this.quad(D,A,E,H,tourTint(color,.78),style)
  this.quad(B,C,G,F,tourTint(color,.91),style)
  this.quad(E,F,G,H,cap??tourTint(color,1.13),style===2||style===16?0:style)
  if(y>.03)this.quad(D,C,B,A,tourTint(color,.59))
 }
 // Faceted frustum around the vertical axis.
 cone(x,y,z,r,h,top,color,n=7,stretch=1,style=0){
  const ring=(i,a,b)=>[x+Math.cos(i*Math.PI*2/n)*a,b,z+Math.sin(i*Math.PI*2/n)*a*stretch]
  for(let i=0;i<n;i++){
   const a=ring(i,r,y),b=ring(i+1,r,y),c=ring(i+1,top,y+h),d=ring(i,top,y+h)
   this.quad(a,b,c,top?d:null,tourTint(color,.88+.13*Math.cos(i*6.28/n+1)),style)
   if(top&&i>0&&i<n-1)this.quad(ring(0,top,y+h),c,d,null,tourTint(color,1.14),style)
  }
 }
 bar(a,b,r,color,style=0,sides=5){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],len=Math.hypot(x,y,z)
  if(len<.00001)return
  const l=Math.hypot(x,z)
  const u=l?[z/l,0,-x/l]:[1,0,0],v=[y*u[2]/len,(z*u[0]-x*u[2])/len,-y*u[0]/len]
  const offset=(p,i)=>p.map((k,j)=>k+r*(u[j]*Math.cos(i*Math.PI*2/sides)+v[j]*Math.sin(i*Math.PI*2/sides)))
  let prevA=offset(a,0),prevB=offset(b,0)
  for(let i=1;i<=sides;i++){
   const nextA=offset(a,i),nextB=offset(b,i)
   this.quad(prevA,prevB,nextB,nextA,tourTint(color,.92+.16*Math.sin(i*Math.PI*2/sides)),style)
   prevA=nextA;prevB=nextB
  }
 }
 ribbon(a,b,step,left,right,color,style=0){
  const n=Math.max(1,Math.ceil((b-a)/step))
  let L=left(a),R=right(a)
  for(let i=1;i<=n;i++){
   const z=a+(b-a)*i/n,l=left(z),r=right(z)
   this.quad(L,R,r,l,typeof color==='function'?color(z):color,style,1,[L[0],L[2]-this.start,R[0],z-this.start])
   L=l;R=r
  }
 }
 geometry(T){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  g.setAttribute('tint',new T.Uint8BufferAttribute(this.colors,4,false))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.indices)
  return g
 }
 bake(T,material){
  const mesh=new T.Mesh(this.geometry(T),material)
  mesh.position.set(...this.origin)
  return mesh
 }
}
