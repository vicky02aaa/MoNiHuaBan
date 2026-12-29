import {riderDetail,makeSpeedBlur} from './display.js'
import {tourCameraPose} from './tour/camera.js'
import {buildTourWorld} from './tour/world.js'
import {readActor} from './glb.js'
import {buildWorld} from './world.js'
import {clamp,absorb,flipProgress,obstacleParts,pickupSpecs,metro,metroRoof,expansionSpecs,visualWeather,cameraCorridor} from './ride.js'
export function view(T,canvas,actorData=globalThis.soraGLB){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.04,1300)
 const {sightline,lighting,skyMap,update,animateCity,cameraSigns,setClassic}=buildWorld(T,scene)
 let travel
 const ambient=new T.HemisphereLight(0xfffaf1,0x98afff,1.84);scene.add(ambient)
 const sunlight=new T.DirectionalLight(0xffdfbb,2.14);sunlight.position.set(5,7,3);scene.add(sunlight)
 const group=parent=>{const g=new T.Group();parent.add(g);return g}
 const {rider,body,head,deck,spine,skirt,wheels,bob,bow,sides,materials:mats}=readActor(T,actorData)
 scene.add(rider)
 // Original fictional patrol rider, sharing the same road projection as the player.
 const patrol=new T.Group();scene.add(patrol);patrol.visible=false;patrol.scale.setScalar(.89)
 const navy=new T.MeshStandardMaterial({color:0x253d58,roughness:.6}),silver=new T.MeshStandardMaterial({color:0xdce8eb,metalness:.4,roughness:.36}),rubber=new T.MeshStandardMaterial({color:0x232631,roughness:.9}),visor=new T.MeshStandardMaterial({color:0x183b52,roughness:.22}),signal=new T.MeshStandardMaterial({color:0xff714a,emissive:0xff4820,emissiveIntensity:1.6})
 const piece=(geo,mat,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);patrol.add(m);m.castShadow=true;return m}
 const ball=new T.SphereGeometry(1,20,12),patrolBox=new T.BoxGeometry(1,1,1),tire=new T.CylinderGeometry(.29,.29,.13,24),rim=new T.CylinderGeometry(.16,.16,.145,20)
 for(const z of [-.72,.72]){piece(tire,rubber,0,.29,z).rotation.z=Math.PI/2;piece(rim,silver,0,.29,z).rotation.z=Math.PI/2}
 piece(ball,navy,0,.58,0,.30,.33,.81);piece(ball,silver,0,.79,-.39,.30,.36,.49);piece(patrolBox,navy,0,.91,.29,.38,.12,.52)
 piece(ball,navy,0,1.24,.22,.28,.46,.19).rotation.x=.28
 piece(ball,silver,0,1.39,.32,.255,.115,.13).rotation.x=.28
 piece(patrolBox,silver,0,1.23,.402,.34,.09,.025).rotation.x=.28
 piece(ball,silver,0,.81,.67,.26,.19,.34)
 piece(patrolBox,signal,0,.84,1.0,.29,.09,.06)
 piece(patrolBox,navy,0,.63,.95,.23,.15,.035)
 piece(patrolBox,silver,0,.63,.98,.19,.09,.025)
 for(const sign of [-1,1]){piece(ball,silver,sign*.16,.42,.50,.06,.065,.45);piece(ball,signal,sign*.22,.76,.91,.075,.055,.065);piece(ball,silver,sign*.27,1.4,.12,.10,.13,.12)}
 piece(ball,silver,0,1.79,-.03,.205,.24,.22);piece(ball,navy,0,1.805,.154,.165,.075,.045);piece(ball,visor,0,1.79,-.17,.185,.125,.10)
 for(const sign of [-1,1]){piece(ball,navy,sign*.26,1.16,-.2,.10,.29,.10).rotation.x=.91;piece(ball,navy,sign*.29,.78,.16,.11,.39,.12).rotation.x=-.55;piece(ball,rubber,sign*.28,.50,.20,.12,.09,.22);piece(patrolBox,signal,sign*.19,.94,-.68,.12,.075,.08)}
 // Additional patrols use the same original model, with individual signal colours.
 patrol.name='Patrol:0'
 const patrols=[patrol]
 for(let i=1;i<=3;i++){
  const unit=patrol.clone(true),lamp=signal.clone();lamp.color.set(i===2?0x69d9ff:0xffb35e);lamp.emissive.copy(lamp.color)
  unit.name='Patrol:'+i;unit.traverse(o=>{if(o.isMesh&&o.material===signal)o.material=lamp})
  unit.visible=false;scene.add(unit);patrols.push(unit)
 }
 // Reusable lightweight obstacle objects. Each part matches the simulation box.
 let challengeRoute;const challengeNodes=new Map(),challengeRoot=new T.Group();scene.add(challengeRoot)
 const warningMat=new T.MeshStandardMaterial({color:0xeba635,roughness:.51,metalness:.16}),darkGate=new T.MeshStandardMaterial({color:0x263449,roughness:.66}),brightGate=new T.MeshStandardMaterial({color:0xffe8c0,roughness:.67}),cyanGate=new T.MeshStandardMaterial({color:0x32c8cb,emissive:0x12676c,emissiveIntensity:.45}),redGate=new T.MeshStandardMaterial({color:0xef5a3c,roughness:.58}),gateGeo=new T.BoxGeometry(1,1,1)
 function gateMesh(parent,mat,x,y,z,w,h,d){
  const mesh=new T.Mesh(gateGeo,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh
 }
 const pressureGate=new T.MeshStandardMaterial({color:0x355e79,metalness:.62,roughness:.38}),pressureLamp=new T.MeshStandardMaterial({color:0xfcb969,emissive:0xc64f10,emissiveIntensity:1.2,roughness:.4});
 const gateGlass=new T.MeshStandardMaterial({color:0x33536d,roughness:.19,metalness:.27}),gateTrim=new T.MeshStandardMaterial({color:0xbeced6,metalness:.55,roughness:.34})
 const shellShape=new T.Shape()
 shellShape.moveTo(-.42,-.46);shellShape.lineTo(.42,-.46);shellShape.quadraticCurveTo(.46,-.46,.46,-.42);shellShape.lineTo(.46,.38);shellShape.quadraticCurveTo(.46,.46,.36,.46);shellShape.lineTo(-.36,.46);shellShape.quadraticCurveTo(-.46,.46,-.46,.38);shellShape.lineTo(-.46,-.42);shellShape.quadraticCurveTo(-.46,-.46,-.42,-.46)
 const shellGeo=new T.ExtrudeGeometry(shellShape,{depth:.9,bevelEnabled:true,bevelSize:.035,bevelThickness:.045,bevelSegments:2,curveSegments:5});shellGeo.translate(0,0,-.45)
 const vehicleShell=(parent,mat,x,y,z,w,h,d)=>{const m=new T.Mesh(shellGeo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;parent.add(m);return m}
 function buildGate(o,route){
  const root=new T.Group();root.name='Obstacle:'+o.id;challengeRoot.add(root)
  const solid=new T.Group();root.add(solid)
  const movingHead=o.lift?new T.Group():null,headBottom=o.bottom
  if(movingHead)solid.add(movingHead)
  if(o.variant){
   const w=o.w*2,d=o.depth*2,h=o.h,tram=o.variant==='tram',paint=tram?cyanGate:warningMat
   // A compact fictional crossing shuttle / service van, not a solid full-road wall.
   gateMesh(solid,darkGate,0,.28,0,w*.95,.32,d*.84)
   vehicleShell(solid,paint,0,h*.52,0,w*.96,h*.72,d*.92)
   vehicleShell(solid,tram?brightGate:paint,0,h*.90,0,w*.88,h*.17,d*.85)
   const glass=gateGlass
   for(const side of [-1,1]){
    for(let i=0;i<(tram?3:2);i++){
     const x=(i-((tram?3:2)-1)*.5)*w/(tram?3.15:2.4)
     gateMesh(solid,gateTrim,x,h*.68,side*d*.462,w/(tram?3.35:2.8),h*.30,.028)
     gateMesh(solid,glass,x,h*.68,side*d*.479,w/(tram?3.5:2.9),h*.27,.026)
    }
    gateMesh(solid,glass,side*w*.467,h*.65,0,.026,h*.29,d*.68)
    gateMesh(solid,gateTrim,0,h*.38,side*d*.479,w*.83,.055,.027)
    gateMesh(solid,darkGate,0,h*.44,side*d*.481,.035,h*.31,.028)
    gateMesh(solid,gateTrim,side*w*.468,h*.25,0,.028,.10,d*.75)
    for(const z of [-d*.30,d*.30])gateMesh(solid,side===-Math.sign(o.baseX)?brightGate:redGate,side*w*.486,h*.36,z,.025,.14,.23)
    for(const x of [-w*.31,w*.31]){
     const wheel=new T.Mesh(tire,rubber);wheel.scale.setScalar(.78);wheel.rotation.x=Math.PI/2;wheel.position.set(x,.235,side*d*.39);solid.add(wheel);const hub=new T.Mesh(rim,gateTrim);hub.scale.setScalar(.78);hub.rotation.x=Math.PI/2;hub.position.set(x,.235,side*d*.448);solid.add(hub)
    }
   }
   gateMesh(solid,cyanGate,0,h*.97,0,.36,.075,.29)
  }else if(o.form==='container'){
   const w=o.w*2,d=o.depth*2,h=o.h
   gateMesh(solid,pressureGate,0,h*.5,0,w,h,d)
   for(let i=0;i<7;i++)for(const side of [-1,1])gateMesh(solid,gateTrim,(i-3)*w/7,h*.5,side*(d*.5-.015),.043,h*.85,.036)
   for(const side of [-1,1])gateMesh(solid,warningMat,0,h*.16,side*(d*.5-.01),w*.94,.14,.024)
   for(const x of [-w*.35,w*.35])gateMesh(solid,pressureLamp,x,h-.08,0,.18,.12,.20)
  }else if(o.kind==='side'&&o.event){
   const w=o.w*2,d=o.depth*2,h=o.h
   // Low autonomous maintenance trolley. Entire silhouette remains inside the swept box.
   gateMesh(solid,darkGate,0,.23,0,w*.9,.19,d*.9)
   vehicleShell(solid,o.event==='pressure'?pressureGate:warningMat,0,.53,0,w*.94,.46,d*.88)
   gateMesh(solid,gateTrim,0,.74,0,w*.88,.06,d*.82)
   gateMesh(solid,pressureLamp,0,h-.13,0,.31,.19,.28)
   for(const side of [-1,1]){
    gateMesh(solid,brightGate,0,.54,side*d*.455,w*.67,.13,.025)
    for(const x of [-w*.31,w*.31]){
     const wheel=new T.Mesh(tire,rubber);wheel.scale.setScalar(.50);wheel.rotation.x=Math.PI/2;wheel.position.set(x,.15,side*d*.37);solid.add(wheel)
     const hub=new T.Mesh(rim,gateTrim);hub.scale.setScalar(.50);hub.rotation.x=Math.PI/2;hub.position.set(x,.15,side*d*.445);solid.add(hub)
    }
   }
  }else for(const [partIndex,part] of obstacleParts({...o,x:0}).entries()){
   const layer=movingHead&&partIndex===0?movingHead:solid
   const form=o.form,paint=form==='pipe'||form==='lift'?gateTrim:form==='sign'||form==='canopy'?cyanGate:form==='crate'||form==='curb'?pressureGate:o.event==='pressure'?pressureGate:o.kind==='side'?redGate:warningMat
   const bottom=o.floor&&part.w<.2?Math.min(part.bottom,route.park(o.z,o.x+part.x)-route.park(o.z,o.x)):part.bottom
   const h=part.h-bottom,wide=part.w*2
   gateMesh(layer,paint,part.x,(part.h+bottom)/2,0,wide,h,o.depth*2)
   if(part.w>.2){
    const stripes=form==='pipe'?6:form==='crate'?4:form==='canopy'||form==='sign'?3:Math.max(3,Math.floor(wide/.42))
    for(let i=0;i<stripes;i++){
     const x=part.x-wide/2+(i+.5)*wide/stripes
     for(const side of [-1,1])gateMesh(layer,i%2?darkGate:o.event==='pressure'?pressureLamp:brightGate,x,(part.h+part.bottom)/2,side*(o.depth+.009),wide/stripes*.88,h*.60,.015)
    }
   }
  }
  if(o.event&&o.kind!=='side'){
   for(const x of [-o.w*.8,o.w*.8])gateMesh(movingHead??solid,pressureLamp,x,o.h-.035,0,.14,.07,.16)
   if(o.kind==='jump')for(const x of [-o.w*.72,o.w*.72])gateMesh(solid,darkGate,x,.055,0,.32,.11,o.depth*2+.06)
  }
  if(o.kind==='side'&&!o.variant&&!o.event){
   for(const x of [-o.w*.7,o.w*.7])for(const z of [-o.depth*.62,o.depth*.62])gateMesh(solid,darkGate,x,.09,z,.28,.18,.27)
   for(const x of [-o.w*.7,o.w*.7])gateMesh(solid,cyanGate,x,o.h-.08,o.depth+.015,.22,.11,.025)
  }
  // Physical marker posts remain inside the existing obstacle silhouette; pulse is visual only.
  const beacons=[]
  if(o.crisis!=null)for(const x of [-o.w*.6,o.w*.6]){
   const lamp=new T.Mesh(new T.SphereGeometry(.07,8,6),new T.MeshBasicMaterial({color:0xffbc55,transparent:true,opacity:.9}))
   lamp.position.set(x,o.h-.08,o.depth+.018);solid.add(lamp);beacons.push(lamp)
  }
  const collapsed=gateMesh(root,darkGate,0,.04,0,o.w*2,.08,o.depth*2)
  collapsed.visible=false
  return {root,solid,collapsed,movingHead,headBottom,beacons}
 }
 function drawGates(g){
  if(challengeRoute!==g.route){challengeRoot.clear();challengeNodes.clear();challengeRoute=g.route}
  const visible=new Set()
  for(const o of g.tour?[]:g.obstacles||[]){
   if(o.z<g.z-13||o.z>g.z+88)continue
   visible.add(o.id)
   let entry=challengeNodes.get(o.id)
   if(!entry){entry=buildGate(o,g.route);challengeNodes.set(o.id,entry)}
   const {root,solid,collapsed,movingHead,headBottom}=entry,pt=g.route.map(o.z,g.route.center(o.z)+(o.coast?g.route.fork(o.z):0)+o.x)
   root.position.set(pt.x,g.route.height(o.z,!!o.coast)+(o.floor?g.route.park(o.z,o.x):0),pt.z)
   const slope=Math.atan2(g.route.height(o.z-1,!!o.coast)-g.route.height(o.z+1,!!o.coast),2)
   root.rotation.set(-slope,-pt.angle,0,'YXZ')
   if(movingHead)movingHead.position.y=o.bottom-headBottom
   root.userData.bounds={depth:o.depth,w:o.w,h:o.postTop??o.h,z:o.z}
   solid.visible=!o.hit;collapsed.visible=o.hit
   for(const lamp of entry.beacons)lamp.material.opacity=.35+.65*(.5+.5*Math.sin(g.time*9))
  }
  for(const [id,entry] of challengeNodes)if(!visible.has(id)){challengeRoot.remove(entry.root);challengeNodes.delete(id)}
 }
 // Shared meshes for readable, colour-and-silhouette-coded collectibles.
 const itemRoot=new T.Group();itemRoot.name='随机道具';scene.add(itemRoot)
 const itemNodes=new Map(),itemGeo={diamond:new T.OctahedronGeometry(.34,0),ring:new T.TorusGeometry(.43,.027,8,32),core:new T.IcosahedronGeometry(.28,1),bar:new T.BoxGeometry(.32,.075,.08),hour:new T.ConeGeometry(.21,.34,16),magnet:new T.TorusGeometry(.25,.085,12,24,Math.PI*1.4),arrow:new T.ConeGeometry(.19,.38,3),shard:new T.OctahedronGeometry(.07),floor:new T.TorusGeometry(.49,.026,8,32)}
 const itemMats=Object.fromEntries(Object.entries(pickupSpecs).map(([k,v])=>[k,new T.MeshStandardMaterial({color:v.color,emissive:v.color,emissiveIntensity:.7,roughness:.24,metalness:.28})]))
 const itemGlow=Object.fromEntries(Object.entries(pickupSpecs).map(([k,v])=>[k,new T.MeshBasicMaterial({color:v.color,transparent:true,opacity:.78,depthWrite:false,blending:T.AdditiveBlending})]))
 const paleItem=new T.MeshBasicMaterial({color:0xfff7e8})
 function itemMesh(parent,geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m}
 let pickupRoute
 function createItem(p){
  const root=new T.Group();root.name='Pickup:'+p.kind+':'+p.id;itemRoot.add(root)
  const shape=new T.Group();root.add(shape);const jewel=new T.Group();shape.add(jewel)
  const mat=itemMats[p.kind],glow=itemGlow[p.kind]
  if(p.kind==='energy'){
   itemMesh(jewel,itemGeo.diamond,mat).scale.set(.7,1.32,.7)
   itemMesh(jewel,itemGeo.diamond,paleItem,0,.05,.025).scale.set(.24,.56,.24)
  }else if(p.kind==='cooldown'){
   itemMesh(jewel,itemGeo.hour,mat,0,.17).rotation.z=Math.PI
   itemMesh(jewel,itemGeo.hour,mat,0,-.17)
   for(const y of [-.36,.36])itemMesh(jewel,itemGeo.bar,paleItem,0,y).scale.set(1.4,1,2)
  }else if(p.kind==='magnet'){
   itemMesh(jewel,itemGeo.magnet,mat).rotation.z=-Math.PI*.2
   for(const x of [-.24,.24])itemMesh(jewel,itemGeo.bar,paleItem,x,.15).scale.set(.45,1.6,1.8)
  }else if(p.kind==='wind'){
   for(const x of [-.15,.15])itemMesh(jewel,itemGeo.arrow,mat,x,0).rotation.z=-Math.PI/2
  }else if(p.kind==='spring'||p.kind==='duck'){
   for(const x of [-.14,.14])itemMesh(jewel,itemGeo.arrow,mat,x,0).rotation.z=p.kind==='duck'?Math.PI:0
   itemMesh(jewel,itemGeo.bar,paleItem,0,p.kind==='duck'?.25:-.25).scale.set(1.6,1,1)
  }else if(p.kind==='guard'){
   itemMesh(jewel,itemGeo.core,mat).scale.set(.95,1.25,.62)
   itemMesh(jewel,itemGeo.bar,paleItem,0,0,.2);itemMesh(jewel,itemGeo.bar,paleItem,0,0,.205).rotation.z=Math.PI/2
  }else if(p.kind==='score'){
   for(let i=0;i<5;i++){const a=i*Math.PI*2/5;itemMesh(jewel,itemGeo.shard,mat,.22*Math.sin(a),.22*Math.cos(a)).rotation.z=-a}
   itemMesh(jewel,itemGeo.core,mat).scale.setScalar(.78)
  }else{
   itemMesh(jewel,itemGeo.diamond,mat).scale.set(1.25,1.35,1.25)
   const inner=itemMesh(jewel,itemGeo.core,paleItem);inner.scale.setScalar(.65)
   const outer=itemMesh(shape,itemGeo.ring,glow);outer.rotation.set(.6,0,Math.PI/2)
  }
  const orbit=itemMesh(shape,itemGeo.ring,glow);orbit.rotation.x=Math.PI*.42
  const ground=itemMesh(root,itemGeo.floor,glow);ground.rotation.x=-Math.PI/2
  const sparks=Array.from({length:4},(_,i)=>itemMesh(shape,itemGeo.shard,glow))
  return {root,shape,jewel,orbit,ground,sparks}
 }
 function drawItems(g){
  if(pickupRoute!==g.route){itemRoot.clear();itemNodes.clear();pickupRoute=g.route}
  const visible=new Set()
  for(const p of g.pickups){
   if(p.collected||p.z<g.z-8||p.z>g.z+95||g.pickupOccluded(p))continue
   visible.add(p.id)
   let e=itemNodes.get(p.id);if(!e){e=createItem(p);itemNodes.set(p.id,e)}
   const pt=g.route.map(p.z,g.route.center(p.z)+(p.coast?g.route.fork(p.z):0)+p.x),floor=g.route.height(p.z,p.coast)
   e.root.visible=true;e.root.position.set(pt.x,floor,pt.z)
   e.root.rotation.y=-pt.angle
   const t=g.time*2.35+p.id*.43
   e.shape.position.y=p.y+.07*Math.sin(t)
   e.jewel.rotation.y=t*.75;e.orbit.rotation.y=t*.64
   const slope=Math.atan2(g.route.height(p.z-1,p.coast)-g.route.height(p.z+1,p.coast),2)
   e.ground.position.y=.075;e.ground.rotation.set(-Math.PI/2-slope,0,0);e.ground.scale.setScalar(p.risk?1.25:.86)
   e.sparks.forEach((m,i)=>{const a=t+i*Math.PI/2;m.position.set(.46*Math.cos(a),.08*Math.sin(a*2),.46*Math.sin(a));m.rotation.set(a,t,0)})
  }
  for(const [id,e] of itemNodes)if(!visible.has(id)){itemRoot.remove(e.root);itemNodes.delete(id)}
 }
 // Flat, route-conforming boost lanes: no raised collider or billboard.
 const boostRoot=new T.Group();boostRoot.name='RoadBoostPads';scene.add(boostRoot)
 const boostNodes=new Map();let boostRoute
 const padBase=new T.MeshBasicMaterial({color:0x17465e,side:T.DoubleSide})
 const padEdge=new T.MeshBasicMaterial({color:0x7bfff0,side:T.DoubleSide})
 const padArrow=new T.MeshBasicMaterial({color:0xe8ffff,side:T.DoubleSide})
 const padUsed=new T.MeshBasicMaterial({color:0x466978,side:T.DoubleSide}),padHit=new T.MeshBasicMaterial({color:0xffe2a2,side:T.DoubleSide})
 function boostMesh(p,route){
  const root=new T.Group();root.name='BoostPad:'+p.id;boostRoot.add(root)
  const floor=(s,x,h)=>{const a=route.map(s,route.center(s)+(p.coast?route.fork(s):0)+p.x+x);return [a.x,route.height(s,!!p.coast)+(p.coast?route.park(s,p.x+x):0)+h,a.z]}
  const create=(polygons,mat,h)=>{
   const pos=[]
   for(const poly of polygons)for(let i=1;i<poly.length-1;i++){
    const a=poly[0],b=poly[i],c=poly[i+1]
    // The marine banking profile is nonlinear across the lane. A single
    // full-width triangle creates a floating chord and masks the skateboard.
    const n=p.coast?Math.max(1,Math.ceil(Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(b[0]-c[0],b[1]-c[1]),Math.hypot(c[0]-a[0],c[1]-a[1]))/.14)):1
    const v=(u,w)=>{const s=a[0]+(b[0]-a[0])*u/n+(c[0]-a[0])*w/n,x=a[1]+(b[1]-a[1])*u/n+(c[1]-a[1])*w/n;return floor(p.z+s,x,h)}
    for(let u=0;u<n;u++)for(let w=0;w<n-u;w++){
     pos.push(...v(u,w),...v(u+1,w),...v(u,w+1))
     if(u+w<n-1)pos.push(...v(u+1,w),...v(u+1,w+1),...v(u,w+1))
    }
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals()
   const m=new T.Mesh(geo,mat);root.add(m);return m
  }
  const rect=(a,b,l,r)=>[[a,l],[a,r],[b,r],[b,l]]
  const road=[],edges=[],arrows=[]
  for(let d=0;d<p.len;d+=.4){
   const end=Math.min(d+.4,p.len);road.push(rect(d,end,-p.w,p.w))
   edges.push(rect(d,end,-p.w,-p.w+.11),rect(d,end,p.w-.11,p.w))
  }
  for(let d=.35;d<p.len-1.0;d+=1.24){
   // Two chevron wings, broad at the rear and pointed downhill.
   arrows.push([[d,-.76],[d+.31,-.76],[d+1.08,0],[d+.70,0]],[[d,.76],[d+.70,0],[d+1.08,0],[d+.31,.76]])
  }
  const plate=create(road,padBase,.045),edge=create(edges,padEdge,.067),arrow=create(arrows,padArrow,.079)
  return {root,plate,edge,arrow}
 }
 function drawBoostPads(g){
  if(boostRoute!==g.route){for(const e of boostNodes.values()){e.root.traverse(o=>o.geometry?.dispose());boostRoot.remove(e.root)}boostNodes.clear();boostRoute=g.route}
  const live=new Set()
  for(const p of g.boostPads){
   if(p.z+p.len<g.z-12||p.z>g.z+100)continue
   live.add(p.id);let e=boostNodes.get(p.id);if(!e){e=boostMesh(p,g.route);boostNodes.set(p.id,e)}
   const justHit=p.used&&g.z<p.z+p.len+7&&g.roadBoost.fx>0
   e.edge.material=justHit?padHit:p.used?padUsed:padEdge;e.arrow.material=justHit?padHit:p.used?padUsed:padArrow
  }
  for(const [id,e] of boostNodes)if(!live.has(id)){e.root.traverse(o=>o.geometry?.dispose());boostRoot.remove(e.root);boostNodes.delete(id)}
 }
 const lootFX=new T.Group();lootFX.name='拾取光粒';scene.add(lootFX);lootFX.visible=false
 const lootMat=new T.MeshBasicMaterial({color:0x51f5d6,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending})
 const lootRing=itemMesh(lootFX,itemGeo.ring,lootMat);lootRing.rotation.x=Math.PI/2
 const lootShards=Array.from({length:12},()=>itemMesh(lootFX,itemGeo.shard,lootMat))
 // Original joint covers duplicate the shaped skin at the elbows and knees.
 for(const mesh of rider.children)if(mesh.isSkinnedMesh&&mesh.name.endsWith('.Flex'))mesh.visible=false
 if(renderer.shadowMap){
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  sunlight.castShadow=true;scene.add(sunlight.target)
  Object.assign(sunlight.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.5,far:75})
  sunlight.shadow.camera.updateProjectionMatrix()
  sunlight.shadow.mapSize.set(1024,1024);sunlight.shadow.bias=-.00045
  rider.traverse(o=>o.castShadow=true)
 }
 // Draw rigid trim in one vertex-coloured mesh per moving parent.
 // Five-petal enamel clips on the bob and collar move with their parent bones.
 const jewel=new T.SphereGeometry(1,18,12)
 function flower(parent,x,y,z,size,turn){
  const pin=group(parent);pin.position.set(x,y,z);pin.rotation.y=turn
  for(let i=0;i<6;i++){
   const a=i*Math.PI*.4,r=i===5?0:size*.58
   const bead=new T.Mesh(jewel,new T.MeshLambertMaterial({color:i===5?0xffb837:i%2?0xffc8c3:0xffe3cf}))
   bead.position.set(r*Math.cos(a),r*Math.sin(a),i===5?.009:0)
   bead.rotation.z=a;bead.scale.set(i===5?size*.31:size*.59,size*.33,.005)
   pin.add(bead)
  }
 }
 // Shoulder webbing follows the spine.
 const sling=group(spine);sling.name='Sling'
 const stitch=(parent,c,r,points)=>{
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const m=new T.Mesh(new T.TubeGeometry(curve,16,r,6,false),new T.MeshLambertMaterial({color:c}))
  parent.add(m)
 }
 function detail(parent,c,x,y,z,w,h,d){
  const m=new T.Mesh(jewel,new T.MeshLambertMaterial({color:c}))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
 }
 // Re-loft the jacket around the original hip/spine bind pose.
 const jacket=rider.getObjectByName('SailorBlouse')
 const panel=spine.children[0]
 for(const mesh of [...panel.children])if(mesh.isMesh&&(/^Sora_21[2-7]$/.test(mesh.name)||mesh.name==='Sora_209'||mesh.name==='Sailor seam'))panel.remove(mesh)
 const pattern=new T.CatmullRomCurve3([[-.032,.185,.146],[.018,.225,.182],[.052,.232,.187],[.084,.222,.179],[.12,.224,.18],[.244,.197,.155],[.37,.225,.155],[.427,.246,.155],[.471,.21,.133],[.505,.127,.095],[.513,.083,.076]].map(p=>new T.Vector3(...p)))
 const verts=[],bones=[],weights=[],faces=[]
 for(let i=0;i<=40;i++){
  const {x:y,y:rx,z:rz}=pattern.getPoint(i/40),w=clamp((y-.06)/.33,0,1)
  for(let j=0;j<64;j++){
   const a=j*Math.PI/32,k=i*64+j,l=i*64+(j+1)%64
   const fold=(.004*Math.cos(a*9+4*y)+.003*Math.sin(14*a-y*7))*(1-w*w)
   verts.push((rx+fold)*Math.sin(a),y,(rz+fold)*Math.cos(a))
   bones.push(0,1,0,0);weights.push(1-w,w,0,0)
   if(i)faces.push(k-64,l-64,k,l-64,l,k)
  }
 }
 const cloth=new T.BufferGeometry()
 cloth.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 cloth.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4))
 cloth.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 cloth.setIndex(faces);cloth.computeVertexNormals()
 jacket.geometry=cloth
 // Curved sailor yoke with inset piping and a wind-blown, split scarf.
 const yoke=(u,v)=>[.211*u*(1-.11*v),.266-.293*v+.052*u*u-.04*u*u*(1-v),.158+.047*v-.068*u*u]
 surface(spine,0x192658,18,36,(u,v)=>yoke(2*u-1,v))
 for(const h of [.84,.92])stitch(spine,0xfff2d7,.005,Array.from({length:17},(_,i)=>{const [x,y,z]=yoke(i/8-1,h);return [x,y,z+.003]}))
 for(const r of [-1,1]){
  stitch(sling,0x132349,.013,[[.19*r,.194,-.112],[.159*r,.271,.045],[.169*r,.19,.13],[.169*r,.061,.163]])
  stitch(sling,0xf8cb73,.004,[[.17*r,.19,.14],[.172*r,.111,.151],[.169*r,.061,.176]])
 }
 // Stitched yoke and gold press studs.
 for(const side of [-1,1]){
  for(const offset of [.78,.87])stitch(spine,0xffebc5,.003,Array.from({length:9},(_,i)=>{
   const [x,y,z]=yoke(side*offset,.08+.094*i)
   return [x,y,z+.005]
  }))
  detail(spine,0xffb647,side*.144,.093,.175,.009,.009,.005)
 }
 const scarf=group(spine);scarf.name='SeaBreeze';scarf.position.set(0,.148,.19)
 for(const r of [-1,1]){
  const ribbon=(t,v)=>[r*(.016+.124*t+.052*Math.sin(t*4))+.039*v*(1+.3*t),-.317*t+.038*v*t*r+.03*Math.sin(t*6),.03+.117*t+.024*Math.sin(t*8+r)+.009*v*v]
  surface(scarf,r>0?0xf5443c:0xd9253e,28,8,(t,v)=>ribbon(t,v*2-1))
  for(const v of [-.89,.89])stitch(scarf,0xffb258,.0025,Array.from({length:13},(_,i)=>ribbon(i/12,v)))
 }
 detail(scarf,0xf94b3c,0,0,.028,.061,.037,.028)
 flower(scarf,0,0,.056,.027,0)
 for(const side of sides){
  // Local Y runs shoulder to elbow. Keep the original bone pivots and wrist guards.
  const {upper,arm,elbow}=side
  upper.clear();arm.clear()
  function tailor(parent,color,profile){
   const geo=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),24)
   const part=new T.Mesh(geo,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
   part.castShadow=true;parent.add(part)
  }
  // The sleeve ends above the elbow. Use one material across the joint.
  const skin=0xffcdb5
  tailor(upper,skin,[[-.32,.071],[-.12,.075],[.17,.068],[.4,.062],[.53,.061]])
  tailor(upper,0xfffbf3,[[-.62,.032],[-.59,.069],[-.53,.09],[-.44,.108],[-.33,.114],[-.225,.113],[-.14,.116],[-.09,.112],[-.088,.069]])
  tailor(upper,0x192e53,[[-.208,.115],[-.136,.118],[-.09,.116],[-.088,.106]])
  tailor(upper,0x52dcd4,[[-.188,.117],[-.158,.119]])
  tailor(upper,0xfff2ce,[[-.128,.12],[-.112,.12]])
  elbow.scale.set(.106,.109,.106)
  elbow.material=new T.MeshLambertMaterial({color:skin})
  tailor(arm,skin,[[-.52,.059],[-.39,.067],[-.23,.069],[-.06,.064],[.12,.056],[.4,.044],[.51,.043]])
  tailor(arm,0x142043,[[.18,.054],[.21,.06],[.38,.056]])
  tailor(arm,0x46cfc4,[[.22,.061],[.25,.06]])
  detail(arm,0xffc85a,0,.31,.054,.018,.043,.005)
  // Tailor each pleated panel around its own thigh. There is no rigid
  // cross-leg hem to cut through raised knees during a grab.
  side.thigh.clear()
  const shorts=group(side.thigh)
  shorts.name=side.r>0?'R_Skort':'L_Skort'
  tailor(shorts,0x152044,[[-.63,.06],[-.48,.119],[-.23,.122],[.09,.106],[.25,.096],[.26,.078]])
  tailor(shorts,0x31466b,[[.193,.104],[.234,.101]])
  const fold=(t,v,layer)=>{
   const a=v*2*Math.PI,pleat=Math.cos(10*a-.68*t)
   const radius=.127+.026*t+.007*t*pleat+layer
   return [radius*Math.sin(a),-.49+t*(.634+.014*pleat),radius*Math.cos(a)]
  }
  for(const [lo,hi,c] of [[0,1,0x202e58],[.825,.852,0x5bd6d0],[.90,.954,0xfff4d6]])
   surface(shorts,c,hi===1?10:2,80,(t,v)=>fold(lo+(hi-lo)*t,v,hi===1?0:.0016))
  tailor(side.thigh,skin,[[.21,.089],[.31,.088],[.45,.079],[.53,.077]])
  side.knee.scale.set(.135,.14,.135)
  side.knee.material=elbow.material
  side.calf.clear()
  tailor(side.calf,skin,[[-.53,.076],[-.38,.076],[-.24,.083],[-.13,.082],[.04,.071],[.23,.055],[.43,.047],[.52,.046]])
  side.sock.scale.x=side.sock.scale.z=.89
  side.stripe.scale.x=side.stripe.scale.z=.94
  side.stripe.material=new T.MeshLambertMaterial({color:0x188e9f})
  for(let i=0;i<4;i++){
   const x=.016+i*.019
   stitch(side.foot,0xfff1da,.0033,[[x,.044,-.038],[x+.01,.059,0],[x,.044,.038]])
  }
  // Reinforced heel and contrast stitching on the skate shoes.
  for(const sign of [-1,1]){
   stitch(side.foot,0x57cfc2,.004,[[-.124,.008,sign*.047],[-.098,.027,sign*.059],[-.052,.032,sign*.069],[-.023,.015,sign*.076]])
   stitch(side.foot,0xe8ae73,.002,[[-.128,-.032,sign*.045],[-.087,-.032,sign*.068],[0,-.032,sign*.08],[.081,-.032,sign*.069],[.129,-.032,sign*.046]])
  }
 }
 // Rebuild the portrait in head-local coordinates. Skin, eyes and lashes
 // share the same cheek profile, so their edges follow the face in profile.
 head.clear();bob.clear();head.add(bob);bob.position.set(0,0,0)
 head.scale.set(.99,1.01,.99)
 const silk=group(head);silk.name='Silk'
 function surface(parent,color,n,m,sample){
  const points=[],indices=[]
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const k=points.length/3
   points.push(...sample(i/n,j/m))
   if(i&&j)indices.push(k-m-2,k-m-1,k,k-m-2,k,k-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const part=new T.Mesh(geo,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
  parent.add(part)
 }
 const tau=2*Math.PI
 function cheek(y){
  const t=clamp((y+.18)/.39,0,1)
  const r=Math.sqrt(Math.max(0,4*t*(1-t)))
  return [.17*r*(.55+.45*Math.min(1,t*3.1)),.171*r,-.012-.087*(1-t)**4]
 }
 const faceZ=(x,y)=>{
  const [w,d,z]=cheek(y)
  return z-d*Math.sqrt(Math.max(.003,1-(x/w)**2))
 }
 surface(head,0xffdfcd,36,56,(u,v)=>{
  const y=u*.39-.18,[w,d,z]=cheek(y)
  return [w*Math.sin(v*tau),y,z-d*Math.cos(v*tau)]
 })
 function tint(c,x,y,w,h,layer,tilt=0){
  surface(head,c,4,24,(u,v)=>{
   const a=x+w*u*Math.cos(v*tau),b=y+h*u*Math.sin(v*tau)+tilt*(a-x)
   return [a,b,faceZ(a,b)-layer*.00155]
  })
 }
 const ink=0x311f36
 for(const r of [-1,1]){
  const x=.068*r
  tint(0xfff6ee,x,-.04,.044,.027,1,.09*r)
  tint(ink,x,-.04,.026,.03,2)
  tint(0x31468f,x,-.042,.022,.026,3)
  tint(0x51deed,x,-.055,.017,.011,4)
  tint(0x132943,x,-.036,.013,.021,5)
  for(let i=0;i<8;i++){
   const a=.22+i*.385
   tint(i%2?0x66ded3:0x3592a6,x+.018*Math.cos(a),-.042-.018*Math.sin(a),.0017,.0031,5)
  }
  for(let i=0;i<3;i++){
   const a=r*(.105+i*.004)
   stitch(head,ink,.0021,[[a,-.021,faceZ(a,-.021)-.008],[a+.008*r,-.014-i*.002,faceZ(a,-.021)-.008],[a+.011*r,-.01-i*.002,faceZ(a,-.021)-.006]])
  }
  // Two reflected light shapes and a lower iris crescent.
  const gleam=[]
  for(let i=-4;i<=4;i++){
   const u=x+.004*i,y=-.061+.00052*i*i
   gleam.push([u,y,faceZ(u,y)-.009])
  }
  stitch(head,0xa7fff8,.0016,gleam)
  tint(0xffffff,x-.008,-.027,.008,.007,7)
  tint(0xffffff,x+.006,-.032,.0025,.0025,7)
  for(let i=0;i<3;i++){
   const a=r*(.084+i*.009)
   stitch(head,0xee927e,.001,[[a,-.083,faceZ(a,-.083)-.003],[a+.004*r,-.078,faceZ(a+.004*r,-.078)-.003]])
  }
  tint(0xe4fff6,x+.01,-.054,.004,.004,6)
  tint(0xffc0ae,r*.094,-.081,.025,.006,1,.19*r)
  for(const top of [true,false]){
   const line=[]
   for(let j=0;j<=8;j++){
    const t=j/8,a=r*(.024+.093*t),y=top?.016+.01*Math.sin(t*3):-.035+.021*Math.sin(t*2.83)+.008*t
    line.push([a,y,faceZ(a,y)-.009])
   }
   stitch(head,ink,top?.0032:.005,line)
  }
  detail(head,0xffc4ad,.151*r,-.06,-.014,.026,.042,.026)
  detail(head,0xffc258,.159*r,-.097,-.04,.01,.015,.01)
 }
 detail(head,0xeaa18b,0,-.083,faceZ(0,-.083),.006,.006,.005)
 stitch(head,0xae535b,.0026,[-2,-1,0,1,2].map(i=>{
  const y=-.119+.0011*i*i
  return [i*.012,y,faceZ(i*.012,y)-.003]
 }))
 // Chin-length swept bob with a continuous underlayer and tapered locks.
 const hair=0x14152f
 surface(silk,hair,24,52,(u,v)=>{
  const a=v*tau,b=u*(1.47+Math.min(1,1.58*(1-Math.cos(a)))*.81)
  return [.202*Math.sin(a)*Math.sin(b),.04+.217*Math.cos(b),-.202*Math.cos(a)*Math.sin(b)+.014]
 })
 const tuft=(a,t,b)=>{
  const phi=a+.19*t*t+.026*Math.sin(7*a)*t+.144*b*(1-.99*t**6)
  const R=.196+.029*Math.sin(t*3)-.018*t**5-.008*b*b
  return [R*Math.sin(phi),.113-t*(.268+.014*Math.sin(6*a)+.015*Math.cos(3*a))+.016*b*b,.025+R*Math.cos(phi)+t*t*.016]
 }
 for(let i=-10;i<=10;i++){
  const a=i*.201
  surface(bob,[0x21224a,0x292858,0x191b3c,0x28254c][(i+12)%4],14,6,(u,v)=>tuft(a,u,2*v-1))
  stitch(bob,0x10102b,.0021,[.41,.55,.71,.84,.94].map(t=>tuft(a,t,-.45)))
  // Paint a broken cool highlight across curved locks, following head motion.
  if(Math.abs(i)<9)surface(bob,i%3===0?0x7275aa:0x525486,3,8,(u,v)=>{
   const t=.268+.044*Math.cos(a*3)+.026*Math.sin(i*4)+.058*u*Math.sin(Math.PI*v)
   const [x,y,z]=tuft(a,t,(v-.5)*1.29)
   return [x*1.012,y,z*1.012]
  })
  if(i%2===0)stitch(bob,0x505188,.0024,[.18,.25,.36,.48,.55].map(t=>tuft(a,t,.15)))
 }
 for(let i=-5;i<=5;i++){
  const a=i*.205,side=i<0?-1:1
  surface(silk,i%2?0x202347:0x272751,16,6,(u,v)=>{
   const b=v*2-1,phi=a+.164*b*(1-u**5)+.31*(u-.54)
   const theta=.08+u*(1.61+.42*(i/5)**4+.083*Math.sin(i*4))
   const R=.223-.008*b*b+.002*Math.sin(3*u)
   return [R*Math.sin(phi)*Math.sin(theta),.041+R*Math.cos(theta),.008-R*Math.cos(phi)*Math.sin(theta)]
  })
  if(Math.abs(i)===5)for(const n of [0,1])stitch(silk,n?0xffc354:0x56dbcf,.006,[[.143*side,.023+n*.024,-.17],[.173*side,.044+n*.024,-.134],[.189*side,.058+n*.024,-.104]])
 }
 for(const r of [-1,1]){
  const wisp=[]
  for(let i=0;i<=12;i++){
   const t=i/12,a=r*(.62+.28*t),b=.43+1.45*t
   wisp.push([.225*Math.sin(a)*Math.sin(b),.041+.224*Math.cos(b),.008-.226*Math.cos(a)*Math.sin(b)])
  }
  stitch(silk,0x44497d,.0017,wisp)
 }
 const windLocks=[]
 for(const r of [-1,1]){
  const lock=group(head);lock.name='Temple';windLocks.push(lock)
  lock.position.set(r*.159,.084,-.104)
  for(let j=0;j<3;j++)surface(lock,[0x21203e,0x323162,0x1b1936][j],14,6,(t,v)=>{
   const taper=(2*v-1)*(1-t**4),b=.19+j*.32+.19*t+.22*taper
   const radius=.208+.014*Math.sin(t*3.1)-.008*taper*taper
   return [r*(radius*Math.cos(b)-.159),-t*(.294-j*.037),.104-radius*Math.sin(b)+t*t*.079]
  })
 }
 for(const r of [-1,1]){
  for(let i=0;i<3;i++){
   const a=r*(.47+.169*i)
   stitch(bob,i===1?0x878ec8:0x454976,.0018,[.22,.31,.42,.5,.6].map(t=>tuft(a,t,0)))
  }
  stitch(spine,0x1b4463,.004,[[r*.175,.206,-.127],[r*.176,.145,-.126],[r*.137,.058,-.143],[r*.105,-.045,-.146]])
 }
 // Ceramic earcups, brass bezel and enamel star.
 for(const r of [-1,1]){
  const cup=group(head);cup.position.set(.201*r,-.031,.018);cup.rotation.y=r*Math.PI/2
  for(const [z,radius,color] of [[0,.096,0x10182e],[.022,.089,0xfff3d8],[.041,.074,0xffaa43],[.051,.064,0x17355c],[.057,.052,0x177f90]])
   detail(cup,color,0,0,z,radius,radius,.016)
  surface(cup,0xffe6a1,1,10,(t,v)=>{
   const a=v*tau,h=(Math.round(v*10)%2?.016:.041)*t
   return [h*Math.sin(a),h*Math.cos(a),.076]
  })
  for(let i=0;i<3;i++)detail(cup,0x18283a,-.018+i*.018,-.079,.031,.004,.004,.004)
 }
 stitch(head,0x101830,.014,Array.from({length:21},(_,i)=>[.221*Math.cos(i*Math.PI/20),.275*Math.sin(i*Math.PI/20),.014]))
 flower(bob,.156,-.053,.179,.038,.82)
 flower(bob,.126,-.097,.214,.024,.59)
 flower(silk,-.168,.058,-.149,.034,Math.PI-.8)
 // A separate stretch waistband bridges the two independently moving panels.
 skirt.clear()
 detail(skirt,0x192541,0,-.046,0,.245,.116,.212)
 for(const [y,c] of [[-.011,0x25335c],[.009,0x485681]])
  surface(skirt,c,2,64,(u,v)=>[.245*Math.sin(tau*v),y+.022*u,.21*Math.cos(tau*v)])
 for(const r of [-1,1]){
  stitch(bow,0xff8880,.0024,[[r*.021,.009,-.027],[r*.066,.033,-.029],[r*.11,.04,-.021],[r*.126,.026,-.012]])
  stitch(bow,0x981539,.003,[[r*.019,-.01,-.027],[r*.073,-.013,-.027],[r*.115,.003,-.017]])
 }
 detail(bow,0xffb34d,0,0,-.052,.021,.026,.006)
 detail(bow,0x137d8e,0,0,-.058,.015,.019,.005)
 detail(bow,0xcffff3,.005,.008,-.063,.004,.005,.002)

 const animated=new Set([bob,...windLocks,...wheels,...sides.flatMap(Object.values)])
 const solid=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mats.trim=solid
 const parents=[]
 rider.traverse(o=>{if(o.children.length>1)parents.push(o)})
 for(const p of parents){
  const trim=p.children.filter(o=>o.isMesh&&!o.isSkinnedMesh&&!animated.has(o)&&!o.children.length)
  if(trim.length<3)continue
  const pos=[],norm=[],rgb=[],idx=[]
  for(const o of trim){
   o.updateMatrix()
   const geo=o.geometry.clone().applyMatrix4(o.matrix)
   const base=pos.length/3
   pos.push(...geo.attributes.position.array);norm.push(...geo.attributes.normal.array)
   for(let i=0;i<geo.attributes.position.count;i++)o.material.color.toArray(rgb,rgb.length)
   for(const k of geo.index.array)idx.push(base+k)
   p.remove(o)
  }
  const merged=new T.BufferGeometry()
  for(const [name,values] of Object.entries({position:pos,normal:norm,color:rgb}))merged.setAttribute(name,new T.Float32BufferAttribute(values,3))
  merged.setIndex(idx);const batch=new T.Mesh(merged,solid);batch.castShadow=true;p.add(batch)
 }

 const Vec=(...a)=>new T.Vector3(...a),up=Vec(0,1,0)
 const cube=new T.BoxGeometry(),basic=new Map()
 function box(parent,color,x,y,z,w,h,d){
  if(!basic.has(color))basic.set(color,new T.MeshLambertMaterial({color}))
  const o=new T.Mesh(cube,basic.get(color));o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
 }
 function link(obj,a,b){
  obj.position.copy(a).lerp(b,.5)
  const d=b.clone().sub(a);obj.scale.y=d.length()+.009
  obj.quaternion.setFromUnitVectors(up,d.normalize())
 }
 // Use the animated sky tint for the rim without adding per-pixel lights.
 const twilight={value:0}

 for(const m of Object.values(mats)){
  m.onBeforeCompile=shader=>{
   shader.uniforms.twilight=twilight
   shader.fragmentShader='uniform float twilight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
    float key = dot(normalize(normal),normalize(mat3(viewMatrix)*vec3(.5,.75,.4)));
    float rim = pow(max(0.,1.-abs(normal.z)),2.4);
    vec3 shade=mix(vec3(.47,.44,.66),vec3(1.,.93,.88),smoothstep(-.12,.04,key));
    float band=pow(max(0.,1.-abs(normal.y-.37)),16.);
    float edgeInk=smoothstep(.025,.18,abs(normal.z));
    vec3 edge=mix(vec3(.58,.38,.24),mix(vec3(.12,.58,1.),vec3(.93,.16,.52),smoothstep(-.55,.55,normal.x)),twilight);
    vec3 fabric=diffuseColor.rgb*(shade+.18*smoothstep(.22,.88,key));
    outgoingLight=(fabric*mix(vec3(1.),vec3(.64,.74,1.),twilight)+edge*rim*(.19+.45*twilight+.35*max(0.,key))+band*.024)*(.49+.51*edgeInk);
    #include <opaque_fragment>`)
  }
 }
 // Individually tumbling petals on a short loop in front of the chase camera.
 const petalShape=new T.SphereGeometry(1,6,4)
 const petals=[0xffb8c6,0xffddd3,0xff89a1].map(color=>new T.MeshBasicMaterial({color}))
 const fallingPetals=Array.from({length:58},(_,i)=>{
  const leaf=new T.Mesh(petalShape,petals[i%3])
  leaf.scale.set(.017+i%4*.003,.006,.038);scene.add(leaf);return leaf
 })
 const cameraRig={railTurn:0,anticipate:0,nose:0,manual:0,impact:0,time:0,route:null,x:0,h:0,yaw:0,roll:0,bank:0,orbit:0,boardYaw:0,flight:0,rail:0,zoom:0,sun:1}
 const shade=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x18203a,transparent:true,opacity:.47,depthWrite:false}))
 shade.rotation.x=-Math.PI/2-.115;scene.add(shade)
 const spray=new T.MeshBasicMaterial({color:0xc6f1ff,transparent:true,opacity:.74})
 const regionSparks=Object.fromEntries(Object.values(expansionSpecs).map(s=>[s.id,new T.MeshBasicMaterial({color:s.color,transparent:true,opacity:.87})]))
 const sparks=[]
 for(let i=0;i<28;i++)sparks.push(box(scene,i%2?0xffb426:0xffeda1,0,0,0,.029,.032,.19))
 const marks=[]
 for(let i=0;i<32;i++){
  const mark=box(scene,0x27334c,0,0,0,.046,.009,.46)
  mark.visible=false;marks.push(mark)
 }
 let markAt=-1
 const marker=group(scene)
 for(let i of [-1,1]){
  box(marker,0xffdb33,i*.16,0,0,.42,.095,.106).rotation.z=i*.57
 }
 // Keep a short world-space history per wheel, including aerial board rotations.
 const halo=document.createElement('canvas');halo.width=halo.height=64
 const ctx=halo.getContext('2d'),fade=ctx.createRadialGradient(32,32,0,32,32,32)
 fade.addColorStop(0,'#fff');fade.addColorStop(.17,'#ffffffec');fade.addColorStop(.48,'#ffffff48');fade.addColorStop(1,'#ffffff00')
 ctx.fillStyle=fade;ctx.fillRect(0,0,64,64)
 const glowMap=new T.CanvasTexture(halo)
 const blend={transparent:true,blending:T.AdditiveBlending,depthWrite:false}
 // Thin cinematic effects: world-space wheel ribbons, refractive rim and orbiting arcs.
 const skillHalo=new T.Group();skillHalo.name='潮晶护盾';scene.add(skillHalo);skillHalo.visible=false
 const shellMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,blending:T.AdditiveBlending,
  uniforms:{strength:{value:0},clock:{value:0}},
  vertexShader:`varying vec3 N;varying vec3 V;varying vec3 P;
   void main(){P=position;vec4 v=modelViewMatrix*vec4(position,1.);N=normalize(normalMatrix*normal);V=-v.xyz;gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying vec3 N;varying vec3 V;varying vec3 P;uniform float strength;uniform float clock;
   void main(){float rim=pow(1.-abs(dot(normalize(N),normalize(V))),3.3);
    float scan=pow(max(0.,sin(P.y*18.-clock*5.)),9.)*.12;
    vec3 col=mix(vec3(.10,.6,.93),vec3(.63,1.,.91),rim);
    gl_FragColor=vec4(col,(rim*.57+scan+.015)*strength);}`})
 const shell=new T.Mesh(new T.SphereGeometry(1,32,24),shellMat);skillHalo.add(shell)
 const skillArcs=[]
 for(let i=0;i<6;i++){
  const mat=new T.MeshBasicMaterial({color:i%2?0x8dffe7:0x61caff,transparent:true,opacity:.78,depthWrite:false,blending:T.AdditiveBlending})
  const arc=new T.Mesh(new T.TorusGeometry(1,.015,8,44,Math.PI*.78),mat)
  skillHalo.add(arc);skillArcs.push(arc)
 }
 const skillBurst=new T.Group();skillBurst.name='技能脉冲';scene.add(skillBurst);skillBurst.visible=false
 const burstRing=new T.Mesh(new T.TorusGeometry(1,.022,8,64),new T.MeshBasicMaterial({color:0x9afaff,transparent:true,opacity:.72,depthWrite:false,blending:T.AdditiveBlending}));skillBurst.add(burstRing)
 const burstPoints=[]
 for(let i=0;i<18;i++){const m=new T.Mesh(new T.OctahedronGeometry(.038),new T.MeshBasicMaterial({color:i%3===0?0xffe1a6:0x68f6ff,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending}));skillBurst.add(m);burstPoints.push(m)}
 const trails=wheels.map((wheel,i)=>{
  const glow=new T.Sprite(new T.SpriteMaterial({...blend,map:glowMap,color:i%2?0xff68ea:0x3bffff}))
  scene.add(glow)
  const geo=new T.BufferGeometry(),indices=[]
  for(let j=0;j<31;j++){const k=j*2;indices.push(k,k+1,k+2,k+2,k+1,k+3)}
  geo.setIndex(indices)
  for(const key of ['position','color'])geo.setAttribute(key,new T.BufferAttribute(new Float32Array(192),3))
  const uv=[]
  for(let j=0;j<32;j++)uv.push(-1,j/31,1,j/31)
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const glass=new T.ShaderMaterial({...blend,side:T.DoubleSide,vertexColors:true,
   vertexShader:`varying vec3 hue;varying vec2 ribbon;
    void main(){hue=color;ribbon=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 hue;varying vec2 ribbon;
    void main(){
     float w=abs(ribbon.x),u=ribbon.y;
     float core=exp(-w*w*108.);
     float rim=exp(-pow(abs(w-.49-.12*sin(13.*u))*16.,2.));
     float veil=(1.-smoothstep(.04,1.,w));
     gl_FragColor=vec4(hue*(.73*core+.42*rim+.25*veil)+vec3(.24*core*length(hue)),1.);
    }`})
  glass.forceSinglePass=true
  const band=new T.Mesh(geo,glass);band.name='Prism wake'
  const dust=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({...blend,map:glowMap,size:.083,vertexColors:true}))
  for(const key of ['position','color'])dust.geometry.setAttribute(key,new T.BufferAttribute(new Float32Array(96),3))
  band.frustumCulled=dust.frustumCulled=false;scene.add(band,dust)
  const history=Array.from({length:32},()=>({p:new T.Vector3(),t:0}))
  const fins=Array.from({length:6},()=>{const m=new T.Mesh(new T.CylinderGeometry(.013,.013,1,6),new T.MeshBasicMaterial({color:i%2?0xdca0ff:0x67faff,transparent:true,opacity:.7,depthWrite:false,blending:T.AdditiveBlending}));m.visible=false;scene.add(m);return m})
  return {wheel,glow,band,dust,history,fins,count:0}
 })
 // Clone only player-specific board and wheel materials; no per-frame allocations.
 const skinMaterials=[]
 for(const [nodes,kind] of [[deck.children.filter(n=>n.isMesh&&(n.material===mats[32]||n.material===mats[34])),'deck'],[wheels.filter(n=>n.isMesh),'wheel']]){
  const copies=new Map()
  for(const node of nodes){const original=node.material;if(!copies.has(original)){const material=original.clone();copies.set(original,material);skinMaterials.push({material,base:original.color.clone(),kind})}node.material=copies.get(original)}
 }
 let lod,blur
 let renderedSkin=null
 function applyJourneySkin(g){const s=g.journeyStyle,id=s?.id??'classic';if(id===renderedSkin)return;renderedSkin=id
  for(const item of skinMaterials){const value=s?.[item.kind];if(value==null)item.material.color.copy(item.base);else item.material.color.setHex(value)}
  trails.forEach((t,i)=>{t.glow.material.color.setHex(s?.wheel??(i%2?0xff68ea:0x3bffff));for(const f of t.fins)f.material.color.setHex(s?.wheel??(i%2?0xdca0ff:0x67faff))})
 }
 const hue=new T.Color(),axis=new T.Vector3(),sample=new T.Vector3(),tangent=new T.Vector3()
 // Two fixed-size GPU buffers, one draw call each, independent of distance travelled.
 function linePool(n,color,opacity){
  const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(n*6),3)
  pos.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',pos)
  const lines=new T.LineSegments(geo,new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}))
  lines.frustumCulled=false;scene.add(lines);return {lines,pos,n}
 }
 const rainFX=linePool(144,0xc0dfff,.28),rushFX=linePool(46,0x94e9ff,.2)
 const pulse=new T.Mesh(new T.RingGeometry(.82,1,56),new T.MeshBasicMaterial({color:0x9cf9ff,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
 pulse.rotation.x=-Math.PI/2;scene.add(pulse);pulse.visible=false
 const comboPulse=new T.Mesh(new T.RingGeometry(.92,1,48),new T.MeshBasicMaterial({color:0xffdd8e,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
 comboPulse.rotation.x=-Math.PI/2;scene.add(comboPulse);comboPulse.visible=false
 let pulseAt=-100,priorLand=0,pulseRoute=null,pulseTime=0
 const localA=new T.Vector3(),localB=new T.Vector3()
 function cinematicFX(g,t,weather,road,center,dt){
  if(pulseRoute!==g.route||g.time<pulseTime){pulseAt=-100;priorLand=0;pulseRoute=g.route}
  pulseTime=g.time
  if(g.land>priorLand+.035&&g.land>.12&&!g.air){
   pulseAt=g.time;pulse.position.copy(rider.position);pulse.position.y=road(g.z)+Math.max(g.roof,g.grind?.h??0)+.055
  }
  priorLand=g.land
  const age=g.time-pulseAt
  pulse.visible=age>=0&&age<.46
  if(pulse.visible){const u=age/.46;pulse.scale.setScalar(.37+u*1.85);pulse.material.opacity=.57*(1-u)**2}
  const linePulse=g.line.tier>=1?g.line.pulse:0,comboTime=Math.max(g.comboFX,linePulse)
  comboPulse.visible=comboTime>0&&(g.comboTier>1||linePulse>0)
  if(comboPulse.visible){
   const u=1-comboTime/.55;comboPulse.position.copy(rider.position);comboPulse.position.y+=.06
   comboPulse.scale.setScalar(.67+u*(g.comboTier===3?2.2:1.45));comboPulse.material.opacity=.45*(1-u)
   comboPulse.material.color.set(linePulse>0?g.line.tier===3?0xffb3ed:0x8ff9df:g.comboTier===3?0xffb3ed:0xffdf91)
  }
  const rain=weather.rain,boost=g.skill.active==='dash'||g.roadBoost.left>0||g.items.buff.wind>0
  const haste=clamp((g.v-19)/12,0,1)*(boost?1:.5)
  rainFX.lines.visible=rain>.025;rainFX.lines.material.opacity=.25*rain
  if(rainFX.lines.visible){
   for(let i=0;i<rainFX.n;i++){
    const z=g.z+(i*7.439+g.time*3)%27-5,x=center(z)+Math.sin(i*17.21)*7.8
    const h=(i*2.31-g.time*11+1e7)%7+road(z)
    const p=g.route.map(z,x),q=g.route.map(z+.24,x+.11)
    rainFX.pos.setXYZ(i*2,p.x,h,p.z);rainFX.pos.setXYZ(i*2+1,q.x,h-.62-rain*.31,q.z)
   }
   rainFX.pos.needsUpdate=true
  }
  rushFX.lines.visible=haste>.045;rushFX.lines.material.opacity=.22*haste
  if(rushFX.lines.visible){
   for(let i=0;i<rushFX.n;i++){
    const a=i*2.399,phase=(i*.137+g.time*(1.7+haste))%1,radius=.7+phase*.75
    const d=3.7+(1-phase)*10,dx=Math.cos(a)*radius*d*.55,dy=Math.sin(a)*radius*d*.32
    localA.set(dx,dy,-d).applyQuaternion(camera.quaternion).add(camera.position)
    localB.set(dx*1.12,dy*1.12,-d+.5+haste*.95).applyQuaternion(camera.quaternion).add(camera.position)
    rushFX.pos.setXYZ(i*2,localA.x,localA.y,localA.z);rushFX.pos.setXYZ(i*2+1,localB.x,localB.y,localB.z)
   }
   rushFX.pos.needsUpdate=true
  }
 }
 function wheelLight(g,dt,level){
  const rushing=g.skill.active==='dash'||g.items.buff.wind>0||g.roadBoost.left>0
  const intensity=Math.max(level,rushing?.96:0)*clamp(g.v/10,0,1)
  const life=.24+.095*g.skid+.045*g.impulse+(rushing?.31:0)
  rider.updateMatrixWorld(true)
  trails.forEach((trail,i)=>{
   const {wheel,glow,band,dust,history,fins}=trail
   fins.forEach(f=>f.visible=false)
   if(dt>1||intensity<=.002)trail.count=0
   glow.visible=band.visible=dust.visible=intensity>.002
   if(!glow.visible)return
   wheel.getWorldPosition(glow.position)
   glow.scale.setScalar(.34+.12*g.impulse+.08*g.skid);glow.material.opacity=.76*intensity
   if(dt>0||!trail.count){
    const slot=history.pop();slot.p.copy(glow.position);slot.t=g.time;history.unshift(slot)
    trail.count=Math.min(trail.count+1,32)
   }
   if(rushing)fins.forEach((fin,j)=>{if(j+1>=trail.count)return;const a=history[j].p,b=history[j+1].p,age=g.time-history[j+1].t; tangent.subVectors(a,b);const len=tangent.length();if(len<.001||age>.48)return;fin.visible=true;fin.position.copy(a).lerp(b,.5);fin.position.y+=.035;fin.scale.y=len;fin.quaternion.setFromUnitVectors(up,tangent.multiplyScalar(1/len));fin.material.opacity=.8*(1-age/.5)})
   const strip=band.geometry,points=dust.geometry,sign=i%2?1:-1
   const {position,color}=strip.attributes
   const span=Math.min(life,g.time-history[trail.count-1].t)
   let k=1
   for(let j=0;j<32;j++){
    const u=j/31,t=g.time-u*span
    while(k<trail.count-1&&history[k].t>t)k++
    const a=history[k-1],b=history[Math.min(k,trail.count-1)]
    sample.lerpVectors(a.p,b.p,clamp((a.t-t)/Math.max(.00001,a.t-b.t),0,1))
    tangent.subVectors(b.p,a.p)
    axis.set(tangent.z,0,-tangent.x)
    if(axis.lengthSq()<1e-7)axis.set(1,0,0)
    axis.normalize()
    const flared=(.118+.044*g.skid+.024*g.impulse+(rushing?.08:0))*(1-u*u*.83)
    sample.addScaledVector(axis,sign*u*(.15+.27*g.skid))
    sample.y+=.026+.028*u*Math.sin(11*u+i)
    const fade=intensity*(1-u)**1.36*(g.air?.57:1)*(i<2?.41:.91)
    hue.setHSL((g.journeyStyle?.hue??(rushing?.42:.49))+(g.journeyStyle?.hue==null?.73:.16)*u+sign*.075+.04*Math.sin(g.time*2+u*8),.94,.61).multiplyScalar(fade)
    const {x,y,z}=sample
    for(const r of [-1,1]){
     const v=j*2+(r+1)/2
     position.setXYZ(v,x+r*flared*axis.x,y+r*flared*.21,z+r*flared*axis.z)
     color.setXYZ(v,hue.r,hue.g,hue.b)
    }
    const seed=Math.floor(g.time*61)-j+i*139,rand=Math.sin(seed*342.71)
    points.attributes.position.setXYZ(j,x+rand*u*.46,y+u*(.33+.44*g.skid+.32*Math.cos(seed*71)),z+rand*.11)
    points.attributes.color.setXYZ(j,hue.r+.24*fade,hue.g+.3*fade,hue.b+.2*fade)
   }
   strip.setDrawRange(0,span>0?186:0);points.setDrawRange(0,span>0?32:1)
   for(const geo of [strip,points])geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true
  })
 }
 function draw(g,t){
  applyJourneySkin(g)
  const quality=g.display?.active??'high'
  if(quality!=='high'||lod){
   lod??=riderDetail(T,rider)
   lod(quality)
  }
  const road=z=>g.route.height(z,g.coast)
  const center=z=>g.route.center(z)+(g.coast?g.route.fork(z):0)
  const touring=g.route.tour
  setClassic(!touring)
  if(touring){
   travel??=buildTourWorld(T,scene)
   travel.update(g,t)
  }else{
   if(travel?.root.visible)travel.reset()
   update(g.route,g.z);animateCity(g)
  }
  const world=g.route.map(g.z),roadBend=g.route.curvature(g.z)
  function place(o){
   const p=o.position,f=g.route.map(-p.z,p.x)
   p.x=f.x;p.z=f.z
   o.rotateOnWorldAxis(up,-f.angle)
  }
  const light=g.route.light(g.z),weather=visualWeather(g.route,g.z,g.coast),lift=Math.max(0,g.y-g.roof)
  lighting({...light,rain:weather.rain},g);twilight.value=light.night
  drawGates(g);drawItems(g);drawBoostPads(g)
  const pursuit=g.pursuit,units=pursuit?[pursuit,...pursuit.wings]:[]
  patrols.forEach((model,i)=>{
   const hunter=units[i]
   model.visible=!!hunter&&!pursuit.respite&&g.z-hunter.z<64
   if(model.visible){
    const s=hunter.z,x=g.route.center(s)+(hunter.coast?g.route.fork(s):0)+hunter.x,pt=g.route.map(s,x)
    model.position.set(pt.x,g.route.height(s,hunter.coast)+(hunter.coast?g.route.park(s,hunter.x):0),pt.z)
    model.rotation.set(0,-pt.angle,clamp(-g.route.curvature(Math.max(0,s))*4,-.28,.28))
   }
  })
  const a=g.action,speed=g.v/20,dir=g.lean,gr=g.grind
  const remaining=!g.air?Infinity:(g.vy+Math.sqrt(g.vy*g.vy+28*lift))/14
  const phase=a?clamp(a.t/Math.max(.001,Math.min(a.duration,a.t+remaining)),0,1):0,arc=a?.caught?0:Math.sin(phase*Math.PI),spin=a?.type==='spin',grab=a?.type==='grab',tre=a?.type==='tre',flip=['flip','heel','tre','double','varial','shove'].includes(a?.type)
  const u=g.stroke
  const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
  const out=ease(u/.24)*(1-ease((u-.62)/.38))
  // Heel travel, toe roll and recovery height in normalized stroke time.
  const keys=[[0,0,0,0],[.14,0,.17,.058],[.24,0,0,0],[.42,.43,0,0],[.62,1,0,0],[.78,1,.54,.176],[.91,.86,.18,.082],[1,.82,0,0]]
  const seg=Math.max(1,keys.findIndex(k=>k[0]>=u)),from=keys[seg-1],to=keys[seg]
  const sample=i=>from[i]+(to[i]-from[i])*ease((u-from[0])/(to[0]-from[0]))
  const pull=sample(1)
  const forward=Math.sin(u*Math.PI)
  const rig=cameraRig,dt=rig.route!==g.route||Math.abs(rig.z-g.z)>6||g.time<rig.time?2:Math.max(0,Math.min(.1,g.time-rig.time))
  const damp=(field,value,hz)=>rig[field]+=(value-rig[field])*(1-Math.exp(-hz*dt))
  // Exact critically damped response. No camera kick on pause or respawn.
  function spring(key,target,hz){
   const rate=key+'Rate'
   if(dt===2){rig[rate]=0;return rig[key]=target}
   const offset=rig[key]-target,v=rig[rate]||0,k=v+hz*offset,e=Math.exp(-hz*dt)
   rig[rate]=(v-hz*k*dt)*e
   return rig[key]=target+(offset+k*dt)*e
  }
  const slide=spring('slidePose',g.skid,g.air?33:39)
  const preload=spring('preload',g.compression,29)
  const load=absorb(g.land,g.impact),recovery=g.air||gr?0:absorb(g.recovery,g.recoveryDuration),drive=out*Math.sin(Math.PI*pull)
  const gather=spring('gather',flip?ease(phase/.32)*(1-ease((phase-.64)/.29)):0,58)
  const rail=damp('rail',gr?1:0,gr?17:12)
  const approach=g.coast&&g.air&&g.vy<0&&g.z%1280>599&&g.z%1280<606?ease((g.z%1280-599)/6)*ease(1-Math.abs(g.x-1.45)):g.air&&g.keys.has('g')&&g.snapAssist!=='off'?.26:0
  const railLook=spring('railLook',approach*(1-rail),22)
  const wheel=ease((g.balanceTime-.12)/.17)
  const nose=spring('nose',gr?.style==='nose'?1:g.noseBalance?wheel:0,26)
  const manual=spring('manual',g.noseBalance?0:wheel,g.air?38:21)
  const flight=damp('flight',g.air?clamp((lift-.3)*.83,0,1):0,12)
  const hang=flight*(1-rail)*(1-slide)
  const wallAir=g.crossWall*hang*ease(a?.t/.17||0)*ease(remaining/.24)
  const pivotArc=Math.sin(Math.PI*g.pivotTime/.46)
  // Catch the deck on descent before the torso has finished absorbing the jump.
  const loose=g.air?ease((lift-.09)/.44)*(1-ease((-g.vy-1)/3.7)):0
  const balance=gr?.type==='wall'?0:rail*(.11*Math.sin(t*6.7)+.086*dir)
  const grip=spring('grabbing',grab?ease(arc*1.33):0,44)
  const catchBoard=g.air?ease((.31-remaining)/.23)*ease(-g.vy/2.6):0
  const extend=spring('extension',Math.max(catchBoard,g.air?ease((-g.vy-.9)/3.35):0)*(1-grip),36)
  const tuck=ease((speed-.43)/.62)*(1-out)*(1-rail)*(1-arc)*(1-hang)*(1-manual)
  const suspension=spring('absorption',load,34)
  const duck=spring('duckPose',g.duck||0,45)
  const rush=spring('rush',g.skill.active==='dash'?1:g.roadBoost.left>0?.75:g.items.buff.wind>0?.44:0,14)
  const bend=spring('crouch',clamp(.08-.12*extend+.126*forward+.185*drive+.115*speed+.245*tuck+.265*preload+.092*rail+.147*hang+.105*Math.abs(dir)+suspension*1.32+recovery*.115+slide*.34+arc*(grab?.49:flip?.41:.28)+g.brake*.1+.25*duck+.055*rush,0,.73+.035*duck),55)
  const push=u?0:g.kick?Math.sin(g.kick*6.283)*clamp((19-g.v)/6,0,1):0
  const tilt=spring('wallLean',gr?.type==='wall'?(touring?-gr.side:1):0,26)
  const metric=Math.max(.5,1-roadBend*(center(g.z)+g.x))
  const turn=Math.atan2(center(g.z+2)-center(g.z-2),4*metric)
  const drift=g.driftSide??g.side
  const tangent=gr?.arc?Math.atan(g.route.railX(gr,g.z+.5)-g.route.railX(gr,g.z-.5)):0
  const yaw=-spring('railTurn',tangent,32)-turn-g.turn+spring('slideYaw',drift*(1.03*slide+.41*pivotArc),29)+spring('boardYaw',gr?.style==='board'?Math.PI/2:0,gr?25:20)
  const x=center(g.z)+g.x,ground=road(g.z),y=ground+g.y
  const blossom=touring?g.regionId==='blossom':!(g.coast&&g.z%1280>=836&&g.z%1280<1120)&&!['tunnel','bridge'].includes(g.route.landmark(g.z))
  fallingPetals.forEach((leaf,i)=>{
   leaf.visible=blossom&&weather.rain<.4
   if(!leaf.visible)return
   const z=g.z+((i*9.973-g.z*.89+1e7)%31)-1.5
   const y=(i*3.71-t*(.45+i%5*.09)+1e6)%6
   leaf.position.set(center(z)+5.7*Math.sin(i*12.45+t*.24)+Math.sin(t+i),road(z)+.05+y,-z)
   leaf.rotation.set(t*2+i,t*.8+i,t*3.4+i);place(leaf)
  })
  const loop=g.loop!=null?g.route.spiral(g.z,g.loop,g.x-4):null
  rider.position.set(x,y+.028,-g.z)
  rider.rotation.order='YXZ'
  const spinAngle=spin?phase*phase*(3-2*phase)*Math.PI*2*(a.turns??1):0
  const span=g.coast&&g.route.span(g.z)
  const park=g.coast&&(g.z%1280>=517&&g.z%1280<599||g.z%1280>=960&&g.z%1280<1120)
  const port=g.coast&&g.z%1280>=1120&&g.z%1280<1254
  const contact=(park||port&&g.x<0)&&!g.air
  const bankTarget=touring&&!g.air?Math.atan(g.tour.lines.bank):contact?Math.atan((g.route.park(g.z,g.x+.1)-g.route.park(g.z,g.x-.1))*5):0
  const bankSlope=spring('wallRoll',bankTarget,contact?64:24)
  const support=s=>gr?.port?g.route.lineHeight(s):g.route.port(s,g.x)?.h??g.y
  const rampPitch=touring&&!g.air?g.tour.pitch*2:port&&!g.air&&g.x>1&&g.y>.02?clamp(support(g.z+1)-support(g.z-1),-.38,.8):contact?2*(g.route.park(g.z,g.x)-g.route.park(g.z-1,g.x)):g.roof&&!g.air&&(span?.id==='ramp'||span?.id==='walk')?g.route.roof(g.z+1,g.x)-g.route.roof(g.z-1,g.x):0
  const slope=Math.atan((road(g.z+1)-road(g.z-1)+rampPitch)*.5)
  // Keep the deck clear when its ends straddle a convex lip.
  if(contact){
   let liftDeck=0
   for(const end of [-.36,.36]){
    const dx=end*Math.sin(yaw),dz=-end*Math.cos(yaw)
    const delta=g.route.park(g.z+dz,g.x+dx)-g.roof
    liftDeck=Math.max(liftDeck,delta-dx*Math.tan(bankSlope)-dz*rampPitch*.5)
   }
   rider.position.y+=Math.min(.11,liftDeck)
  }
  // Retain only the residual rotation on a catch, never a whole extra turn.
  if(dt===2||rig.move!==a){
   const blend=dt!==2&&rig.move&&a
   const rest=r=>blend?Math.atan2(Math.sin(r),Math.cos(r)):0
   rig.oldRoll=rest(deck.rotation.z);rig.oldYaw=rest(deck.rotation.y)
   rig.oldSpin=rest(rig.spin||0);rig.move=a
  }
  const tail=a?(1-ease(a.t/.116))*ease(remaining/.1):0
  rig.spin=(a?.turns===.5?0:spinAngle)+rig.oldSpin*tail
  rider.position.x-=.37*tilt
  rider.rotation.set(slope*Math.cos(yaw)-bankSlope*Math.sin(yaw)+arc*.1,yaw+rig.spin,-dir*.09-tilt*1.08+slope*Math.sin(yaw)+bankSlope*Math.cos(yaw))
  if(loop){
   rider.position.set(loop.x,loop.y+.028,-loop.s)
   rider.rotation.set(-.098,-loop.a,-.1*g.lean,'YXZ')
  }
  place(rider)
  deck.rotation.order='YXZ'
  const rotation=flip?flipProgress(phase)*Math.PI*2:0
  deck.rotation.z=rig.oldRoll*tail+rotation*(a?.type==='heel'?-1:a?.type==='double'?2:a?.type==='shove'?0:1)
  deck.rotation.x=.205*manual-.194*nose+(grab?.34:.12)*arc+g.pop*1.9-.17*gather*(phase-.5)
  const swing=tre?1:a?.type==='shove'||a?.type==='varial'?.5:0
  deck.rotation.y=rig.oldYaw*tail+rotation*swing*(a?.direction||1)+(a?.turns===.5?spinAngle:0)
  const gripSide=a?.direction||-1
  const pivot=.279*Math.sin(.205*manual+.194*nose)
  deck.position.y=.106+.067*grip+pivot
  body.position.set(-.035+dir*.172-.114*out+.195*slide*drift,.993-bend*.603-.034*slide-.047*preload+.014*Math.sin(t*4)-Math.abs(push)*.046,.023+g.brake*.115-.165*out-.085*preload+.076*pull*out+recovery*.065+.077*tuck-.035*hang+.106*slide+.085*load)
  body.rotation.set(-.102-bend*1.02-.126*tuck-.157*drive-.126*slide,-.77+.37*tuck+.28*out+.32*out*(pull-.5)+(a?.turns===.5?.6*arc:0)-drift*slide*.85-.65*rail+.76*tilt,-.052-dir*.42-drift*slide*.36+balance)
  body.position.y=Math.max(body.position.y-.035*duck,.53*duck)
  body.position.z+=.144*manual-.17*nose
  body.position.y+=pivot*.54-.072*grip
  body.rotation.x-=.13*pivotArc+.12*Math.abs(wallAir)
  body.rotation.x+=.13*manual-.195*nose
  body.rotation.y+=.44*rail-.27*gather*(tre?1:0)
  body.rotation.z-=.31*gripSide*grip+.245*wallAir
  spine.rotation.set(-bend*.26+.116*gather,-dir*.19+push*.11+.46*slide*drift-.39*out*(pull-.5),dir*.15+.086*hang+.065*extend)
  skirt.position.copy(body.position)
  skirt.rotation.set(-.04-bend*.14,-.63+.12*dir,body.rotation.z*.24)
  skirt.scale.y=1-bend*.14
  windLocks.forEach((l,i)=>l.rotation.x=-speed*.17+.051*Math.sin(7*t+i)+.12*load)
  head.rotation.y=.76-.24*wallAir-.19*drift*pivotArc-.18*dir+.22*rail+.22*slide*drift
  head.rotation.x=.12+.59*bend+.15*tuck-.24*duck
  head.rotation.z=.125*dir+.115*slide*drift
  for(const wheel of wheels)wheel.rotation.y=g.z/.052
  bob.rotation.set(-.085*speed+.028*Math.sin(t*9),dir*.09,.036*Math.sin(t*6)-dir*.082)
  scarf.rotation.set(-.39*speed-.17*hang+.078*Math.sin(t*9),.29*dir,.26*dir+.108*Math.sin(t*6))
  bow.rotation.x=.14*speed+.075*Math.sin(t*12)
  for(const l of sides){
   const r=l.r,back=r===1,foot=l.foot
   const heel=Vec(.012+r*.04+(back?Math.abs(push)*.205:0),.2+(back?Math.max(0,-push)*.125-Math.max(0,push)*.094:0)+spring('footLift'+r,arc*(flip||a?.turns===.5?.19:.045),62)-r*.266*Math.sin(deck.rotation.x),r*.279+(back?push*.214:0))
   heel.z-=.091*gather*r
   heel.y+=pivot+(tre?.092*gather:0)+gather*(back?.097:.043)+.067*grip+loose*hang*(.091*(1-arc)+(back?.018:.069))
   if(back&&u){
    heel.x+=.244*out
    heel.z+=out*(-.54+.89*pull)
    heel.y+=(.041-heel.y)*out+sample(3)
   }
   foot.position.copy(heel);foot.rotation.set(deck.rotation.x,back?-.21+1.68*out:.84+.27*out,back?-sample(2):0)
   const hip=body.position.clone().add(Vec(r*.084,-.052,r*.112))
   const axis=heel.clone().sub(hip),pole=Vec(.78-.48*tuck,0,r*.59-.62*tuck)
   const reach=Math.sqrt(Math.max(.003,.395**2-axis.lengthSq()*.25))
   axis.normalize();pole.addScaledVector(axis,-pole.dot(axis)).normalize()
   const knee=hip.clone().lerp(heel,.5).addScaledVector(pole,reach)
   link(l.thigh,hip,knee);l.knee.position.copy(knee);link(l.calf,knee,heel)
   link(l.sock,heel,knee.clone().lerp(heel,.763))
   link(l.stripe,knee.clone().lerp(heel,.762),knee.clone().lerp(heel,.803))
   const shoulder=Vec(r*.192,.234,0).applyEuler(spine.rotation)
   shoulder.y+=.21;shoulder.applyEuler(body.rotation).add(body.position)
   const spread=Math.max(Math.abs(dir)*.8,slide,rail,arc)
   const hand=shoulder.clone().add(Vec(r*(.16+.405*spread),
    -.505+spread*.405+.105*arc-dir*r*.26,r*.19+push*.2+r*.26*forward+.18*speed))
   hand.lerp(shoulder.clone().add(Vec(.23*r,-.19,.57+.049*r)),tuck*.94)
   hand.lerp(shoulder.clone().add(Vec(.192*r,-.384,r*(.55-1.1*pull))),out)
   hand.lerp(shoulder.clone().add(Vec(.594*r,.045-r*balance*1.85,.18*r+balance)),rail)
   hand.lerp(shoulder.clone().add(Vec(.53*r,r*.2,.25*r-.21)),nose)
   hand.lerp(shoulder.clone().add(Vec(.59*r,-.053-r*.097,-.135)),manual)
   if(!back)hand.lerp(shoulder.clone().add(Vec(-.31,.552,-.24)),flight*(1-grip))
   if(back)hand.lerp(shoulder.clone().add(Vec(.52,.054,.365)),hang*(1-grip))
   if(grip&&r===gripSide)hand.lerp(Vec(r*.139,.066,-.124).applyEuler(deck.rotation).add(deck.position),grip)
   hand.lerp(shoulder.clone().add(Vec(r*.51,back?.24:.36,r*.21)),gather)
   if(wallAir*r<0)hand.lerp(shoulder.clone().add(Vec(.49*r,.41,-.135)),Math.abs(wallAir))
   const inside=r*drift>0
   hand.lerp(inside?Vec(r*.55,.074,-.14):shoulder.clone().add(Vec(r*.48,.38,.19)),slide*Math.abs(drift))
   if(tilt&&r*tilt<0)hand.lerp(shoulder.clone().add(Vec(r*.35,-.46,.19)),Math.abs(tilt))
   // Open the leading arm to arrest rotation, then draw both arms back.
   const catchWeight=(g.air?Math.max(flight,extend)*ease(-g.vy/3.5):load*2.6)*(1-grip)*(1-rail)
   hand.lerp(shoulder.clone().add(Vec(.51*r,back?.315:-.065,.29*r)),clamp(catchWeight,0,1))
   hand.lerp(shoulder.clone().add(Vec(.22*r,-.24,.46)),rush*.45*(1-rail)*(1-hang)*(1-arc))
   hand.lerp(shoulder.clone().add(Vec(.15*r,-.16,.23)),duck*.93)
   const reachArm=hand.clone().sub(shoulder).clampLength(.19,.667)
   hand.copy(shoulder).add(reachArm)
   const axisArm=hand.clone().sub(shoulder).normalize()
   const poleArm=Vec(r*.55,-.62,.86)
   poleArm.addScaledVector(axisArm,-poleArm.dot(axisArm)).normalize()
   const elbow=shoulder.clone().lerp(hand,.5).addScaledVector(poleArm,Math.sqrt(Math.max(.005,.339**2-shoulder.distanceToSquared(hand)*.25)))
   l.glove.quaternion.setFromUnitVectors(Vec(0,-1,0),hand.clone().sub(elbow).normalize())
   l.elbow.position.copy(elbow);l.glove.position.copy(hand)
   link(l.upper,shoulder,elbow);link(l.arm,elbow,hand);link(l.cuff,hand,hand.clone().lerp(elbow,.23))
  }
  shade.rotation.set(-Math.PI/2+slope,0,bankSlope,'ZXY')
  shade.position.set(x-.14,ground+g.roof+.059,-g.z+.06);shade.scale.set(.48,.95,1);shade.material.opacity=.46/(1+lift*.34)
  if(loop)shade.position.set(loop.x,loop.y+.046,-loop.s)
  place(shade)
  sparks.forEach((s,i)=>{
   s.visible=!loop&&!!(gr||slide>.09||g.land>.08||g.scrape||g.matrixFx>0||g.regionFx>0)
   if(!s.visible)return
   s.userData.hot??=s.material
   s.material=g.regionFx>0&&regionSparks[g.regionId]?regionSparks[g.regionId]:gr||g.scrape?s.userData.hot:spray
   let u=(i*.37+t*(g.regionFx>0?1.8:2.5))%1
   s.position.set(x+Math.sin(i*3.78)*u*(slide+.55),y+.13+u*(1-u)*((i%4)*(g.regionFx>0?.85:.44)),-g.z+.16+u*1.96)
   s.rotation.set(-.35-i%3*.23,Math.cos(i)*.45,0);{const k=gr?1.15+.5*(1-u):1;s.scale.set(.029*k,.032*k,.19*k)};place(s)
  })
  if(g.brake>.36||slide>.09||g.scrape){
   if(!g.air&&!gr&&g.v>1&&Math.abs(markAt-g.z)>.19){
    markAt=g.z
    const m=marks.shift()
    m.position.set(x,ground+g.roof+.03,-g.z);m.rotation.set(slope,yaw,0,'YXZ')
    place(m);m.visible=true;m.userData.birth=t;marks.push(m)
   }
  }
  for(const m of marks)if(t-m.userData.birth>1.25||m.userData.birth>t)m.visible=false
  let next=g.spots[g.idx];marker.visible=!g.coast&&!!next&&next.z-g.z<46&&next.z-g.z>4&&!gr
  if(marker.visible)marker.position.set(center(next.z)+next.x,road(next.z)+1.54+.22*Math.sin(t*5),-next.z)
  if(marker.visible){marker.rotation.set(0,0,0);place(marker)}
  const aspect=canvas.width/canvas.height
  const curve=clamp((center(g.z+15)-2*center(g.z)+center(g.z-15))*.16,-1,1)
  // Changing lanes changes the coordinate origin, not the camera position.
  if(rig.route===g.route&&rig.coast!==g.coast)rig.x+=(g.coast?-1:1)*g.route.fork(g.z)
  rig.coast=g.coast
  const lateral=damp('x',g.x-.165*dir-.13*curve,g.line.count>=2&&g.v>18?12:14)
  // The wall is on the left. Blend onto a street-side tracking line before entry.
  const walls=g.coast?[]:[...g.spots,...g.route.wallLinks(Math.floor(g.z/80)),...g.route.wallLinks(Math.max(0,Math.floor(g.z/80)-1))].filter(s=>s.type==='wall'&&g.z>s.z-16&&g.z<s.z+s.len+22)
  const wall=walls[0]
  const safe=Math.max(0,...walls.map(w=>ease((g.z-w.z+16)/13)*ease((w.z+w.len+22-g.z)/13)))*ease((-.45-g.x)/2.1)
  const kickOrbit=spring('wallExit',g.wallKick?.13:0,11)
  const orbit=spring('orbit',kickOrbit+.12*(gr?.port?1:0)+.16*railLook+.125*wallAir+.15*drift*pivotArc+(grab?.58:spin?.39:tre?.37:flip?.207:.13)*arc*(a?.direction||1)+rail*.305*(1-tilt)+manual*.16-.17*nose+.23*tilt,grab?25:15)
  const preview=clamp((g.route.map(g.z+7+g.v*.31).angle-world.angle)*.42,-.19,.19)*(1-safe)
  const anticipate=spring('anticipate',gr?.arc?(g.route.railX(gr,g.z+4)-g.x)*.24:0,14)
  const yawCam=anticipate+spring('yaw',turn+g.turn*.32+curve*.082+preview,15)+orbit
  const stationBoom=g.coast?2.1*ease((g.z%1280-848)/12)*(1-ease((g.z%1280-948)/12)):0
  const desiredBack=stationBoom+.55*rush+.42*clamp((g.v-22)/10,0,1)+(g.pursuit&&!g.pursuit.respite?3.7*ease((8-(g.pursuit.nearest??g.pursuit.gap))/5):0)+5.64-1.607*ease(speed/1.15)+.94*flight+.48*Math.abs(dir)+.44*slide+.19*rail+.32*Math.abs(orbit)+Math.max(0,1.46-aspect)*1.95
  const back=spring('boomLength',desiredBack,12)
  const nearby=g.coast?g.trainConsists().filter(c=>g.z>=c.tail-16&&g.z<c.tail+c.length+16):[],trainNear=nearby.length>0
  const high=port||trainNear&&g.y>1.6||g.coast&&g.z%1280>=675&&g.z%1280<794
  const dropLook=high&&g.air?ease((-g.vy+.6)/5):0
  const base=road(g.z)+spring('h',high?g.y*.88-.34*hang:g.y*(park?.68:.31),high?16:17)
  const rooftop=high?ease((g.z%1280-697)/10)*(1-ease((g.z%1280-776)/14))*ease((g.y-1.65)/2)*(.67+.29*dropLook):0
  const shock=-spring('impact',load,21)*(high?.24:.49)-preload*.105-.035*recovery
  camera.position.set(center(g.z)-Math.sin(yawCam)*back+lateral+.108,base+2.1-.16*duck+1.32*rooftop-speed*.46-.42*flight+.115*extend+(-slope+rampPitch*.48-.115)*back+shock-.26*slide-.12*pivotArc-.09*rail-.12*manual-.16*nose,-g.z+Math.cos(yawCam)*back)
  if(safe){
   const follow=center(g.z-back)+g.x+1.38
   camera.position.x+=(follow-camera.position.x)*safe
   camera.position.z+=(-g.z+back-camera.position.z)*safe
  }
  // Bound the boom against the curved street, including jumps and wide orbits.
  // Keep the follow camera on the rider's side of overhanging decks.
  if(high&&!port&&g.y<1.7){
   const z=-camera.position.z
   const ceiling=g.route.roof(z,camera.position.x-center(z))
   if(ceiling>2.4)camera.position.y=Math.min(camera.position.y,road(z)+ceiling-.51)
   if(z%1280>=677&&z%1280<701&&g.x< -1.84)camera.position.x=Math.min(camera.position.x,center(z)-2.11)
  }
  const outerTrack=(!g.coast&&(Math.abs(g.x)>2.1||g.grind?.type==='wall'))||g.coast&&g.route.expansion(g.z,true)?.id==='roof'&&g.y>1.4
  if(outerTrack){
   const rearDistance=Math.max(1.5,g.z+camera.position.z),line=cameraCorridor(g.route,g.z,g.x,g.coast,!!gr,rearDistance,camera.position.x,g.v)
   camera.position.x=line.x
   if(g.coast&&g.y>1.4)camera.position.y=Math.max(camera.position.y,y+2.2)
  }
  const rear=center(-camera.position.z)
  const room=touring?6.57:g.coast?Math.min(g.route.pavement(g.z).branch,g.route.pavement(-camera.position.z).branch)-.48:4.24
  camera.position.x=clamp(camera.position.x,rear-(wall?3.18:room),rear+room)
  if(g.coast){
   // Sample the actual camera boom as well as the endpoint on curved walls.
   const reach=g.z+camera.position.z
   for(const f of [.35,.62,.83,1]){
    const z=g.z-reach*f
    const side=x+(camera.position.x-x)*f-center(z)
    const under=road(z)+Math.max(g.route.park(z,side),port?g.route.port(z,side)?.h||0:0)
    camera.position.y=Math.max(camera.position.y,y+.78+(under+.48-y-.78)/f)
   }
  }
  // Keep harbor bypass shots on the same side of the cargo lane as the rider.
  if(port){
   const rearZ=-camera.position.z
   if(g.x<=1.18)camera.position.x=Math.min(camera.position.x,center(rearZ)+.70)
   else if(g.x>=3.92)camera.position.x=Math.max(camera.position.x,center(rearZ)+4.34)
   else camera.position.y=Math.max(camera.position.y,y+1.85)
  }
  // Keep the whole camera boom, not just the eye, outside the moving train.
  // On the platform move the eye to the open left lane; on the roof lift the boom.
  if(trainNear){
   // Give the rider and train a wider, elevated composition; never look through a car.
   camera.position.y=Math.max(camera.position.y,road(g.z)+3.1+g.y*.74)
   const rearZ=-camera.position.z,room=g.route.pavement(rearZ).branch-.5
   camera.position.x=clamp(camera.position.x,center(rearZ)-room,center(rearZ)+room)
   const reach=Math.max(.1,g.z+camera.position.z)
   for(let pass=0;pass<2;pass++)for(const c of nearby)for(let i=1;i<=20;i++){
    const f=i/20,z=g.z-reach*f
    if(z<c.tail-.6||z>c.tail+c.length+.6)continue
    const left=center(z)+c.x-c.half-.48,right=center(z)+c.x+c.half+.48,roof=road(z)+metroRoof+.48
    const pointX=x+(camera.position.x-x)*f,pointY=y+1.02+(camera.position.y-y-1.02)*f
    if(pointX>left&&pointX<right&&pointY<roof){
     if(g.y>=metroRoof-.12)camera.position.y=Math.max(camera.position.y,y+1.02+(roof-y-1.02)/f)
     else if(g.x<c.x)camera.position.x=Math.min(camera.position.x,x+(left-x)/f)
     else camera.position.x=Math.max(camera.position.x,x+(right-x)/f)
    }
   }
  }
  if(!touring)sightline(g,x,camera.position.x,Math.max(.1,g.z+camera.position.z))
  const aim=g.route.map(g.z,center(g.z)+lateral*.54+g.x*.46+.12*dir+.39*safe+preview*.85+.18*railLook)
  const boom=camera.position,dx=boom.x,dz=boom.z+g.z
  if(touring||outerTrack||port||g.coast&&(g.route.pavement(g.z).bend||g.route.expansion(g.z,true)?.id==='lantern')){
   // On tight separated bends project the rear station itself, instead of extending
   // the current tangent through the inside guardrail.
   const rearFrame=g.route.map(-boom.z,boom.x)
   boom.x=rearFrame.x;boom.z=rearFrame.z
  }else{
   boom.x=world.x+dx*Math.cos(world.angle)-dz*Math.sin(world.angle)
   boom.z=world.z+dx*Math.sin(world.angle)+dz*Math.cos(world.angle)
  }
  const pursuitPose=touring?tourCameraPose(g,aspect,spring):null
  if(pursuitPose){
   const {eye}=pursuitPose
   camera.position.set(eye.x,eye.y,eye.z)
  }
  // Prevent a close patrol from clipping through the chase camera.
  for(const model of patrols){
   if(!model.visible)continue
   const dx=model.position.x-camera.position.x,dz=model.position.z-camera.position.z,px=rider.position.x-camera.position.x,pz=rider.position.z-camera.position.z
   const f=clamp((dx*px+dz*pz)/Math.max(.01,px*px+pz*pz),0,1)
   if(Math.hypot(dx,dz)<3.4||f>0&&f<.96&&Math.hypot(dx-f*px,dz-f*pz)<.8)model.visible=false
  }
  if(pursuitPose)camera.lookAt(pursuitPose.aim.x,pursuitPose.aim.y,pursuitPose.aim.z)
  else camera.lookAt(aim.x,base+1.29-.16*duck-.19*rooftop-.16*dropLook-.072*speed+(high?.06*g.y:.34*g.y)-.095*slide-.085*hang,aim.z)
  if(loop){
   const p=g.route.map(loop.s,loop.x),blend=ease(Math.min(g.loop,1-g.loop)/.054)
   const cam=g.route.spiral(g.z,g.loop-.065,g.x-4),eye=g.route.map(cam.s,cam.x)
   camera.position.lerp(Vec(eye.x,cam.y+1.54,eye.z),blend)
   const aimLoop=camera.quaternion.clone()
   camera.lookAt(p.x,loop.y+.89,p.z)
   camera.quaternion.slerp(aimLoop,1-blend)
  }
  const bank=damp('bank',dir,13)
  camera.rotateZ(pursuitPose?pursuitPose.roll:spring('roll',clamp((-bank*.253-curve*.15)*(1-slide)-slide*.221*drift,-.26,.26),12))
  camera.aspect=aspect;camera.fov=pursuitPose?pursuitPose.fov:spring('zoom',49+(trainNear?7:0)+Math.min(1.55,speed)*14.3+3.1*rush+slide*2.25+g.impulse*2.8+drive*1.4+flight*1.45+g.pump*6+preload*1.2,12);camera.updateProjectionMatrix()
  wheelLight(g,dt,Math.max(light.dusk,weather.tunnel?.85:0,weather.rain*.72))
  cinematicFX(g,t,weather,road,center,dt)
  const skill=g.skill,aura=skill.active==='shield'
  skillHalo.visible=aura
  if(aura){
   const footPos=rider.position,cap=Math.max(.35,1-.46*duck)
   skillHalo.position.set(footPos.x,footPos.y+.94*cap,footPos.z)
   skillHalo.scale.set(1.02, .91*cap,1.02);shellMat.uniforms.clock.value=g.time;shellMat.uniforms.strength.value=Math.min(1,skill.left*3)
   skillArcs.forEach((a,i)=>{a.rotation.set(.53+i*.52,g.time*(i%2?-.7:.8)+i*1.4,i*Math.PI/3);a.material.opacity=.62+Math.sin(g.time*4+i)*.18})
  }
  skillBurst.visible=skill.fx>0
  if(skillBurst.visible){
   const u=1-skill.fx/(skill.fxType==='block'?.62:.32),base=rider.position
   skillBurst.position.set(base.x,base.y+.36,base.z);skillBurst.scale.setScalar(.6+1.28*u)
   burstRing.rotation.set(Math.PI/2,0,g.time*.9);burstRing.material.opacity=.8*(1-u)
   burstRing.material.color.set(skill.fxType==='dash'?0x6be8ff:0x8dffe7)
   burstPoints.forEach((p,i)=>{const a=i*2.399;p.position.set(Math.cos(a)*(1+.32*u),.16+Math.sin(i*4.13)*.42+u*.75,Math.sin(a)*(1+.32*u));p.rotation.set(a,g.time*3+i,u);p.material.opacity=.9*(1-u)})
  }
  const loot=g.items
  lootFX.visible=loot.fx>0&&!!loot.last
  if(lootFX.visible){
   const u=1-loot.fx/.8
   lootFX.position.copy(rider.position);lootFX.position.y+=.5
   lootMat.color.set(pickupSpecs[loot.last].color);lootMat.opacity=(1-u)*.82
   lootRing.scale.setScalar(.75+2*u);lootRing.position.y=.17*u
   lootShards.forEach((m,i)=>{const a=i*2.399+u*1.6,r=.45+u*(.65+i%3*.12);m.position.set(Math.sin(a)*r,.18+u*.55+Math.sin(i)*.2,Math.cos(a)*r);m.rotation.set(a,u*5,i);m.scale.setScalar(1-u*.7)})
  }
  for(const e of itemNodes.values())if(e.root.position.distanceTo(camera.position)<1.6)e.root.visible=false
  rig.time=g.time;rig.z=g.z;rig.route=g.route
  skyMap.repeat.set(.84,.59);skyMap.offset.set(.08-.04*Math.cos(world.angle)+turn*.051+.012*Math.sin(t*.023),.016)
  const shadeFactor=weather.tunnel?.42:1-weather.rain*.37
  ambient.intensity=1.84-.48*light.dusk-.57*light.night-.14*weather.rain
  ambient.color.set(0xfffaf1).lerp(new T.Color(0x94acff),light.night)
  sunlight.color.set(0xffdfbb).lerp(new T.Color(0xff9d69),light.dusk).lerp(new T.Color(0x90bfff),light.night)
  sunlight.intensity=(2.14-.25*light.dusk-1.17*light.night)*damp('sun',shadeFactor,7)
  sunlight.target.position.set(aim.x,ground,aim.z)
  sunlight.position.set(aim.x+13,ground+22,aim.z+4)
  // A trailing camera may pass through a gate after a clean duck. Hide only the
  // near-camera solid for that frame; restore it on the next draw, never the collider.
  for(const entry of challengeNodes.values()){
   const bounds=entry.root.userData.bounds
   if(!entry.solid.visible||!bounds||bounds.z>g.z+.5)continue
   entry.root.updateMatrixWorld(true)
   const local=entry.root.worldToLocal(camera.position.clone())
   if(Math.abs(local.x)<bounds.w+.6&&Math.abs(local.z)<bounds.depth+1.05&&local.y<bounds.h+.55&&local.y>-.4)entry.solid.visible=false
  }
  if(touring)travel.cameraFrame(camera)
  else cameraSigns(g,camera,rider)
  if(renderer.shadowMap)renderer.shadowMap.enabled=!touring&&quality!=='low'
  renderer.render(scene,camera)
  const mode=g.display?.values.blur
  if(mode&&mode!=='off'&&renderer.copyFramebufferToTexture){
   if(g.v>12&&!g.paused&&!g.pursuit?.caught){
    blur??=makeSpeedBlur(T,renderer)
    blur.draw(canvas.width,canvas.height,clamp((g.v-12)/17,0,1)*(mode==='fast'?.028:.013))
   }
  }else blur?.release()
 }
 return {draw,resize(w,h){renderer.setSize(w,h,false)}}
}
