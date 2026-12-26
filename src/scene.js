import {buildWorld} from './world.js'
import {clamp,edge} from './ride.js'
export function view(T,canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.04,1300)
 const {skyMap,update}=buildWorld(T,scene)
 scene.add(new T.HemisphereLight(0xfffaf1,0x98afff,1.84))
 const sunlight=new T.DirectionalLight(0xffecd8,2.14);sunlight.position.set(5,7,3);scene.add(sunlight)
 const group=parent=>{const g=new T.Group();parent.add(g);return g}
 const rider=group(scene),body=group(rider),head=group(body),deck=group(rider)
 const navy=0x181d3c,shadow=0x24213d,hair=0x292442,skin=0xffac85,red=0xff4026,bright=0xff713c,cream=0xfff4cf,teal=0x12d4c8
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,12,8),mats={}
 function part(parent,geo,c,x,y,z,w,h,d){
  const material=mats[c]??=new T.MeshLambertMaterial({color:c,flatShading:true})
  const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
 }
 const oval=(p,c,...a)=>part(p,ball,c,...a),box=(p,c,...a)=>part(p,cube,c,...a)
 const tube=(p,c,x,y,z,a,b,h)=>part(p,new T.CylinderGeometry(a,b,h,12),c,x,y,z,1,1,1)
 const torso=tube(body,red,0,.29,0,.273,.233,.48);torso.scale.z=.74
 oval(body,red,0,.10,0,.57,.29,.4)
 oval(body,bright,0,.49,0,.57,.27,.42)
 tube(body,navy,0,.008,0,.244,.235,.081).scale.z=.78
 tube(body,cream,0,.052,0,.25,.252,.031).scale.z=.78
 oval(body,navy,0,-.06,0,.47,.26,.37)
 oval(body,skin,0,.6,0,.19,.24,.18)
 // White embroidered sunrise with two swells on the back.
 oval(body,cream,0,.341,.201,.193,.193,.024)
 for(let i=0;i<2;i++)for(let j=-5;j<=5;j++){
  box(body,i?cream:red,j*.022,.267-i*.036+.013*Math.sin(j*.79),.217,.026,.032,.018)
 }
 head.position.set(0,.82,0)
 oval(head,skin,0,-.015,-.045,.434,.44,.39)
 oval(head,hair,0,.063,.01,.526,.51,.514)
 for(let r of [-1,1]){
  oval(head,navy,r*.083,-.048,-.224,.038,.065,.024)
  oval(head,cream,r*.083,-.038,-.239,.012,.018,.007)
  oval(head,shadow,r*.209,-.048,-.057,.09,.36,.13).rotation.x=.4
  oval(head,navy,r*.238,0,-.01,.096,.239,.205)
  oval(head,bright,r*.265,0,-.01,.088,.186,.172)
  oval(head,cream,r*.299,0,-.01,.035,.112,.105)
 }
 for(let i=-3;i<=3;i++){
  let x=i*.058
  oval(head,i%2?hair:0x342c50,x,-.005,.149-i*i*.008,.155,.405,.19).rotation.x=-.24
  oval(head,0x554064,x,.148,.199-i*i*.009,.077,.034,.052)
 }
 oval(head,red,0,.258,.127,.18,.138,.15)
 const pony=group(head);pony.position.set(0,.246,.166)
 for(let j=-1;j<=1;j++){
  const lock=oval(pony,j?hair:0x392954,j*.058,-.114,.203,.13,.218,.54)
  lock.rotation.x=.59;lock.rotation.y=j*.28
 }
 const scarf=group(body);scarf.position.set(-.2,.48,.175)
 for(let i=0;i<2;i++)box(scarf,i?cream:0xffba21,-i*.047,-i*.06,.247,.094,.023,.54-i*.11).rotation.y=-.23-i*.19
 deck.position.y=.126
 for(let j=-1;j<=1;j+=2){
  if(j<0){
   box(deck,0xffb137,0,0,0,.282,.052,1.02)
   box(deck,navy,0,.027,0,.284,.018,1.025)
   box(deck,teal,0,-.029,0,.235,.013,.69)
  }
  box(deck,navy,0,.047,.558*j,.28,.052,.117).rotation.x=-j*.43
  box(deck,0x899ba5,0,-.055,j*.389,.3,.048,.068)
  for(let r of [-1,1]){
   const wheel=tube(deck,0xffb632,r*.147,-.063,j*.389,.063,.063,.076)
   wheel.rotation.z=Math.PI/2
   oval(deck,shadow,r*.187,-.062,j*.389,.017,.064,.064)
  }
 }
 const Vec=(...a)=>new T.Vector3(...a),up=Vec(0,1,0)
 function link(obj,a,b){
  obj.position.copy(a).lerp(b,.5)
  const d=b.clone().sub(a);obj.scale.y=d.length()+.022
  obj.quaternion.setFromUnitVectors(up,d.normalize())
 }
 const sides=[-1,1].map(r=>{
  let foot=group(rider)
  oval(foot,navy,0,0,0,.32,.146,.171)
  box(foot,cream,0,-.046,0,.316,.051,.176)
  box(foot,bright,0,.019,.084,.153,.044,.018)
  return {r,foot,thigh:tube(rider,navy,0,0,0,.114,.153,1),knee:oval(rider,skin,0,0,0,.159,.178,.164),
   calf:tube(rider,skin,0,0,0,.061,.084,1),sock:tube(rider,cream,0,0,0,.075,.081,1),
   stripe:tube(rider,red,0,0,0,.08,.084,1),upper:tube(rider,red,0,0,0,.103,.125,1),
   elbow:oval(rider,red,0,0,0,.205,.212,.21),arm:tube(rider,bright,0,0,0,.076,.107,1),
   glove:oval(rider,navy,0,0,0,.149,.178,.149),cuff:tube(rider,cream,0,0,0,.084,.096,1)}
 })
 const shade=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x18203a,transparent:true,opacity:.47,depthWrite:false}))
 shade.rotation.x=-Math.PI/2-.115;scene.add(shade)
 const sparks=[]
 for(let i=0;i<22;i++)sparks.push(box(scene,i%2?0xffb426:0xffeda1,0,0,0,.029,.032,.19))
 const marker=group(scene)
 for(let i of [-1,1]){
  box(marker,0xffdb33,i*.16,0,0,.42,.095,.106).rotation.z=i*.57
 }
 function draw(g,t){
  const {center,road,floor}=g.route
  update(g.route,g.z)
  const a=g.action,speed=g.v/20,dir=g.vx/8,slide=Math.min(1,g.slide*4),gr=g.grind
  const phase=a?clamp(a.t/a.duration,0,1):0,arc=Math.sin(phase*Math.PI),spin=a?.type==='spin',grab=a?.type==='grab',flip=['flip','heel'].includes(a?.type)
  const bend=clamp(.16*speed+Math.min(g.charge,.42)+g.land*1.23+slide*.34+arc*.2,0,.54)
  const push=!g.air&&!gr&&g.keys.has('w')&&g.v<14?Math.sin(g.time*10):0
  const tilt=gr?.type==='wall'?1:0
  const turn=Math.atan2(center(g.z+2)-center(g.z-2),4)
  const yaw=-turn-.26*dir+.81*slide+(gr?.type==='rail'?.42:0)
  const x=center(g.z)+g.x,ground=floor(g.z),y=ground+g.y
  const wipe=g.fail?clamp((.93-g.fail)*5,0,1):0
  rider.position.set(x,y+.028+wipe*.15,-g.z)
  rider.rotation.order='YXZ'
  rider.rotation.set(-.11+arc*.16+wipe*1.39,yaw+(spin?phase*Math.PI*(a.q?3:1):0),-dir*.135+tilt*.77+wipe*.55)
  deck.rotation.z=flip?phase*Math.PI*2*(a.type==='flip'?1:-1):0
  deck.rotation.x=(grab?.47:.23)*arc
  deck.rotation.y=wipe*1.8
  body.position.set(-.035+bend*.23,1.02-bend*.63+.016*Math.sin(t*4),.065)
  body.rotation.set(-.165-bend*.57,-.72+slide*.23,-.11-dir*.21+slide*.32)
  pony.rotation.x=-speed*.58+.13*Math.sin(t*11);pony.rotation.y=.24*Math.sin(t*8)+dir*.5
  head.rotation.set(.09+bend*.34,.57-dir*.36,.08)
  scarf.rotation.x=.19+.22*Math.sin(t*13)
  for(const l of sides){
   const r=l.r,back=r===1,foot=l.foot
   const heel=Vec(.018+r*.063+(back?Math.abs(push)*.29:0),.26+(back?Math.max(0,push)*.18:0)+arc*(flip?.19:.056)-arc*r*.083,r*.324+(back?push*.42:0))
   foot.position.copy(heel);foot.rotation.y=back?-.23:.61
   const hip=body.position.clone().add(Vec(r*.084,-.052,r*.112))
   const knee=hip.clone().lerp(heel,.47).add(Vec(.126+bend*.41+arc*.07,.037,r*(.065+bend*.19)))
   link(l.thigh,hip,knee);l.knee.position.copy(knee);link(l.calf,knee,heel)
   link(l.sock,heel,knee.clone().lerp(heel,.45))
   link(l.stripe,knee.clone().lerp(heel,.51),knee.clone().lerp(heel,.59))
   const shoulder=Vec(r*.231,.48,0).applyEuler(body.rotation).add(body.position)
   let hand=shoulder.clone().add(Vec(r*(.32+arc*.31+(gr?.28:0)), -.54+arc*.31+(gr?.34:0),r*.29+push*.17))
   if(grab&&!back)hand.lerp(Vec(-.13,.17,-.22),arc)
   if(slide&&back)hand.lerp(Vec(.68,.052,.12),slide)
   const elbow=shoulder.clone().lerp(hand,.47).add(Vec(r*.096,.012,.13))
   l.elbow.position.copy(elbow);l.glove.position.copy(hand)
   link(l.upper,shoulder,elbow);link(l.arm,elbow,hand);link(l.cuff,hand,hand.clone().lerp(elbow,.19))
  }
  shade.rotation.x=-Math.PI/2+Math.atan((road(g.z+1)-road(g.z-1))*.5)
  shade.position.set(x-.14,ground+.059,-g.z+.06);shade.scale.set(.48,.95,1);shade.material.opacity=.46/(1+g.y*.34)
  sparks.forEach((s,i)=>{
   s.visible=!!(gr||slide||g.land>.08)
   if(!s.visible)return
   let u=(i*.37+t*2.5)%1
   s.position.set(x+Math.sin(i*3.78)*u*.55,y+.13+u*(1-u)*((i%4)*.28),-g.z+.16+u*1.96)
   s.rotation.y=Math.cos(i)*.45
  })
  let next=g.spots[g.idx];marker.visible=!!next&&next.z-g.z<46&&next.z-g.z>4&&!gr
  if(marker.visible)marker.position.set(center(next.z)+next.x,floor(next.z)+1.54+.22*Math.sin(t*5),-next.z)
  const aspect=canvas.width/canvas.height
  const back=4.54+speed*.51+Math.max(0,1.46-aspect)*1.97
  const rise=g.z<edge?2.8:Math.max(0,2.8-(g.z-edge)*.39)
  const base=road(g.z)+Math.max(rise,(g.z<edge?2.8:0)+g.y*.73)
  const aimX=center(g.z+9)+g.x*.54
  camera.position.set(center(g.z)-Math.sin(turn)*back+g.x*.84+.28,base+2.15+speed*.64+g.land*.25,-g.z+Math.cos(turn)*back)
  camera.lookAt(aimX,base-1.16-speed*.37,-g.z-9)
  camera.rotateZ(-dir*.056+slide*.039)
  camera.aspect=aspect;camera.fov=51+speed*9+g.flash*5;camera.updateProjectionMatrix()
  skyMap.repeat.set(.72,.89);skyMap.offset.set(.14+turn*.22,.108)
  renderer.render(scene,camera)
 }
 return {draw,resize(w,h){renderer.setSize(w,h,false)}}
}
