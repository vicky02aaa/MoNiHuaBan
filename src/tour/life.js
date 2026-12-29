import {TourMesh,tourRng,tourTint} from './mesh.js'
import {tourProp} from './props.js'

function oceanAnimal(m,x,y,z,size,top,belly,whale=false){
 // Cross sections around the spine, narrowing toward the tail stock.
 const spine=whale?[[3.4,.22],[3.1,.7],[2.4,1.03],[1,1.2],[-.4,1.02],[-1.8,.65],[-3.1,.36],[-3.65,.19]]:
  [[2,.07],[1.46,.44],[.52,.79],[-.58,.68],[-1.5,.14]]
 const n=whale?12:6
 const p=(a,b,c)=>[x+a*size,y+b*size,z+c*size]
 const rim=(i,k)=>{
  const [a,r]=spine[i],theta=k*Math.PI*2/n
  return p(a,r*Math.sin(theta)+.054*a,r*Math.cos(theta)*.87)
 }
 for(let i=1;i<spine.length;i++)for(let k=0;k<n;k++){
  m.quad(rim(i-1,k),rim(i,k),rim(i,k+1),rim(i-1,k+1),k>=n*.5&&k<n*.93?belly:tourTint(top,.95+.12*Math.sin(k*6.28/n)),14)
 }
 for(const i of [0,spine.length-1])for(let k=1;k<n-1;k++)m.quad(rim(i,0),rim(i,k),rim(i,k+1),null,top,14)
 if(whale){
  for(const k of [-1,1]){
   m.quad(p(.93,0,.88*k),p(.31,-.38,.62*k),p(-1.95,-.8,2.15*k),p(-1.19,-.37,2.12*k),0x239ecd,14)
   m.quad(p(.93,0,.88*k),p(.31,-.38,.62*k),p(-1.95,-.84,2.15*k),null,0xb7fff5,14)
   m.cone(x+size*2.32,y+size*.13,z+k*size*.89,.094*size,.16*size,.07*size,0x173146,7)
   for(let i=0;i<7;i++){
    const q=.96+.068*Math.sin(i*.51)
    m.bar(p(2.77-i*.32,.29+Math.sin(i*11)*.14,k*q),p(2.72-i*.32,.4,k*q),.063*size,0xabfbff,4,4)
   }
  }
  m.quad(p(-.86,.68,0),p(-1.92,.55,0),p(-2.1,1.39,0),null,top,14)
 }else{
  for(const k of [-1,1])m.quad(p(-1.1,.25*k,0),p(-1.3,-.23*k,.04),p(-2.36,.97*k,0),null,0xffbf67)
 }
}
function cabinShape(m,c){
 m.box(0,-2.82,0,2.51,2.13,2.74,c,8)
 m.box(0,-2.4,0,2.55,1.19,2.78,0x355873,2)
 m.box(0,-.71,0,2.82,.22,3.05,0x23345f)
 m.bar([0,-.5,0],[0,0,0],.084,0x1c3147)
 for(const s of [-1,1]){
  m.box(s*1.24,-2.48,0,.14,1.86,.12,0x486285)
  m.box(s*.81,-2.71,-1.4,.58,.13,.07,0xffedb4,4)
 }
}
function makeLifeShape(key){
 const m=new TourMesh()
 if(key==='metro'||key==='rail'||key==='car'){
  const car=key==='car'
  return tourProp({model:car?'sedan':key==='rail'?'train':'metro',kind:'deck',w:car?.95:1.55,h:car?1.32:3.22,depth:car?1.84:4.59}).body
 }
 if(key==='bike'||key==='walker')return tourProp({model:key,w:.55,h:1.76,depth:1.03,kind:'side'}).body
 if(key==='whale')oceanAnimal(m,0,0,0,2.6,0x257eaf,0xa5edfc,true)
 if(key==='flukes'){
  for(const s of [-1,1]){
   m.quad([1,.02,0],[-.42,.52,s*2.7],[-2.66,.23,s*4.96],[-1.7,-.06,.14*s],0x2184ac,14)
   m.quad([1,0,0],[-.42,.28,s*2.75],[-2.66,.16,s*4.95],[-1.7,-.08,.14*s],0x6bb8d6,14)
  }
 }
 if(key==='shoal'){
  const rand=tourRng(700,42)
  for(let i=0;i<21;i++){
   const x=rand()*10-5,y=.32*x+rand()*3,z=rand()*3-1
   oceanAnimal(m,x,y,z,.13+.15*rand(),i%3?0x3fabc0:0xff983e,0xd1ffff)
  }
 }
 if(key==='rotor'){
  m.bar([0,0,-.75],[0,0,.76],1.36,0xe8eeff,0,12)
  for(let i=0;i<3;i++){
   const a=i*Math.PI*2/3
   const p=(r,d=0)=>[r*Math.cos(a)-d*Math.sin(a),r*Math.sin(a)+d*Math.cos(a),0]
   m.quad(p(.48,-.35),p(12.3,.06),p(12.3,.74),p(3.6,1.09),0xf8ffff)
   m.quad(p(12.3,.06),p(15.5,.46),p(15.5,.73),p(12.3,.74),0xff685c)
  }
 }
 if(key==='gondola'||key==='wheel-cab')cabinShape(m,key==='gondola'?0xfa424d:0xffac39)
 if(key==='wheel'){
  const pos=(r,a)=>[r*Math.cos(a),r*Math.sin(a),0]
  for(let k=0;k<36;k++){
   const a=k*Math.PI/18,b=a+Math.PI/18
   m.bar(pos(19,a),pos(19,b),.32,0xff709a,4)
   m.bar(pos(16,a),pos(16,b),.14,0xffd477,4)
   m.bar(pos(0,0),pos(19,a),.074,0x8fdefd,4,4)
  }
 }
 if(key==='sailboat'){
  m.box(0,0,0,2.68,.85,6.91,0xf7eee4)
  m.box(0,.79,0,2.51,.21,6.64,0xf65535)
  m.bar([0,.84,0],[0,10,0],.07,0x2f5574)
  m.quad([0,9.9,0],[0,1.49,0],[1.9,1.64,-3.11],null,0xffebcb)
  m.quad([0,8.45,0],[0,1.39,0],[-2.77,1.76,3.05],null,0xff7155)
 }
 if(key==='balloon'){
  for(const [y,h,a,b] of [[0,3,.77,3.75],[3,3.72,3.75,4.2],[6.72,1.68,4.2,3.2],[8.4,1,3.2,.07]]){
   for(let i=0;i<14;i++){
    const p=(k,r,t)=>[r*Math.cos(k*Math.PI/7),t,r*Math.sin(k*Math.PI/7)]
    m.quad(p(i,a,y),p(i,b,y+h),p(i+1,b,y+h),p(i+1,a,y),i%2?0xffae41:0xff4556)
   }
  }
  for(const k of [-1,1])m.bar([k*.64,.1,0],[k*.53,-1.62,0],.047,0x704956)
  m.box(0,-2.42,0,1.47,1.06,1.57,0x825436,7)
 }
 if(key==='gulls'){
  for(let i=0;i<7;i++){
   const x=(i-3)*1.35,z=i%3*1.8,y=Math.cos(i*1.42)*.7
   for(const r of [-1,1]){
    m.quad([x,y,z],[x+r*.36,y+.29,z+.04],[x+r*.71,y+.16,z-.16],[x+r*.28,y+.09,z-.14],0xfffdf7)
   }
  }
 }
 if(key==='blimp'){
  // Fabric paraglider with two lines, a seat and a suspended pilot.
  for(let i=-6;i<6;i++){
   const p=(j,s)=>[.92*j,3.7*Math.cos(j*.18),s]
   m.quad(p(i,0),p(i,2.2),p(i+1,2.2),p(i+1,0),i%3?0xff5138:0xffcf47)
   if(i%3===0)m.bar(p(i,.74),[.06*i,-2.66,1.1],.031,0x363049)
  }
  m.box(0,-3.25,1,.61,.75,.41,0x294160)
  m.cone(0,-2.58,1,.28,.46,.13,0xffdc72,6)
  m.box(0,-3.26,.56,.48,.36,1.23,0x445174)
 }
 if(!m.pos.length)throw Error('Unknown tour scenery '+key)
 return m
}

// Bounded instance pool. Longitudinal positions follow simulation time, so a
// stopped, paused or replayed run always sees the same carriage and lift phase.
export function buildTourLife(T,root,material){
 const shapes=new Map(),nodes=[],hinge=new T.Vector3()
 const layer=new T.Group()
 layer.name='沿线风景';root.add(layer)
 function reset(){for(const node of nodes)node.visible=false}
 function update(g){
  const r=g.route,t=g.time,s=g.z,quality=g.display?.active
  const lite=quality==='low',range=lite?118:quality==='medium'?168:212
  let count=0
  function place(kind,z,x,h,yaw=0,roll=0,scale=1,pitch=0,worldY=null){
   if(z<s-18||z>s+range||scale<.08)return
   if(!shapes.has(kind))shapes.set(kind,makeLifeShape(kind).geometry(T))
   const mesh=nodes[count]??=new T.Mesh(shapes.get(kind),material)
   if(!mesh.parent)layer.add(mesh)
   count++
   mesh.name=kind;mesh.visible=true;mesh.geometry=shapes.get(kind)
   const p=r.map(z,x)
   mesh.position.set(p.x,worldY??r.road(z)+h,p.z)
   mesh.rotation.set(pitch,yaw-p.angle,roll,'YXZ')
   mesh.scale.setScalar(scale)
   return mesh
  }
  for(let n=Math.floor((s-18)/640);n<=Math.floor((s+range)/640);n++){
   const base=n*640,id=r.regionAt(base).id
   const zone=u=>base+u
   const pitch=(z,x)=>Math.atan((r.road(z+1)-r.road(z-1))/(2*r.metric(z,x)))
   function moving(step,speed,phase,fn){
    const offset=((t*speed+phase)%step+step)%step
    for(let u=offset-step;u<640;u+=step){
     if(zone(u)<s-(id==='metro'||id==='rail'?61:18)||zone(u)>s+range||u<0&&id!=='metro'&&id!=='rail')continue
     fn(u,zone(u))
    }
   }
   if(id==='resort'){
    for(const d of [-1,1])moving(42,d*4.4,5,z=>place('gondola',zone(z),d*9.15,14,0,.041*Math.sin(t*1.8+z*.15)))
   }else if(id==='ridge'){
    for(let j=0;j<8;j++)place('rotor',zone(48+j*80),-19,32,0,t*.91+j*.43)
   }else if(id==='fair'){
    for(const j of [0,3,6]){
     const z=zone(48+j*80),x=j===3?30:-30,a=t*.16+j
     place('wheel',z,x,22,0,a)
     const m=lite?6:12
     for(let k=0;k<m;k++){
      const theta=a+Math.PI*2*k/m
      const o=place('wheel-cab',z,x,0,0,.046*Math.cos(t+k),.92,0,r.road(z)+22+19*Math.sin(theta))
      if(o){
       const dir=r.map(z).angle
       o.position.x+=19*Math.cos(theta)*Math.cos(dir);o.position.z+=19*Math.cos(theta)*Math.sin(dir)
      }
     }
    }
   }else if(id==='reef'){
    for(let j=0;j<6;j++){
     // Alternate a slow crossing above the vault with a pass beside the glass.
     // The tangent of the ellipse changes continuously, including at the ends.
     const a=t*.19+j*2.64,along=j%3!==1,d=j%3===0?1:-1
     const z=zone(65+j*101)-(along?d*12:14)*Math.cos(a)
     const x=along?d*(18.4+1.34*Math.sin(a)):20*Math.sin(a)
     const h=(along?3.8:16.82)+1.3*Math.sin(j*1.6+t*.86)
     const yaw=along?d*1.57+.12*Math.cos(a*2):Math.atan2(14*Math.sin(a),20*Math.cos(a))
     const roll=.07*Math.sin(j+t)
     const body=place('whale',z,x,h,yaw,roll)
     if(body){
      const tail=place('flukes',z,x,h,yaw,roll+.45*Math.sin(t*2.7+j))
      tail.position.copy(body.position).add(hinge.set(-9.42,-.51,0).applyQuaternion(body.quaternion))
     }
    }
    if(!lite)for(let j=0;j<16;j++){
     const d=j%2?1:-1,z=zone(24+j*38)
     place('shoal',z,d*(15.92+Math.sin(t*.74+j)*1.96),2+Math.sin(j+t*.42)*1.75,d*1.29,.16*Math.cos(t+j),1.18)
    }
   }else if(id==='metro'||id==='rail'){
    for(const d of [-1,1]){
     const x=d*(id==='rail'?11.7:12.25)
     moving(118,d*(id==='metro'?21:14),d*21+51,(u,z)=>{
      for(let i=0;i<5;i++){
       const k=z+i*9.43
       if(k<base+5||k>base+634)continue
       place(id,k,x,id==='rail'?.21:.05,d<0?Math.PI:0,0,1,d*pitch(k,x))
      }
     })
    }
   }else if(id==='flyover'){
    for(const d of [-1,1])moving(33,d*21,18,(u,z)=>place('car',z,14*d,d>0?7.34:-1.65,d<0?Math.PI:0,0,1,d*pitch(z,14*d)))
   }
   if(['summit','falls','ridge','pass','mesa'].includes(id)){
    for(let j=0;j<4;j++){
     const z=zone(j*151+84)
     if(id==='mesa'||id==='summit')place('balloon',z,19*Math.sin(j*41+t*.087),19+6*Math.sin(t*.4+j),t*.23,0,1.12)
     else place('blimp',z,-8+12*Math.cos(t*.19+j),12+.83*Math.sin(t+j),Math.cos(t*.23)*.56,.29*Math.cos(t*.64+j),1.15)
    }
   }
   if(['beach','span','port','dam','falls'].includes(id)){
    for(let i=0;i<6;i++){
     const z=zone(62+i*107)
     place('gulls',z,12*Math.cos(t*.42+i),7.44+1.64*Math.sin(t*.91+i),.45*Math.cos(i+t*.16),.21*Math.sin(t+i))
     if(id==='beach'||id==='span')place('sailboat',z,-31+5*Math.sin(i+t*.32),-18,.78,.07*Math.cos(i+t),1.47)
    }
   }
   if(!lite&&['rain','market','avenue','arches','park','blossom'].includes(id)){
    const wet=id==='rain'
    for(const d of [-1,1])moving(75,d*(wet?1.5:5.76),d*42,(u,z)=>{
     const x=d*(wet?9.92:8.12)
     place(wet?'walker':'bike',z,x,.092,d<0?Math.PI:0,Math.sin(t*3)*.035,.94,d*pitch(z,x))
    })
   }
  }
  for(let i=count;i<nodes.length;i++)nodes[i].visible=false
 }
 return {reset,update}
}
