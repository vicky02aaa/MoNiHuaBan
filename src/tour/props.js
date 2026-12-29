import {TourMesh,tourTint,tourRng} from './mesh.js'
import {tourSign} from './paint.js'

const tourPalette={jump:0xf96a39,duck:0x665cf3,side:0xf13e5e,deck:0x087e99,break:0x45bcd4,
 spring:0xffb920,ramp:0x18bc9a,boost:0x4afce0,slow:0x59577e,wind:0xe4ae46,ice:0x8bbfd4}
const tourVehicles=new Set(['van','sedan','bus','truck','train','wagon','metro','plow','bumper','sweeper','cart','trolley'])
function tourWheels(m,x,y,s,r){
 for(const side of [-1,1]){
  const X=side*x
  m.bar([X-side*.21,y,s],[X+.01*side,y,s],r,0x18213a,0,10)
  m.bar([X,y,s],[X+.018*side,y,s],r*.53,0xa2b6c6,0,9)
  m.box(X+side*.018,y-r*.31,s,.03,.62*r,.62*r,0x7692a1)
 }
}
function tourCar(m,model,w,h,d){
 const ink=0x1a2d43,roof=0xf4fafb,light=0xfff9b9
 const rail=model==='train'||model==='wagon'||model==='metro'
 const cargo=model==='truck'||model==='van'||model==='wagon'
 const color=({van:0xdb6142,truck:0x04888d,bus:0xff8043,sedan:0x5076d0,metro:0x37b9c9,train:0xcf344a,
  wagon:0xc49968,plow:0xe6443c,bumper:0xec499a,sweeper:0xe69231,cart:0x956d46,trolley:0xf8be45})[model]
 const tyre=Math.min(.34,.212*h),cabin=model==='sedan'||model==='bumper'
 const isTrain=rail&&!cargo
 m.box(0,.08,0,1.92*w,h*.31,1.94*d,ink)
 m.box(0,h*.21,0,2*w,h*.33,2*d,color)
 if(cargo){
  m.box(0,h*.52,-d*.19,1.99*w,h*.48,1.6*d,model==='wagon'?0xb39368:0x688ea3,8,roof)
  m.box(0,h*.52,d*.8,1.9*w,h*.43,d*.4,0x36536c,2)
  for(let i=-1;i<=1;i++)m.box(i*w*.88,h*.5,-d,.05,h*.46,.046,roof)
 }else{
  const length=d*(cabin?1.29:1.96)
  m.box(0,h*.54,0,w*1.95,h*.38,length,ink,2)
  const count=rail||model==='bus'?6:2
  for(let i=0;i<=count;i++){
   m.box(0,h*.52,length*(i/count-.5),w*1.98,h*.41,.055,color)
  }
  const rear=length*-.5-.041
  m.box(0,h*.57,rear,1.78*w,.283*h,.03,0x213d5b)
  m.box(-w*.34,h*.59,rear-.02,.038,h*.25,.014,0x8695a2)
  m.box(0,h*.918,0,1.99*w,.082*h,length+.06,roof)
  if(isTrain||model==='bus')m.box(0,h*.78,rear-.037,w*.89,.08*h,.04,0xffbd52,4)
 }
 if(model==='plow')m.box(0,.02,-d,2*w,.53,.21,0xf7a429,5)
 if(model==='sweeper')for(const s of [-1,1])m.cone(s*w*.79,.01,-d,.33,.21,.22,ink,9)
 if(model==='cart')for(let i=0;i<5;i++)m.box((i-2)*w*.39,h*.36,-d,.06,h*.53,.06,0x55382f)
 if(model==='bumper')m.box(0,.14,0,2.06*w,.34,2.06*d,0x272340)
 for(const s of [-1,1]){
  const lamp=isTrain||model==='bus'?light:0xff5358
  m.box(s*w*.78,h*.33,-d-.015,w*.31,h*.132,.052,lamp,4)
  m.box(s*w*.96,h*.37,0,.033,.12,1.93*d,0xffdb78,4)
  tourWheels(m,w-.045,tyre,d*.67*s,tyre)
 }
 m.box(0,.12,-d,1.93*w,.12,.09,0x36495c)
 m.box(0,h*.3,-d-.024,.52,.16,.03,0xf8f3dd)
}
function tourPerson(m,cycle,h,d){
 const c=cycle?0xffb22b:0xd54265,y=cycle?h*.74:h*.65
 const hip=y-.36
 m.cone(0,hip,0,.19,.49,.236,c,7)
 m.cone(0,y+.128,-.04,.145,.22,.14,0xf3ba87,8)
 m.cone(0,y+.26,-.04,.18,.14,.105,cycle?0xffb122:0x2a2841,8)
 for(const s of [-1,1]){
  m.bar([s*.12,hip,0],[s*.146,cycle?.44:.08,s*.18],.097,0x2f3867)
  m.box(s*.146,cycle?.36:.02,s*.18,.19,.12,.26,0xfdf9ec)
  m.bar([s*.174,y+.05,0],[s*.26,y-.26,cycle?.42:.05],.08,c)
 }
 if(cycle){
  for(const s of [-1,1])tourWheels(m,.024,.335,s*(d-.34),.335)
  m.bar([0,.32,.68],[0,.32,-.68],.06,0x8bbac4)
  m.bar([0,.32,.68],[0,1.08,.42],.043,0xd2e3ef)
  m.box(0,.76,-.38,.66,.44,.41,0xf49e2e)
 }else{
  m.cone(0,h-.22,0,.74,.25,.11,0xf25474,10)
  m.bar([.19,.81,0],[.19,h-.09,0],.024,0xf4eee1)
 }
}
function tourRound(m,z,w,h,color){
 m.cone(0,0,z,w*.45,h*.44,w,color,9)
 m.cone(0,h*.44,z,w,h*.56,w*.39,tourTint(color,1.18),9)
}
function tourDuckHead(m,model,w,h,d,c){
 const rail=0x313950
 switch(model){
 case 'icicle':case 'rock':
  for(let i=-3;i<=3;i++)m.cone(i*w*.28,.02,0,.02,h,w*.19,model==='rock'?0x997663:0xb1e6ff,5)
  m.box(0,h-.13,0,2*w,.13,d*2,0x6585ad)
  break
 case 'cable':case 'pipe':case 'bough':
  m.bar([-w,h*.5,0],[w,h*.5,0],h*.46,model==='bough'?0x774d35:rail,0,9)
  for(let i=-2;i<=2;i++)m.box(i*w*.41,0,0,.17,h,d*2,model==='bough'?0x87b859:0xf6b72a)
  break
 case 'fabric':case 'shutter':
  for(let i=-4;i<=4;i++)m.box(i*w*.22,model==='fabric'?.04*(i%2)**2:0,0,w*.21,h,d*2,model==='shutter'?0x70889e:i%2?0xffffff:0xfc6662)
  break
 case 'awning':case 'parasol':
  if(model==='parasol')m.cone(0,0,0,w,h,.13,0xff3850,10,d/w)
  else for(let i=-4;i<=4;i++)m.box(i*w*.22,0,0,w*.217,h,d*2,i%2?0xfff4d5:0xe04548)
  break
 case 'bell':
  m.cone(0,.1,0,w,h*.25,w*.65,0xe5a940,12)
  m.cone(0,h*.25,0,w*.65,h*.75,w*.38,0xc68339,12)
  m.cone(0,0,0,.2,.26,.23,0x755235)
  break
 case 'press':case 'container':
  m.box(0,0,0,w*2,h,d*2,model==='press'?0x526881:0xec5d3f,8)
  for(const sign of [-1,1])m.box(sign*w*.74,0,-d,.13,h,.06,rail)
  break
 case 'chair':case 'cage':
  m.box(0,0,0,w*2,.16,2*d,c)
  m.box(0,0,d*.83,w*2,h,d*.22,0xc84456,model==='cage'?17:0)
  for(const r of [-1,1])m.bar([r*w,.15,-d],[r*w,h,d],.064,rail)
  break
 case 'sign':case 'gantry':
  m.box(0,0,0,w*2,h,2*d,0x243a61)
  tourSign(m,0,.01,-d-.01,w*1.6,h-.02,model==='sign'?'夜市':'慢行')
  break
 case 'wing':case 'skate':
  m.box(0,h*.25,0,w*2,h*.47,d*2,c)
  for(const s of [-1,1])m.bar([s*w*.73,.08,-d],[s*w,.38,d],.085,0xffad47)
  break
 default:
  m.box(0,0,0,w*2,h,d*2,model==='beam'?0xffb24a:0xdf4f49,5)
  m.box(0,h*.75,0,w*2.06,h*.25,d*2.03,rail)
 }
 // Indigo lower rim always means crouch. The V chevrons are readable in fog.
 m.box(0,0,-d-.036,w*2,.118,.085,0xa48aff,4)
 for(let i=-1;i<=1;i++)for(const s of [-1,1]){
  const x=i*w*.55
  m.bar([x,.08,-d-.102],[x+s*.21,.28,-d-.102],.048,0xffffff,4)
 }
}
function tourJumpProp(m,model,w,h,d,c){
 switch(model){
 case 'fence':case 'plank':case 'pallet':
  for(const r of [-1,1])m.box(w*.84*r,0,0,.14,h,.22,0x503c35)
  for(let i=0;i<3;i++)m.box(0,h*i/3,-d+.06,2*w,h*.27,.12,model==='fence'?0xe65a34:0xc8894e,7)
  break
 case 'skis':case 'ties':case 'rods':
  for(let i=-4;i<5;i++)m.bar([i*w*.21,0,-d],[i*w*.21,h*.82,d],.098,model==='skis'&&i%2?0x239aba:0xd17532)
  break
 case 'cable':case 'pipe':case 'log':case 'barrel':case 'root':
  m.bar([-w,h*.5,0],[w,h*.5,0],h*.49,model==='pipe'?0x536573:model==='barrel'?0xda3834:0x965634,0,10)
  for(const s of [-1,1]){
   m.bar([s*w*.65,h*.5,0],[s*w*.77,h*.5,0],h*.52,model==='log'?0x70422b:0xfcb94a,0,10)
   if(model==='root')m.bar([0,.26,0],[w*s,0,s*d],.17,0x9e6744)
  }
  break
 case 'brush':case 'ball':case 'jar':
  tourRound(m,0,w,h,model==='brush'?0xad7345:model==='jar'?0xb05e34:0xffffff)
  if(model==='ball')for(let i=0;i<5;i++)m.box(Math.cos(i*1.257)*.3,h*.44+.26*Math.sin(i*1.257),-.27,.14,.13,.16,0x23354d)
  if(model==='jar')m.cone(0,h*.67,0,w*.33,h*.36,w*.49,0xb04c2b)
  break
 case 'barrier':case 'grate':case 'lid':
  m.box(0,0,0,w*2,h,2*d,c,model==='grate'?17:5)
  for(const s of [-1,1])m.box(s*w*.91,0,0,.19,h,d*2.08,0x22324d)
  break
 case 'flower':case 'fruit':
  m.box(0,0,0,w*2,h*.61,d*2,model==='flower'?0xd9ced7:0xbe8149,7)
  for(let i=-3;i<4;i++)m.cone(w*.25*i,h*.61,0,.21,h*.39,.1,i%2?0xfa9cbc:0x81b041)
  break
 case 'tire':case 'valve':
  m.bar([0,h*.5,-d],[0,h*.5,d],w,model==='tire'?0x192131:0xf76539,0,12)
  m.bar([0,h*.5,-d-.03],[0,h*.5,-d],w*.56,0x63758e,0,10)
  break
 case 'surf':
  m.cone(0,.14,0,w,h*.45,w*.75,0xfea936,9,.25)
  m.box(0,0,0,.22,h,.46,0x50889d)
  break
 case 'horse':
  m.box(0,.27,0,w*1.44,.44,.74,0xe39d58)
  m.box(-w*.73,.54,0,.55,.57,.4,0xffc676)
  for(const s of [-1,1])m.box(w*.52*s,0,0,.17,.31,.17,0x754b37)
  break
 default:throw Error('Missing jump shape '+model)
 }
}

export function tourProp(spec){
 const {w,h,depth:d,kind,model}=spec
 const body=new TourMesh(),frame=new TourMesh(),c=tourPalette[kind],m=body
 const foot=0x212d46
 if(kind==='duck'){
  tourDuckHead(m,model,w,h-1.19,d,c)
  for(const s of [-1,1]){
   frame.box(s*w,0,0,.16,h,.19,foot)
   frame.box(s*w,.27,0,.17,.37,.21,0x8f8cff,4)
  }
 }else if(tourVehicles.has(model))tourCar(m,model,w,h,d)
 else if(kind==='jump')tourJumpProp(m,model,w,h,d,c)
 else if(kind==='break'){
  if(model==='plank'||model==='pallet'||model==='jar')tourJumpProp(m,model,w,h,d,c)
  else if(model==='glass'){
   m.box(0,0,0,2*w,h,2*d,0x8cdef3,18)
   for(const r of [-1,1])m.bar([r*w*.32,.1,-d-.02],[r*w*.32+w*.45,h*.89,-d-.02],.054,0xc6f6ff,4)
  }else if(model==='box'||model==='paper'){
   for(let i=0;i<3;i++)for(const s of [-1,1]){
    if(model==='paper')m.cone(w*.48*s,i*h/3,0,.45,h*.32,.38,0xff7355,9,1,4)
    else{
     m.box(w*.5*s,i*h/3,0,w*.97,h*.328,d*2,i%2?0xa8774e:0xc88b56)
     m.box(w*.5*s,i*h/3,-d-.014,.13,h*.33,.04,0xf7dfa1)
    }
   }
  }
 }else if(kind==='ramp'||kind==='spring'){
  const color=({rock:0xb66a42,dune:0xfbb965,slab:0x525966,awning:0xda5470,glass:0x54c5f5,spray:0x30d6ea,fence:0xe79c31,wedge:0x3a556b})[model]||c
  const y=t=>kind==='ramp'?h*t*t:h*Math.sin(t*Math.PI)
  for(let i=0;i<10;i++){
   const a=i*.1,b=a+.1,s=d*(2*a-1),e=d*(2*b-1)
   const col=i%3===1?0x6bf7c4:color
   m.quad([-w,y(a),s],[w,y(a),s],[w,y(b),e],[-w,y(b),e],col,i%3===1?4:model==='spray'?3:0)
   for(const r of [-1,1]){
    m.quad([r*w,0,s],[r*w,0,e],[r*w,y(b),e],[r*w,y(a),s],foot)
    m.bar([r*w,y(a)+.04,s],[r*w,y(b)+.04,e],.048,0x5bffce,4,4)
   }
  }
  if(kind==='ramp')m.box(0,0,d,.1+w*2,h,.08,foot)
 }else if(['slow','boost','ice','wind'].includes(kind)){
  m.box(0,0,0,2*w,h,2*d,c,model==='belt'?5:model==='dune'?12:model==='vane'?18:3)
  for(const side of [-1,1]){
   m.box(side*w,0,0,.095,.08,d*2,0xeafefa,4)
   if(model==='vane'){
    m.box(side*w,0,0,.07,1.4,.07,foot)
    m.quad([w*side,1.4,0],[w*side,.9,0],[w*side+.7,1.12,0],null,0xffda4b,4)
   }
  }
  if(kind==='boost')for(let i=-2;i<3;i++)for(const r of [-1,1])m.bar([0,.09,i+1],[r*w*.7,.09,i],.063,0xfffbcc,4)
 }else if(model==='walker'||model==='bike')tourPerson(m,model==='bike',h,d)
 else if(model==='bench'){
  m.box(0,.32,0,w*2,.2,2*d,0xab6f40,7)
  for(const side of [-1,1])m.box(w*.8*side,0,0,.22,.36,2*d,foot)
 }else if(model==='rock'||model==='column'){
  m.cone(0,0,0,w,h*.58,w*.84,0x7e6463,7)
  m.cone(0,h*.58,0,w*.84,h*.42,w*.38,0xc2afa6,7)
 }else if(model==='blade'){
  m.bar([0,h*.5,-d],[0,h*.5,d],.29,foot)
  for(let i=0;i<3;i++){
   const a=i*2.094
   m.bar([0,h*.5,0],[w*Math.cos(a),h*.5+h*.48*Math.sin(a),0],.184,0xf6a240)
  }
 }else if(model==='sub'){
  m.bar([0,.9,-d*.52],[0,.9,d*.52],.83,0xf79627,0,10)
  m.cone(0,1,0,.52,.69,.21,0xffca43)
  m.box(0,.96,-d*.54,.91,.37,.11,0x3c5b84)
  for(const side of [-1,1])m.box(side*.86,.68,0,.52,.14,.84,0x62efed,4)
 }else if(model==='spray'){
  for(let i=-3;i<=3;i++)m.cone(w*.25*i,0,0,.33,h*(1-Math.abs(i)*.1),.12,0x62dcff,7,1,3)
 }else if(model==='stairs'){
  for(let i=0;i<6;i++)m.box(0,0,-d+d*(i+.5)/3,w*2,h*(i+1)/6,d/3,0x869fb4,8)
 }else if(model==='fan'){
  m.box(0,0,0,w*2,h,d*2,0x4a6983,8)
  for(let i=0;i<6;i++)frame.bar([0,0,-d-.03],[.74*w*Math.cos(i*1.047),.74*w*Math.sin(i*1.047),-d-.03],.13,0xe3ba75)
 }else if(['ledge','vault','lift'].includes(model)){
  m.box(0,0,0,w*1.92,h*.84,2*d,foot,model==='lift'?5:8)
  m.box(0,h*.84,0,w*2,h*.16,d*2,c)
 }else throw Error('Unknown facility '+model)
 // A common signalling language across regions.
 if(kind==='jump'||kind==='side'||kind==='deck'||kind==='break'){
  const col=kind==='deck'?0x4efcdc:kind==='break'?0x8dfbff:kind==='jump'?0xffb249:0xff4460
  m.box(0,kind==='deck'?h-.07:.055,-d-.029,w*2,.083,.065,col,4)
  if(kind==='break')for(let i=-1;i<=1;i++)for(const r of [-1,1]){
   m.bar([i*w*.5-.12,h*.48+.16*r,-d-.08],[i*w*.5+.12,h*.48,-d-.08],.045,0xffffdf,4)
  }
 }
 return {body,frame}
}

// Cache shapes, not world instances. A stream owns only its live nodes.
export function buildTourProps(T,root,material){
 const models=new Map(),live=new Map(),pool=[]
 const dust=new TourMesh(),rng=tourRng(3411,1)
 for(let i=0;i<4;i++)dust.box(rng()*.2,.1,rng()*.1,.085,.05,.08,0xffdd9a,4)
 const bits=dust.geometry(T)
 function release(id,slot){
  slot.root.visible=false
  live.delete(id)
  pool.push(slot)
 }
 function reset(){for(const [id,slot] of live)release(id,slot)}
 function get(id,model){
  if(live.has(id))return live.get(id)
  let slot=pool.pop()
  if(!slot){
   const p=new T.Group(),a=new T.Mesh(bits,material),b=new T.Mesh(bits,material)
   p.add(a,b);root.add(p)
   slot={root:p,a,b}
  }
  slot.a.geometry=model.a;slot.b.geometry=model.b||bits;slot.b.visible=!!model.b
  for(const mesh of [slot.a,slot.b]){
   mesh.position.set(0,0,0);mesh.scale.set(1,1,1);mesh.rotation.set(0,0,0)
  }
  slot.root.visible=true;slot.root.scale.set(1,1,1)
  live.set(id,slot)
  return slot
 }
 function update(g){
  const active=new Set(),route=g.route
  for(const o of g.obstacles){
   if(o.hit||o.z-g.z>126||g.z-o.z>o.depth+14)continue
   // Leave the road immediately behind a ducked gate visible to the boom.
   if(g.z>o.z+.12&&Math.abs(g.x-o.x)<o.w+1.43&&g.y<o.h+.24)continue
   active.add(o.id)
   const spec=o.spec
   if(!models.has(spec)){
    const {body,frame}=tourProp(spec)
    models.set(spec,{a:body.geometry(T),b:frame.indices.length?frame.geometry(T):null})
   }
   const slot=get(o.id,models.get(spec)),p=route.map(o.z,o.x)
   const slope=Math.atan((route.road(o.z+.5)-route.road(o.z-.5))/route.metric(o.z,o.x))
   slot.root.position.set(p.x,route.road(o.z)+.016,p.z)
   slot.root.rotation.set(slope,-p.angle,0,'YXZ')
   slot.a.position.y=o.bottom
   slot.a.scale.y=(o.h-o.bottom)/(spec.h-(o.kind==='duck'?1.19:0))
   if(o.kind==='duck')slot.b.scale.y=o.h/spec.h
   if(spec.model==='fan'){slot.b.position.y=o.h*.5;slot.b.rotation.z=g.time*4}
   else if(spec.motion==='roll'||spec.model==='valve'){
    const axis=['log','barrel'].includes(spec.model)?'x':'z'
    const spin=o.spin*(['log','barrel','tire','valve'].includes(spec.model)?1:.116)
    slot.a.rotation[axis]=spin
    const h=o.h*.5
    slot.a.position.y=o.bottom+h*(1-Math.cos(spin))
    slot.a.position[axis==='x'?'z':'x']=Math.sin(spin)*h*(axis==='x'?-1:1)
   }else if(spec.model==='vault')slot.a.rotation.y=.32*Math.sin(o.spin)
   slot.root.name=spec.label
  }
  for(const d of g.tour.debris){
   const t=g.time-d.at
   for(let i=0;i<12;i++){
    const id='burst'+d.seed+'-'+i
    active.add(id)
    const slot=get(id,{a:bits}),dx=(i%2?1:-1)*t*(1+i%5),z=d.z+t*(i%3+1)*3
    const p=route.map(z,d.x+dx)
    slot.root.position.set(p.x,route.road(z)+Math.max(.02,.51+(3+i%4)*t-7.5*t*t),p.z)
    slot.root.scale.setScalar(1-t/1.15)
    slot.root.rotation.set(t*7.6,i,t*13)
   }
  }
  for(const [id,slot] of live)if(!active.has(id))release(id,slot)
 }
 return {update,reset}
}
