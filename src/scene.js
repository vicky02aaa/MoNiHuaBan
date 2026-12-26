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
 const Vec=(...a)=>new T.Vector3(...a),up=Vec(0,1,0)
 // Cross sections are [height, lateral radius, depth radius, back offset, side offset].
 function loft(parent,color,rows,slices=16){
  const verts=[],indices=[]
  rows.forEach(([y,w,d,z=0,x=0],j)=>{
   for(let i=0;i<slices;i++){
    const a=i*Math.PI*2/slices
    verts.push(x+w*Math.sin(a),y,z+d*Math.cos(a))
    const k=j*slices+i,l=j*slices+(i+1)%slices
    if(j)indices.push(k-slices,l-slices,k,k,l-slices,l)
   }
  })
  let base=(rows.length-1)*slices
  for(let i=1;i<slices-1;i++)indices.push(0,i+1,i,base,base+i,base+i+1)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals()
  return part(parent,geo,color,0,0,0,1,1,1)
 }
 const snow=0xfff6eb,blue=0x1868b6,orange=0xff5526,yellow=0xffc83c
 // Weighted lumbar / upper spine joint for the loose windbreaker.
 const jacket=loft(body,orange,[[-.035,.181,.142],[.01,.224,.177],[.054,.244,.188],[.085,.232,.176],[.115,.245,.17],[.23,.203,.144],[.34,.229,.166,-.016],[.409,.255,.147],[.457,.247,.132],[.51,.139,.1]])
 const geo=jacket.geometry,weights=[],joints=[]
 for(let i=0;i<geo.attributes.position.count;i++){
  const f=clamp((geo.attributes.position.getY(i)-.06)/.33,0,1)
  weights.push(1-f,f,0,0);joints.push(0,1,0,0)
 }
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 const coat=new T.SkinnedMesh(geo,jacket.material),pelvis=new T.Bone(),spine=new T.Bone()
 body.remove(jacket);body.add(coat);coat.add(pelvis);pelvis.add(spine);spine.position.y=.21
 coat.bind(new T.Skeleton([pelvis,spine]));coat.frustumCulled=false
 const band=(obj,col,y,w,d,h)=>loft(obj,col,[[y,w,d],[y+h,w,d]])
 band(body,navy,-.061,.202,.149,.063);band(body,snow,-.042,.204,.151,.015)
 loft(body,navy,[[-.161,.215,.157,.014],[-.09,.224,.168,.015],[.012,.175,.136]])
 const upper=group(spine);upper.position.y=-.21;upper.add(head)
 loft(upper,snow,[[.375,.248,.16],[.411,.273,.161],[.467,.24,.14],[.512,.139,.11]])
 loft(upper,skin,[[.47,.082,.08],[.635,.071,.074]])
 const hood=loft(upper,red,[[.296,.06,.039,.168],[.34,.17,.071,.144],[.431,.228,.091,.106],[.506,.18,.165,.066],[.55,.146,.147,.043]])
 band(upper,navy,.512,.164,.164,.031)
 const crest=group(upper);crest.position.set(0,.23,.16)
 oval(crest,navy,0,0,0,.243,.202,.042)
 oval(crest,snow,0,.004,.014,.218,.177,.026)
 oval(crest,orange,.014,.019,.027,.098,.098,.008)
 for(let j=-4;j<=4;j++)box(crest,blue,j*.019,-.022+.012*Math.sin(.7*j),.035,.021,.033,.006)
 head.position.set(0,.736,-.018)
 loft(head,0xffc39f,[[-.179,.034,.039,-.088],[-.139,.102,.108,-.048],[-.05,.154,.154,-.029],[.048,.168,.156,-.019],[.161,.109,.125],[.191,.02,.032]],24)
 loft(head,hair,[[-.151,.132,.107,.063],[-.096,.176,.146,.058],[.024,.199,.188,.024],[.12,.187,.191],[.194,.126,.133],[.226,.042,.057]],24)
 const windLocks=[]
 for(let i=-6;i<=6;i++){
  const angle=i*.313,a=group(head)
  a.rotation.y=angle
  const len=.202+.044*Math.cos(i*3)
  const lock=loft(a,i%3===0?0x20203b:0x302747,[[-len,.004,.006,.195],[-.126,.043,.033,.159],[-.01,.064,.045,.164],[.106,.073,.053,.125],[.195,.047,.032,.048]],9)
  windLocks.push(lock)
  oval(a,0x62537e,0,.072,.201,.046,.017,.011)
 }
 for(const r of [-1,1]){
  oval(head,navy,r*.069,-.045,-.168,.06,.074,.021)
  oval(head,0x24859c,r*.069,-.052,-.18,.036,.042,.009)
  oval(head,snow,r*.063,-.035,-.187,.018,.019,.006)
  oval(head,0xff8a7d,r*.098,-.088,-.139,.051,.014,.015)
  box(head,hair,r*.069,-.01,-.174,.072,.009,.009).rotation.z=.12*r
  oval(head,navy,r*.178,-.043,-.018,.084,.156,.143)
  oval(head,cream,r*.206,-.043,-.018,.065,.129,.122)
  oval(head,orange,r*.232,-.043,-.018,.028,.082,.08)
  oval(head,yellow,r*.249,-.043,-.018,.013,.043,.04)
  const bang=loft(head,hair,[[-.067,.005,.002,-.183,.13*r],[.029,.074,.027,-.172,.09*r],[.137,.079,.032,-.111,.067*r]])
 }
 oval(head,0xb13d42,0,-.123,-.16,.043,.008,.014)
 // Rolled sports visor and a tied, layered ponytail.
 band(head,cream,.084,.208,.211,.043)
 band(head,blue,.092,.21,.213,.012)
 oval(head,cream,0,.09,-.174,.398,.03,.31)
 const pony=group(head);pony.position.set(.005,.149,.163)
 oval(pony,yellow,0,.026,.036,.148,.131,.16)
 const tails=[]
 for(let i=-3;i<=3;i++){
  const l=.51+.07*Math.cos(i*2),r=i/3
  const strand=loft(pony,[0x221e39,0x403055,0x312344][(i+3)%3],[[-l,.004,.005,.38,.14*r],[-.35,.042,.04,.307,.113*r],[-.175,.071,.058,.256,.092*r],[-.03,.075,.072,.18,.065*r],[.07,.057,.08,.112,.039*r],[.079,.031,.032,.039]],10)
  strand.geometry.translate(0,-.075,-.067);strand.position.set(0,.075,.067);tails.push(strand)
 }
 const scarf=group(upper);scarf.position.set(-.193,.48,.15)
 for(let i=0;i<2;i++)loft(scarf,i?snow:yellow,[[-.47+i*.09,.021,.006,.172,-.134-i*.083],[-.32,.039,.009,.094,-.16-i*.032],[-.14,.032,.006,.062,-.074],[0,.034,.01,0]])
 deck.position.y=.106
 function deckProfile(c,y,thick,w){
  const b=loft(deck,c,[[-.553,.013,thick,.066],[-.535,.086,thick,.061],[-.47,.134,thick,.029],[-.37,.142,thick],[.37,.142,thick],[.47,.134,thick,.029],[.535,.086,thick,.061],[.553,.013,thick,.066]],20)
  b.position.y=y;b.rotation.x=-Math.PI/2;b.scale.x=w
 }
 deckProfile(yellow,0,.026,1);deckProfile(navy,.014,.019,.985);deckProfile(blue,-.016,.016,.99)
 const wheels=[]
 for(let j of [-1,1]){
  box(deck,navy,0,-.022,j*.335,.106,.033,.103)
  box(deck,0xb1bfd6,0,-.057,j*.335,.308,.034,.046)
  for(let r of [-1,1]){
   const wheel=tube(deck,cream,r*.143,-.057,j*.335,.052,.052,.063)
   wheel.rotation.z=Math.PI/2;wheels.push(wheel)
   oval(deck,orange,r*.177,-.057,j*.335,.014,.072,.072)
   oval(deck,navy,r*.182,-.057,j*.335,.014,.032,.032)
   oval(deck,0xabbaca,r*.056,.032,j*.338,.017,.007,.017)
  }
 }
 function link(obj,a,b){
  obj.position.copy(a).lerp(b,.5)
  const d=b.clone().sub(a);obj.scale.y=d.length()+.009
  obj.quaternion.setFromUnitVectors(up,d.normalize())
 }
 const sides=[-1,1].map(r=>{
  const foot=group(rider)
  loft(foot,cream,[[-.06,.143,.072],[-.044,.161,.079],[-.016,.159,.078]])
  loft(foot,navy,[[-.019,.16,.078],[.026,.15,.075,0,-.008],[.048,.101,.068,0,-.033],[.097,.074,.071,0,-.048]])
  for(let z of [-.075,.075])box(foot,snow,.027,.01,z,.139,.023,.013).rotation.z=.21
  for(let j=0;j<3;j++)box(foot,orange,.036*j,.063-.009*j,0,.015,.009,.096)
  const segment=(col,rows)=>loft(rider,col,rows.map(([y,w])=>[y,w,w*.93]),12)
  const thigh=segment(navy,[[-.54,.104],[-.39,.126],[-.21,.119],[.12,.108],[.27,.122],[.38,.106],[.51,.086]])
  const calf=segment(0x2a345b,[[-.55,.081],[-.31,.09],[-.1,.089],[.31,.066],[.52,.061]])
  const upperArm=segment(snow,[[-.55,.067],[-.37,.107],[.18,.094],[.37,.109],[.54,.084]])
  const arm=segment(orange,[[-.55,.089],[-.31,.101],[.22,.089],[.39,.094],[.55,.058]])
  return {r,foot,thigh,knee:oval(rider,navy,0,0,0,.175,.171,.171),calf,sock:tube(rider,cream,0,0,0,.058,.074,1),stripe:tube(rider,red,0,0,0,.073,.077,1),
   upper:upperArm,elbow:oval(rider,blue,0,0,0,.181,.19,.171),arm,glove:oval(rider,navy,0,0,0,.116,.161,.116),cuff:tube(rider,navy,0,0,0,.061,.073,1)}
 })
 // Cel ramps with warm rim and cool shade.
 for(const m of Object.values(mats)){
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
    float key = dot(normalize(normal),normalize(mat3(viewMatrix)*vec3(.5,.75,.4)));
    float rim = 1.-smoothstep(.08,.32,abs(normal.z));
    vec3 shade=mix(vec3(.43,.48,.68),vec3(.92,.91,.93),smoothstep(-.04,.04,key));
    outgoingLight=diffuseColor.rgb*(shade+.2*smoothstep(.62,.65,key)) + vec3(.14,.09,.046)*rim*max(0.,key);
    #include <opaque_fragment>`)
  }
 }
 const cameraRig={time:0,route:null,x:0,h:0,yaw:0,roll:0,zoom:0,sun:1}
 const shade=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x18203a,transparent:true,opacity:.47,depthWrite:false}))
 shade.rotation.x=-Math.PI/2-.115;scene.add(shade)
 const sparks=[]
 for(let i=0;i<22;i++)sparks.push(box(scene,i%2?0xffb426:0xffeda1,0,0,0,.029,.032,.19))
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
 function draw(g,t){
  const {center,road,floor}=g.route
  update(g.route,g.z)
  const a=g.action,speed=g.v/20,dir=g.lean,slide=Math.min(1,g.slide*5,(.9-g.slide)*7),gr=g.grind
  const phase=a?clamp(a.t/a.duration,0,1):0,arc=Math.sin(phase*Math.PI),spin=a?.type==='spin',grab=a?.type==='grab',flip=['flip','heel'].includes(a?.type)
  const bend=clamp(.10+.14*speed+Math.min(g.charge,.32)+g.land*.91+slide*.22+arc*.25+g.brake*.1,0,.58)
  const push=g.kick?Math.sin(g.kick*6.283)*clamp((19-g.v)/6,0,1):0
  const tilt=gr?.type==='wall'?1:0
  const turn=Math.atan2(center(g.z+2)-center(g.z-2),4)
  const yaw=-turn-g.turn+1.04*slide+(gr?.type==='rail'?.42:0)
  const x=center(g.z)+g.x,ground=floor(g.z),y=ground+g.y
  const wipe=g.fail?clamp((.93-g.fail)*5,0,1):0
  rider.position.set(x,y+.028+wipe*.15,-g.z)
  rider.rotation.order='YXZ'
  const spinAngle=spin?phase*phase*(3-2*phase)*Math.PI*(a.q?4:2):0
  const slope=Math.atan((road(g.z+1)-road(g.z-1))*.5)
  rider.rotation.set(slope+arc*.1+wipe*1.39,yaw+spinAngle,-dir*.105+tilt*.55+wipe*.55)
  deck.rotation.z=flip?phase*Math.PI*2*(a.type==='flip'?1:-1):0
  deck.rotation.x=(grab?.34:.12)*arc+g.pop*1.9-Math.min(.095,g.charge*.24)
  deck.rotation.y=wipe*1.8
  body.position.set(-.08+dir*.14,1.006-bend*.48+.014*Math.sin(t*4)-Math.abs(push)*.046,.023+g.brake*.115)
  body.rotation.set(-.16-bend*.72,-.77+slide*.53,-.07-dir*.32+slide*.46)
  spine.rotation.set(-bend*.26,-dir*.14+push*.11,dir*.09)
  tails.forEach((l,i)=>{l.rotation.x=-.09-speed*.51+Math.sin(t*8+i*.41)*.115+arc*.33;l.rotation.y=.36+dir*.6+.16*Math.cos(t*6+i*.61)})
  windLocks.forEach((l,i)=>l.rotation.x=-.04-speed*.17+.047*Math.sin(t*8+i))
  for(const wheel of wheels)wheel.rotation.y=g.z/.052
  pony.rotation.y=.13*Math.sin(t*8)+dir*.36
  head.rotation.set(.09+bend*.34,.57-dir*.36,.08)
  scarf.rotation.x=-.42-speed*.56+.19*Math.sin(t*12)
  for(const l of sides){
   const r=l.r,back=r===1,foot=l.foot
   const heel=Vec(.012+r*.04+(back?Math.abs(push)*.205:0),.2+(back?Math.max(0,-push)*.125-Math.max(0,push)*.094:0)+arc*(flip?.19:.045)-r*.266*Math.sin(deck.rotation.x),r*.279+(back?push*.214:0))
   foot.position.copy(heel);foot.rotation.set(deck.rotation.x,back?-.21:.84,0)
   const hip=body.position.clone().add(Vec(r*.084,-.052,r*.112))
   const axis=heel.clone().sub(hip),pole=Vec(.78,0,r*.58)
   const reach=Math.sqrt(Math.max(.003,.395**2-axis.lengthSq()*.25))
   axis.normalize();pole.addScaledVector(axis,-pole.dot(axis)).normalize()
   const knee=hip.clone().lerp(heel,.5).addScaledVector(pole,reach)
   link(l.thigh,hip,knee);l.knee.position.copy(knee);link(l.calf,knee,heel)
   link(l.sock,heel,knee.clone().lerp(heel,.45))
   link(l.stripe,knee.clone().lerp(heel,.51),knee.clone().lerp(heel,.59))
   const shoulder=Vec(r*.231,.48,0).applyEuler(body.rotation).add(body.position)
   let hand=shoulder.clone().add(Vec(r*(.215+arc*.31+(gr?.28:0)+Math.abs(dir)*.21), -.51+arc*.31+(gr?.34:0)+dir*r*.27,r*.29+push*.17+.15*speed))
   if(grab&&!back)hand.lerp(Vec(-.13,.17,-.22),arc)
   if(slide&&back)hand.lerp(Vec(.68,.052,.12),slide)
   const elbow=shoulder.clone().lerp(hand,.47).add(Vec(r*.121,-.084,.176))
   l.elbow.position.copy(elbow);l.glove.position.copy(hand)
   link(l.upper,shoulder,elbow);link(l.arm,elbow,hand);link(l.cuff,hand,hand.clone().lerp(elbow,.19))
  }
  shade.rotation.x=-Math.PI/2+Math.atan((road(g.z+1)-road(g.z-1))*.5)
  shade.position.set(x-.14,ground+.059,-g.z+.06);shade.scale.set(.48,.95,1);shade.material.opacity=.46/(1+g.y*.34)
  sparks.forEach((s,i)=>{
   s.visible=!!(gr||slide||g.land>.08||g.scrape)
   if(!s.visible)return
   let u=(i*.37+t*2.5)%1
   s.position.set(x+Math.sin(i*3.78)*u*.55,y+.13+u*(1-u)*((i%4)*.28),-g.z+.16+u*1.96)
   s.rotation.y=Math.cos(i)*.45
  })
  if(g.brake>.36||slide||g.scrape){
   if(!g.air&&!gr&&g.v>1&&Math.abs(markAt-g.z)>.19){
    markAt=g.z
    const m=marks.shift()
    m.position.set(x,ground+.03,-g.z);m.rotation.set(slope,yaw,0,'YXZ')
    m.visible=true;m.userData.birth=t;marks.push(m)
   }
  }
  for(const m of marks)if(t-m.userData.birth>1.25||m.userData.birth>t)m.visible=false
  let next=g.spots[g.idx];marker.visible=!!next&&next.z-g.z<46&&next.z-g.z>4&&!gr
  if(marker.visible)marker.position.set(center(next.z)+next.x,floor(next.z)+1.54+.22*Math.sin(t*5),-next.z)
  const aspect=canvas.width/canvas.height
  const rig=cameraRig,dt=rig.route!==g.route||Math.abs(rig.z-g.z)>6?2:Math.max(0,Math.min(.1,g.time-rig.time))
  const damp=(field,value,hz)=>rig[field]+=(value-rig[field])*(1-Math.exp(-hz*dt))
  const lateral=damp('x',g.x-.22*g.lean,7.7)
  const yawCam=damp('yaw',turn+g.turn*.29,8.4)
  const back=4.05+speed*.54+Math.max(0,1.46-aspect)*1.95
  const base=road(g.z)+damp('h',(g.z<edge?2.8:0)+g.y*.63,10)
  const shock=.106*Math.sin(g.land*31)*g.land/.32
  camera.position.set(center(g.z)-Math.sin(yawCam)*back+lateral+.29,base+1.86+speed*.38+shock,-g.z+Math.cos(yawCam)*back)
  camera.lookAt(center(g.z+9)+lateral*.8+g.turn*1.7,base-.83-speed*.43,-g.z-9)
  camera.rotateZ(damp('roll',-dir*.09+slide*.045,9))
  camera.aspect=aspect;camera.fov=damp('zoom',47+speed*17+slide*2,6);camera.updateProjectionMatrix()
  rig.time=g.time;rig.z=g.z;rig.route=g.route
  skyMap.repeat.set(.72,.89);skyMap.offset.set(.14+turn*.22,.108)
  const shadeFactor=g.route.landmark(g.z)==='tunnel'?.36:1
  sunlight.intensity=2.14*damp('sun',shadeFactor,7)
  renderer.render(scene,camera)
 }
 return {draw,resize(w,h){renderer.setSize(w,h,false)}}
}
