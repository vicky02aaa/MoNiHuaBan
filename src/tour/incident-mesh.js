import {TourMesh} from './mesh.js'
import {tourProp} from './props.js'
import {incidentHeight} from './incidents.js'
import {smoothTour} from '../math.js'

const incidentPaint={
 powder:[0xe2f5ff,10],heave:[0x7287a6,8],frost:[0x88d5fc,11],drift:[0x678984,8],gust:[0x4674ad,5],draft:[0x25baa8,8],
 rumble:[0x8b7566,6],brake:[0x994b3a,5],torrent:[0x379ebc,3],tilt:[0x73789d,8],spring:[0xbd4a91,8],
 slip:[0x317ba8,3],dark:[0x283257,8],thermal:[0xff7e36,5]
}
const incidentTrains=new Set(['convoy','train','riders'])
const incidentBridge=new Set(['hoist','clock','cable','cargo','awning'])
const incidentSetColor={snow:0xf2fbff,ice:0x97edff,tree:0x4ed784,timber:0xea8644,rocks:0xfba545,dust:0xffb665,
 petals:0xffbad8,kites:0xff375c,lanterns:0xff4543,flood:0x48f5fc,surf:0x64edff,steam:0xcdffff,
 storm:0x81cbff,blackout:0xf9064f,embers:0xff560a,sparks:0xffbf41,glass:0xacf6ff,wind:0x52ffbf}
function tourIncidentField(T,material,g,e){
 const m=new TourMesh(g.route,e.middle),coords=[]
 const [base,style]=incidentPaint[e.spec.field]
 const at=m.point.bind(m)
 m.point=(x,y,s)=>{coords.push([x,s]);return at(x,y,s)}
 const a=e.middle-e.radius,b=e.middle+e.radius
 for(let i=-6;i<6;i++){
  const x=i*.52,r=x+.52
  m.ribbon(a,b,.83,s=>[x,.018,s],s=>[r,.018,s],base,style)
 }
 // Edge lamps, direction of the wave, and a distinct takeoff stripe.
 for(const side of [-1,1]){
  m.ribbon(a,b,.86,s=>[side*3.05,.037,s],s=>[side*3.13,.037,s],0x76fff8,4)
  for(let k=-1;k<=1;k++){
   const s=e.middle+k*e.radius*.53
   m.quad([side*1.44,.048,s],[0,.048,s+1],[0,.048,s+1.3],[side*1.44,.048,s+.3],0xb6fff9,14)
  }
 }
 const mesh=m.bake(T,material),position=mesh.geometry.attributes.position
 position.setUsage(T.DynamicDrawUsage)
 mesh.name='事件地表 · '+e.spec.name
 const offset=position.array.slice()
 return {mesh,update(g){
  const v=position.array
  for(let i=0;i<coords.length;i++){
   const j=i*3+1,[x,z]=coords[i]
   v[j]=offset[j]+incidentHeight(e,z,x,g.time)
  }
  position.needsUpdate=true
 }}
}

function tourScaffold(m,e){
 const scene=e.spec.scene,z=e.first+5.6
 const cross=incidentTrains.has(scene),beam=incidentBridge.has(scene)
 for(const r of [-1,1]){
  for(let s=e.start-7;s<e.end;s+=16){
   const x=r*7.33
   m.box(x,.02,s,.16,1.46,.16,0x263350)
   m.box(x,.71,s,.17,.51,.17,0xffbf35,5)
   m.box(x,1.42,s,.2,.24,.19,0xff5c3e,4)
  }
  if(cross||beam){
   m.box(r*8.34,.01,z,.84,10.23,cross?3:.47,beam?0xe68b21:0x66758c,8)
   m.box(r*8.34,.15,z,.88,1.6,cross?3.08:.53,0xffbc30,5)
  }
 }
 if(cross){
  m.box(0,7.73,z,41,.85,3.6,0x434d63,8)
  m.box(0,8.13,z-1.82,42,.14,.09,0xffd068,4)
  for(let i=-14;i<=14;i+=2)m.box(i,8.57,z-1.79,.071,.75,.064,0x747e8e)
  m.box(0,9.31,z-1.79,41,.07,.073,0xc3e4f3)
 }else if(beam){
  m.box(0,10.19,z,19,.54,.62,0xf0b036,5)
  m.box(0,10.92,z,19,.1,.12,0xfc9846)
  for(let j=-9;j<9;j++)m.bar([j,10.69,z],[j+.93,10.92,z],.046,0xfcbb38)
 }else if(scene==='lanterns'||scene==='petals'||scene==='kites'){
  for(let i=0;i<4;i++){
   const s=z-9+i*22
   for(const r of [-1,1]){
    m.box(7.99*r,0,s,.14,9.4,.14,0x693951)
    m.bar([0,8,s],[7.99*r,9.2,s],.038,0x633647)
   }
   for(let j=-5;j<=5;j++){
    const c=incidentSetColor[scene],h=7.28+.173*Math.abs(j)
    m.cone(j*1.2,h,s,.26,.73,.41,j%2?c:0xffbe5c,8,1,4)
    m.box(j*1.2,h-.25,s,.075,.32,.075,c,4)
   }
  }
 }
}

// Rigid moving set pieces. Foreground collision bodies remain independent:
// the roadside machinery acts above or outside the full stunt envelope.
function tourBackdropProp(kind){
 const m=new TourMesh(),c=incidentSetColor[kind]||0xffac38
 if(incidentTrains.has(kind)){
  if(kind==='riders')return tourProp({model:'bike',kind:'side',h:1.8,w:.64,depth:1.04}).body
  return tourProp({model:kind==='train'?'train':'sedan',kind:'deck',h:kind==='train'?2.52:1.38,w:1.19,depth:kind==='train'?4.2:2.2}).body
 }
 if(kind==='snow'||kind==='dust'||kind==='rocks'||kind==='ice'){
  const white=kind==='snow'||kind==='ice'
  m.cone(0,-1.2,0,1.28,1.24,1.96,white?0xaac6dc:0x845447,7,.87)
  m.cone(0,.04,0,1.96,1.42,.88,white?0xe5f5ff:0xdb8052,7,.87)
  if(white)m.cone(0,1.46,0,.89,.32,.46,0xffffff,7)
 }else if(kind==='wind'||kind==='kites'){
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2
   m.bar([0,0,0],[Math.sin(a)*3.3,Math.cos(a)*3.3,0],.23,i%2?c:0xf5eff3,0,5)
  }
  m.cone(0,-.28,0,.51,.63,.23,0xf4c34e,7)
 }else if(kind==='tree'||kind==='timber'){
  m.cone(0,0,0,.4,10,.13,0x88543b,7)
  if(kind==='tree')for(let i=0;i<3;i++)m.cone(0,3+i*2,0,2.1-i*.52,4.32,0,0x227956,7)
 }else if(kind==='clock'){
  m.bar([0,0,0],[0,-2,0],.098,0xcd7b2f)
  m.bar([0,-2,-.34],[0,-2,.34],1.06,0x9b5339,0,16)
  m.bar([0,-2,-.36],[0,-2,-.48],.85,0xffce6b,14,16)
  m.bar([0,-2,-.52],[.35,-1.59,-.52],.057,0x432944)
  m.bar([0,-2,-.52],[-.6,-2,-.52],.043,0x432944)
 }else if(incidentBridge.has(kind)){
  const w=kind==='cable'?1.45:2.27
  m.box(0,-2.36,0,w*2,1.61,1.76,kind==='awning'?0xe14a68:kind==='cargo'?0xce5931:0xf79424,8)
  m.box(0,-2.39,-.02,w*2.03,.19,1.83,0xffcf3e,5)
  if(kind==='cable')m.box(0,-1.96,0,w*2+.038,.93,1.84,0x294568,2)
  for(const r of [-1,1])m.bar([0,0,0],[r*w*.85,-.8,0],.055,0x344660)
 }else if(kind==='storm'||kind==='blackout'){
  for(let j=0;j<5;j++)m.bar([(j%2)*.72,j*2,0],[((j+1)%2)*.72,(j+1)*2,0],.12,c,4)
 }else if(kind==='surf'||kind==='flood'||kind==='steam'||kind==='embers'){
  for(let j=-2;j<=2;j++){
   const s=j*.79
   m.cone(0,-1,s,.79,3+2*Math.cos(j),.34,c,7,1,kind==='embers'?4:3)
   m.cone(.13,2+2*Math.cos(j),s,.44,.75,.17,kind==='embers'?0xffae3a:0xebffff,7,1,4)
  }
 }else if(kind==='glass'||kind==='ramps'){
  m.box(0,0,0,.24,5.75,1.9,kind==='glass'?0x47bed8:0x615a8c,kind==='glass'?18:8)
  m.box(0,0,-.96,.28,5.78,.085,0x73ffed,4)
 }else{
  // A burst of warm sparks or festival streamers.
  for(let j=0;j<16;j++){
   const angle=j*Math.PI/8
   const p=r=>[Math.sin(angle)*r,Math.cos(angle)*r,j%3*.15]
   m.bar(p(1.42),p(2.43),.06,j%2?c:0xffd782,4,4)
  }
 }
 return m
}


export function tourIncidentRenderer(T,root,material){
 const models=new Map(),nodes=[]
 const group=new T.Group()
 group.name='沿途事件';root.add(group)
 let active=null,field=null,lights=null
 function reset(){
  for(const node of nodes)node.visible=false
  for(const m of [field?.mesh,lights])if(m){group.remove(m);m.geometry.dispose()}
  active=field=lights=null
  group.visible=false
 }
 function activate(g,e){
  reset()
  group.visible=true
  const scene=e.spec.scene
  field=tourIncidentField(T,material,g,e)
  const scaffold=new TourMesh(g.route,e.first)
  tourScaffold(scaffold,e)
  lights=scaffold.bake(T,material)
  group.add(lights,field.mesh)
  if(!models.has(scene))models.set(scene,tourBackdropProp(scene).geometry(T))
  active=e
 }
 function update(g){
  const stage=g.tour.stage,e=stage.active
  if(!e){if(active)reset();return}
  if(active!==e)activate(g,e)
  const s=e.first+5.6,kind=e.spec.scene,t=e.timer,k=stage.intensity,route=g.route
  field.mesh.visible=g.z<e.middle+e.radius+14
  if(field.mesh.visible)field.update(g)
  let count=0
  function place(z,x,y,rz=0,ry=0,scale=1){
   if(g.z-z>14||scale<.03)return
   const pose=route.map(z,x),geo=models.get(kind)
   if(!nodes[count]){
    const mesh=new T.Mesh(geo,material)
    nodes.push(mesh);group.add(mesh)
   }
   const mesh=nodes[count++]
   mesh.visible=true;mesh.geometry=geo
   mesh.position.set(pose.x,route.road(z)+y,pose.z)
   mesh.rotation.set(0,-pose.angle+ry,rz,'YXZ')
   mesh.scale.setScalar(scale)
  }
  if(incidentTrains.has(kind)){
   const train=kind==='train',bike=kind==='riders'
   const len=train?8.63:bike?3.64:6.95
   for(let i=-3;i<=3;i++){
    const x=len*(i+(t*(bike?1:1.75))%1)
    if(Math.abs(x)<18)place(s,x*e.side,8.59,0,-e.side*Math.PI/2)
   }
  }else if(incidentBridge.has(kind)){
   place(s,kind==='clock'?0:4*Math.sin(t*1.52),10.8,Math.sin(t*2.62)*(kind==='clock'?.82:.18))
  }else{
   for(let i=0;i<10;i++){
    const dir=i%2?e.side:-e.side
    const z=s+i*9.78-6
    const approach=smoothTour((g.z-z+84)/65)
    if(kind==='snow'||kind==='rocks'||kind==='ice'||kind==='dust'){
     const v=(t*.45+i*.073)%1
     place(z,dir*(12.6-2.91*approach),1.57+12*(1-v)**2,v*4.8,i,Math.min(1,k*2)*(.72+i%3*.37))
    }else if(kind==='tree'||kind==='timber'){
     const rot=dir*(.07+.59*approach)
     place(z,dir*10,kind==='tree'?0:2,rot,.08*dir,kind==='tree'?1:.76)
    }else if(kind==='wind'||kind==='kites')place(z,dir*11,6+Math.sin(t+i),t*4+i,.33*dir)
    else if(kind==='storm'||kind==='blackout'){
     if((i*.13+t*1.09)%1<.14)place(z,dir*8.33,.14,.26*dir,0,1.64)
    }else if(kind==='surf'||kind==='flood'||kind==='steam'||kind==='embers'){
     place(z,dir*8.47,.12,dir*.073,0,(.44+Math.sin(t*3.2+i)*.36+approach*.38)*k)
    }else if(kind==='glass'||kind==='ramps'){
     place(z,dir*8.64,0,dir*(.095+.23*approach),.15*Math.sin(t),1)
    }else{
     const alpha=(t*.72+i*.193)%1
     place(z,dir*(3.46+Math.sin(i*2)),9.4+alpha*4,t+i,0,Math.sin(alpha*Math.PI))
    }
   }
  }
  for(let i=count;i<nodes.length;i++)nodes[i].visible=false
 }
 return {update,reset}
}
