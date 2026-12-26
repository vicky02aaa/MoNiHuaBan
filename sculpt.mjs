import * as T from './Resources/three.module.min.js'
import {clamp} from './src/ride.js'
export function sculpt(){
 const scene=new T.Scene(),group=parent=>{const g=new T.Group();parent.add(g);return g}
 const rider=group(scene),body=group(rider)
 const joint=(p,name)=>{const b=new T.Bone();b.name=name;p.add(b);return b}
 const head=joint(body,'Head'),deck=joint(rider,'Skateboard')
 const navy=0x181d3c,shadow=0x24213d,hair=0x231c31,skin=0xffc8af,red=0x101f48,bright=0xff6831,cream=0xfff4cf,teal=0x12d4c8
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,20,14),mats={}
 function part(parent,geo,c,x,y,z,w,h,d){
  const material=mats[c]??=new T.MeshLambertMaterial({color:c,flatShading:true})
  const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
 }
 const oval=(p,c,...a)=>part(p,ball,c,...a),box=(p,c,...a)=>part(p,cube,c,...a)
 const tube=(p,c,x,y,z,a,b,h)=>part(p,new T.CylinderGeometry(a,b,h,12),c,x,y,z,1,1,1)
 const Vec=(...a)=>new T.Vector3(...a),up=Vec(0,1,0)
 // Cross sections are [height, lateral radius, depth radius, back offset, side offset].
 function loft(parent,color,rows,slices=24){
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
 const snow=0xfff6eb,blue=0x12375e,orange=0x126099,yellow=0xffc83c
 // Weighted lumbar / upper spine joint for the loose windbreaker.
 const jacket=loft(body,snow,[[-.035,.181,.142],[.01,.224,.177],[.054,.244,.188],[.085,.232,.176],[.115,.245,.17],[.23,.203,.144],[.34,.229,.166,-.016],[.409,.255,.147],[.457,.247,.132],[.51,.139,.1]])
 const geo=jacket.geometry,weights=[],joints=[]
 for(let i=0;i<geo.attributes.position.count;i++){
  const f=clamp((geo.attributes.position.getY(i)-.06)/.33,0,1)
  weights.push(1-f,f,0,0);joints.push(0,1,0,0)
 }
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 const coat=new T.SkinnedMesh(geo,jacket.material),pelvis=new T.Bone(),spine=new T.Bone()
 body.remove(jacket);rider.add(coat);body.add(pelvis);pelvis.add(spine);spine.position.y=.21
 coat.bind(new T.Skeleton([pelvis,spine]));coat.frustumCulled=false
 const band=(obj,col,y,w,d,h)=>loft(obj,col,[[y,w,d],[y+h,w,d]])
 band(body,navy,-.061,.202,.149,.063);band(body,snow,-.042,.204,.151,.015)
 loft(body,navy,[[-.161,.215,.157,.014],[-.09,.224,.168,.015],[.012,.175,.136]])
 const upper=group(spine);upper.position.y=-.21;upper.add(head)
 loft(upper,snow,[[.375,.248,.16],[.411,.273,.161],[.467,.24,.14],[.512,.139,.11]])
 loft(upper,skin,[[.47,.082,.08],[.635,.071,.074]])
 // Sailor collar, white braid, enamel buttons and a tied school ribbon.
 const marine=0x17254a,crimson=0xd32948
 loft(upper,marine,[[.216,.187,.013,.16],[.31,.205,.022,.147],[.434,.239,.046,.12],[.476,.202,.097,.06],[.515,.114,.131,.012]])
 for(const y of [.235,.261]){
  box(upper,snow,0,y,.176,.353,.009,.006)
  for(const r of [-1,1])box(upper,snow,r*(.171-(y-.235)),y+.083,.176,.009,.17,.006).rotation.z=-r*.095
 }
 for(const r of [-1,1]){
  box(upper,marine,.104*r,.407,-.138,.096,.285,.044).rotation.set(.23,0,-r*.724)
  for(const k of [0,1])box(upper,snow,(.114+.021*k)*r,.405-.016*k,-.164,.009,.268,.006).rotation.set(.23,0,-r*.724)
 }
 const bow=joint(upper,'Bow');bow.position.set(0,.351,-.19)
 for(const r of [-1,1]){
  oval(bow,crimson,.061*r,.004,0,.147,.09,.055).rotation.z=r*.34
  oval(bow,0xff5661,.077*r,.024,-.018,.098,.019,.018).rotation.z=r*.34
  box(bow,crimson,.046*r,-.079,0,.056,.166,.018).rotation.z=r*.34
 }
 oval(bow,0xbb1e40,0,0,-.028,.065,.067,.047)
 for(let j=0;j<3;j++)oval(body,0xdab571,0,.104+.049*j,-.178+j*.01,.018,.018,.012)
 const skirt=group(rider);skirt.name='PleatedSkirt'
 skirt.position.y=.94;skirt.rotation.y=-.77
 band(skirt,marine,-.047,.226,.18,.092)
 for(let j=0;j<24;j++){
  const a=j*Math.PI/12,fold=group(skirt);fold.rotation.y=a
  const panel=loft(fold,j%2?0x273761:0x24345b,[[-.284,.057,.016,.313],[-.17,.047,.017,.26],[-.05,.039,.013,.215],[.014,.033,.012,.196]],8)
  panel.rotation.y=.045
  for(const y of [-.266,-.246])box(fold,0xc6d5f1,0,y,.328+(y+.266)*-.5,.096,.007,.006).rotation.y=.045
 }
 skirt.scale.z=.85
 head.position.set(0,.714,-.018);head.scale.set(.875,.924,.895)
 const profile=[[-.174,.019,.027,-.088],[-.164,.057,.068,-.073],[-.145,.086,.097,-.057],[-.117,.119,.126,-.043],[-.087,.139,.146,-.033],[-.05,.154,.154,-.029],[.048,.168,.156,-.019],[.161,.109,.125],[.191,.02,.032]]
 loft(head,0xffd4bc,profile,64)
 // Bend the eye, lash and cheek meshes along the same facial cross sections.
 function decal(color,x,y,layer,w,h,angle=0){
  const geo=new T.SphereGeometry(.5,16,10)
  geo.scale(w,h,.0016);geo.rotateZ(angle);geo.translate(x,y,0)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   const X=p.getX(i),Y=p.getY(i)
   const j=profile.findIndex(row=>row[0]>=Y)
   const lo=profile[j-1],hi=profile[j]
   const f=(Y-lo[0])/(hi[0]-lo[0])
   const mix=k=>(lo[k]||0)*(1-f)+(hi[k]||0)*f
   p.setZ(i,mix(3)-mix(2)*Math.sqrt(Math.max(.001,1-(X/mix(1))**2))-.0015-layer*.00145+p.getZ(i))
  }
  geo.computeVertexNormals()
  return part(head,geo,color,0,0,0,1,1,1)
 }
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
  decal(snow,r*.067,-.043,0,.088,.067)
  decal(navy,r*.067,-.043,1,.061,.069)
  decal(0x24859c,r*.067,-.047,2,.05,.056)
  decal(0x59dede,r*.067,-.062,3,.038,.02)
  decal(navy,r*.067,-.04,4,.026,.04)
  decal(snow,r*.06,-.029,5,.017,.018)
  decal(snow,r*.079,-.059,5,.008,.008)
  decal(hair,r*.069,-.012,4,.097,.013,.12*r)
  decal(hair,r*.067,.016,1,.074,.008,.16*r)
  for(let j=0;j<7;j++){
   const a=j*.43
   decal(j%2?0x50969b:0x87c7c0,r*(.067+.018*Math.cos(a)),-.049-.014*Math.sin(a),4,.0028,.004,-a)
  }
  decal(0xf69888,r*.093,-.085,0,.034,.009)
  for(let j=0;j<3;j++)decal(navy,r*(.102+j*.005),-.016+j*.005,4,.022,.005,.52*r)
  oval(head,hair,r*.144,-.088,-.115,.042,.224,.056).rotation.x=.25
  oval(head,skin,r*.153,-.064,-.025,.045,.091,.055)
  const bang=loft(head,hair,[[-.067,.005,.002,-.183,.13*r],[.029,.074,.027,-.172,.09*r],[.137,.079,.032,-.111,.067*r]])
 }
 oval(head,0xf8b299,0,-.088,-.179,.012,.012,.008)
 for(let i=-4;i<=4;i++)decal(0xc36763,i*.006,-.121+.00045*i*i,1,.009,.005)
 for(let i=-3;i<=3;i++){
  const x=i*.034
  loft(head,hair,[[.006+.021*Math.cos(i*2),.002,.003,-.204,x-.03],[.067,.025,.019,-.185,x],[.131,.037,.024,-.139,x+.012]])
 }

 // Curved sidelocks and light-catching edges.
 for(const r of [-1,1]){
  for(let j=0;j<3;j++){
   const x=r*(.135+.012*j)
   loft(head,[0x242344,0x453962,0x27213b][j],[[-.24+.026*j,.002,.002,-.096,x+r*.039],[-.125,.018,.023,-.121,x],[.014,.025,.039,-.117,x],[.114,.018,.038,-.086,x*.72]],12)
  }
  for(let j=0;j<3;j++)decal(0xff996c,r*(.085+.009*j),-.079-.003*j,1,.004,.012,-.4)
 }
 const bob=joint(head,'Bob');bob.position.set(0,.028,.006)
 for(let i=-10;i<=10;i++){
  const a=i*.207,g=group(bob);g.rotation.y=a
  const len=.241+.014*Math.sin(i*2.5)-.031*Math.abs(i/10)
  loft(g,[0x322436,0x392b43,0x2a2037,0x372940][(i+12)%4],[
   [-len,.017,.008,.144],[-len+.024,.033,.019,.174],[-.158,.04,.028,.19],[-.047,.045,.031,.192],[.064,.046,.033,.172],[.145,.035,.032,.108],[.193,.018,.017,.012]],12)
  loft(g,0x563a52,[[-.103,.001,.001,.219],[-.045+.009*Math.sin(i),.005,.002,.223],[.025,.002,.002,.213]],8)
  loft(g,i%2?0x402b3c:0x473149,[[-len-.012,.0007,.001,.165,.012],[-.148,.009,.005,.214,-.013],[-.038,.008,.005,.221,-.016],[.074,.002,.003,.189,.008]],8)
 }
 for(const j of [0,1])box(head,0xffb855,.161,.015+j*.024,-.127,.081,.011,.012).rotation.set(0,-.65,.32)
 deck.position.y=.106
 function deckProfile(c,y,thick,w){
  const b=loft(deck,c,[[-.553,.013,thick,.066],[-.535,.086,thick,.061],[-.47,.134,thick,.029],[-.37,.142,thick],[.37,.142,thick],[.47,.134,thick,.029],[.535,.086,thick,.061],[.553,.013,thick,.066]],20)
  b.position.y=y;b.rotation.x=-Math.PI/2;b.scale.x=w
 }
 deckProfile(yellow,0,.026,1);deckProfile(navy,.014,.019,.985);deckProfile(blue,-.016,.016,.99)
 for(let r of [-1,1]){
  for(let j=0;j<8;j++)box(deck,orange,r*.118,.025,-.243+.068*j,.014,.009,.044).rotation.y=.44
  for(let j=0;j<3;j++)box(deck,cream,r*.042,.034,.068*j-.093,.055,.004,.016).rotation.y=-r*.42
  for(let i=0;i<9;i++)oval(deck,yellow,.096*Math.sin(i*.698),-.031,.096*Math.cos(i*.698),.019,.01,.019)
  tube(deck,orange,0,-.053,r*.32,.044,.031,.049)
 }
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
  for(let j=0;j<4;j++)for(let r of [-1,1]){
   box(foot,snow,.026*j,.073-.011*j,0,.009,.009,.098).rotation.y=r*.29
   oval(foot,orange,.026*j,.064-.01*j,r*.046,.018,.009,.018)
  }
  box(foot,orange,-.118,.078,0,.016,.061,.049)
  for(let j=0;j<11;j++)box(foot,navy,-.115+j*.023,-.058,0,.009,.008,.089)
  for(let z of [-.077,.077]){
   box(foot,0xff5e29,-.099,.038,z,.061,.039,.012)
   for(let j=0;j<4;j++)box(foot,teal,.04*j-.02,-.04,z,.016,.014,.012)
  }
  const segment=(col,rows)=>loft(rider,col,rows.map(([y,w])=>[y,w,w*.94]),24)
  const thigh=segment(navy,[[-.54,.104],[-.39,.126],[-.21,.119],[.12,.108],[.27,.122],[.38,.106],[.51,.086]])
  const calf=segment(0x25223d,[[-.55,.081],[-.31,.09],[-.1,.089],[.31,.066],[.52,.061]])
  const upperArm=segment(snow,[[-.55,.067],[-.37,.107],[.18,.094],[.37,.109],[.54,.084]])
  const arm=segment(snow,[[-.55,.089],[-.31,.101],[.22,.089],[.39,.094],[.55,.058]])
  return {r,foot,thigh,knee:oval(rider,navy,0,0,0,.175,.171,.171),calf,sock:tube(rider,cream,0,0,0,.058,.074,1),stripe:tube(rider,red,0,0,0,.073,.077,1),
   upper:upperArm,elbow:oval(rider,blue,0,0,0,.181,.19,.171),arm,glove:oval(rider,navy,0,0,0,.116,.161,.116),cuff:tube(rider,navy,0,0,0,.061,.073,1)}
 })

 pelvis.name='Hips';spine.name='Spine';rider.name='Sora';head.name='Head';deck.name='Skateboard';coat.name='SailorBlouse'
 // Rigid joint groups for the limbs, with blended torso weights.
 for(const l of sides){
  const r=l.r
  for(let i=0;i<4;i++)oval(l.glove,skin,(i-1.5)*.178,-.441,.051,.157,.464-.042*Math.abs(1-i),.27)
  oval(l.glove,skin,-r*.379,-.14,-.254,.234,.416,.3)
  for(const key of ['upper','arm','thigh','calf','glove','foot']){
   const section=l[key],bone=new T.Bone()
   bone.name=(r>0?'R':'L')+'_'+key
   rider.add(bone);bone.add(section);l[key]=bone
  }
  for(const k of ['thigh','calf','arm','upper','cuff','sock','stripe']){
   l[k].scale.x*=.84;l[k].scale.z*=.84
  }
  l.knee.scale.multiplyScalar(.88);l.elbow.scale.multiplyScalar(.85)
  l.foot.scale.set(.93,.96,.92)
  band(l.calf,navy,.28,.078,.078,.05)
  band(l.upper,blue,-.31,.11,.11,.099)
  band(l.upper,snow,-.34,.111,.112,.036)
  band(l.thigh,0x454d78,-.04,.123,.126,.09)
  band(l.arm,cream,.138,.094,.096,.084)
  band(l.arm,marine,.295,.099,.099,.164)
  for(const y of [.318,.37])band(l.arm,snow,y,.101,.101,.024)
  band(l.thigh,0x202442,-.25,.129,.129,.236)
  const hip=Vec(r*.097,.87,r*.107),heel=Vec(.05*r,.2,r*.279),knee=Vec(.192,.542,r*.25)
  l.foot.position.copy(heel);l.foot.rotation.y=r===1?-.21:.84
  link(l.thigh,hip,knee);l.knee.position.copy(knee);link(l.calf,knee,heel)
  link(l.sock,heel,knee.clone().lerp(heel,.45));link(l.stripe,knee.clone().lerp(heel,.51),knee.clone().lerp(heel,.59))
  const shoulder=Vec(.18*r,1.39,.15*r),elbow=Vec(.4*r,1.165,.207*r),hand=Vec(.58*r,.96,.31*r)
  l.elbow.position.copy(elbow);l.glove.position.copy(hand)
  link(l.upper,shoulder,elbow);link(l.arm,elbow,hand);link(l.cuff,hand,hand.clone().lerp(elbow,.19))
 }
 body.scale.set(.86,1,.91);skirt.scale.x=.89;body.position.y=.94;body.rotation.y=-.77;head.rotation.y=.7
 return {rider,body,head,deck,spine,skirt,windLocks,wheels,bob,bow,sides}
}
