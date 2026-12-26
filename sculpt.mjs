import * as T from './Resources/three.module.min.js'
import {clamp} from './src/ride.js'
export function sculpt(){
 const scene=new T.Scene(),group=parent=>{const g=new T.Group();parent.add(g);return g}
 const rider=group(scene),body=group(rider)
 const joint=(p,name)=>{const b=new T.Bone();b.name=name;p.add(b);return b}
 const head=joint(body,'Head'),deck=joint(rider,'Skateboard')
 const navy=0x181d3c,shadow=0x24213d,hair=0x191939,skin=0xffac85,red=0x101f48,bright=0xff6831,cream=0xfff4cf,teal=0x12d4c8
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
 const jacket=loft(body,orange,[[-.035,.181,.142],[.01,.224,.177],[.054,.244,.188],[.085,.232,.176],[.115,.245,.17],[.23,.203,.144],[.34,.229,.166,-.016],[.409,.255,.147],[.457,.247,.132],[.51,.139,.1]])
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
 const hood=loft(upper,red,[[.296,.06,.039,.168],[.34,.17,.071,.144],[.431,.228,.091,.106],[.506,.18,.165,.066],[.55,.146,.147,.043]])
 band(upper,navy,.512,.164,.164,.031)
 for(const r of [-1,1]){
  for(let j=0;j<10;j++)box(upper,snow,r*(.166+.002*j),.107+.021*j,.097,.009,.014,.014)
  oval(upper,yellow,r*.089,.49,-.112,.031,.031,.018)
 }
 const crest=group(upper);crest.position.set(.017,.196,.205)
 loft(crest,navy,[[-.129,.146,.04],[-.084,.181,.065],[.075,.176,.068],[.121,.14,.044]])
 band(crest,0xff6329,.069,.178,.07,.016)
 for(let i=-3;i<=3;i++)box(crest,cream,i*.026,-.094,.06,.012,.006,.007)
 box(crest,yellow,.147,.053,.055,.019,.059,.014)
 crest.rotation.z=.158
 const badge=group(crest);badge.position.z=.067
 oval(badge,navy,0,0,0,.243,.202,.042)
 oval(badge,snow,0,.004,.014,.218,.177,.026)
 oval(badge,orange,.014,.019,.027,.098,.098,.008)
 for(let j=-4;j<=4;j++)box(badge,blue,j*.019,-.022+.012*Math.sin(.7*j),.035,.021,.033,.006)
 head.position.set(0,.736,-.018)
 const profile=[[-.179,.034,.039,-.088],[-.139,.102,.108,-.048],[-.05,.154,.154,-.029],[.048,.168,.156,-.019],[.161,.109,.125],[.191,.02,.032]]
 loft(head,0xffc39f,profile,48)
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
  decal(0xff927b,r*.093,-.085,0,.034,.009)
  for(let j=0;j<3;j++)decal(navy,r*(.102+j*.005),-.016+j*.005,4,.022,.005,.52*r)
  oval(head,hair,r*.144,-.088,-.115,.042,.224,.056).rotation.x=.25
  oval(head,navy,r*.178,-.043,-.018,.084,.156,.143)
  oval(head,cream,r*.206,-.043,-.018,.065,.129,.122)
  oval(head,orange,r*.232,-.043,-.018,.028,.082,.08)
  oval(head,yellow,r*.249,-.043,-.018,.013,.043,.04)
  const bang=loft(head,hair,[[-.067,.005,.002,-.183,.13*r],[.029,.074,.027,-.172,.09*r],[.137,.079,.032,-.111,.067*r]])
 }
 oval(head,0xf8aa92,0,-.088,-.175,.017,.024,.015)
 for(let i=-4;i<=4;i++)decal(0xb5504f,i*.006,-.121+.00045*i*i,1,.009,.005)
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
  for(let i=0;i<7;i++){
   const a=i*.87
   oval(head,navy,r*.229,-.043+.045*Math.sin(a),-.018+.045*Math.cos(a),.015,.009,.009)
  }
  for(let j=0;j<3;j++)decal(0xff996c,r*(.085+.009*j),-.079-.003*j,1,.004,.012,-.4)
  for(let j=0;j<7;j++)box(crest,0x63739a,.126*r,.052-.014*j,.049,.009,.006,.004)
  const strap=box(upper,navy,r*.133,.359,.163,.046,.312,.038)
  strap.rotation.z=-r*.35
  box(upper,yellow,.183*r,.387,.169,.043,.043,.042)
  for(let j=0;j<5;j++)box(upper,cream,.174*r,.383+.018*j,.175,.023,.006,.006)
 }
 for(let j=-6;j<=6;j++){
  const x=j*.023
  box(upper,blue,x,.017,.178-.95*x*x,.014,.052,.007)
  box(body,cream,x,.104,-.172+.95*x*x,.012,.006,.005)
 }
 for(let i=0;i<14;i++)box(body,blue,0,.126+i*.016,-.158-.013*Math.cos(i*.39),.012,.011,.017)
 // Rolled sports visor and a tied, layered ponytail.
 band(head,0xf65727,.084,.208,.211,.043)
 band(head,blue,.092,.21,.213,.012)
 oval(head,0xf95832,0,.102,-.174,.398,.03,.31)
 for(let j=-7;j<=7;j++){
  const angle=.157*j
  oval(head,cream,Math.sin(angle)*.208,.113,-Math.cos(angle)*.211,.006,.006,.006)
 }
 for(let j=-1;j<=1;j++)box(head,cream,.019*j,.102,-.215,.012,.034,.008).rotation.z=-.41
 const pony=joint(head,'Ponytail');pony.position.set(.005,.149,.163)
 oval(pony,0xf8502d,0,.026,.036,.17,.145,.175)
 for(const r of [-1,1]){
  oval(pony,0xff6230,r*.112,.021,.075,.245,.112,.063).rotation.z=r*.44
  oval(pony,yellow,r*.097,.025,.113,.144,.043,.017).rotation.z=r*.44
 }
 const tails=[]
 for(let i=-3;i<=3;i++){
  const l=.62+.085*Math.cos(i*2),r=i/3
  const strand=loft(pony,[0x221e39,0x403055,0x312344][(i+3)%3],[[-l,.004,.005,.38,.14*r],[-.35,.042,.04,.307,.113*r],[-.175,.071,.058,.256,.092*r],[-.03,.075,.072,.18,.065*r],[.07,.057,.08,.112,.039*r],[.079,.031,.032,.039]],10)
  strand.geometry.translate(0,-.075,-.067);strand.position.set(0,.075,.067);tails.push(strand)
 }
 const scarf=joint(upper,'Ribbon');scarf.position.set(-.193,.48,.15)
 for(let i=0;i<2;i++)loft(scarf,i?yellow:0xff4c24,[[-.47+i*.09,.021,.006,.172,-.134-i*.083],[-.32,.039,.009,.094,-.16-i*.032],[-.14,.032,.006,.062,-.074],[0,.034,.01,0]])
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
  const segment=(col,rows)=>loft(rider,col,rows.map(([y,w])=>[y,w,w*.93]),12)
  const thigh=segment(navy,[[-.54,.104],[-.39,.126],[-.21,.119],[.12,.108],[.27,.122],[.38,.106],[.51,.086]])
  const calf=segment(0x283761,[[-.55,.081],[-.31,.09],[-.1,.089],[.31,.066],[.52,.061]])
  const upperArm=segment(snow,[[-.55,.067],[-.37,.107],[.18,.094],[.37,.109],[.54,.084]])
  const arm=segment(orange,[[-.55,.089],[-.31,.101],[.22,.089],[.39,.094],[.55,.058]])
  return {r,foot,thigh,knee:oval(rider,navy,0,0,0,.175,.171,.171),calf,sock:tube(rider,cream,0,0,0,.058,.074,1),stripe:tube(rider,red,0,0,0,.073,.077,1),
   upper:upperArm,elbow:oval(rider,blue,0,0,0,.181,.19,.171),arm,glove:oval(rider,navy,0,0,0,.116,.161,.116),cuff:tube(rider,navy,0,0,0,.061,.073,1)}
 })

 pelvis.name='Hips';spine.name='Spine';rider.name='Sora';head.name='Head';deck.name='Skateboard';coat.name='Windbreaker'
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
  band(l.calf,0xf75725,.28,.078,.078,.05)
  band(l.upper,blue,-.31,.11,.11,.099)
  band(l.upper,yellow,-.34,.111,.112,.036)
  band(l.thigh,0x454d78,-.04,.123,.126,.09)
  band(l.arm,cream,.138,.094,.096,.084)
  for(let i=0;i<4;i++)box(l.thigh,teal,.104,.12*i-.23,.044,.018,.082,.016)
  for(let j=0;j<4;j++){
   box(l.upper,orange,.04*r,.095*j-.12,.087,.068,.042,.018).rotation.z=.22
   box(l.arm,snow,.055*r,.1*j-.32,.073,.023,.061,.02)
  }
  band(l.calf,cream,.36,.074,.074,.041)
  band(l.thigh,blue,.16,.119,.12,.066)
  box(l.thigh,blue,r*.102,-.21,.03,.06,.31,.161)
  box(l.thigh,orange,r*.135,-.13,.03,.008,.041,.164)
  const hip=Vec(r*.097,.87,r*.107),heel=Vec(.05*r,.2,r*.279),knee=Vec(.192,.542,r*.25)
  l.foot.position.copy(heel);l.foot.rotation.y=r===1?-.21:.84
  link(l.thigh,hip,knee);l.knee.position.copy(knee);link(l.calf,knee,heel)
  link(l.sock,heel,knee.clone().lerp(heel,.45));link(l.stripe,knee.clone().lerp(heel,.51),knee.clone().lerp(heel,.59))
  const shoulder=Vec(.18*r,1.39,.15*r),elbow=Vec(.4*r,1.165,.207*r),hand=Vec(.58*r,.96,.31*r)
  l.elbow.position.copy(elbow);l.glove.position.copy(hand)
  link(l.upper,shoulder,elbow);link(l.arm,elbow,hand);link(l.cuff,hand,hand.clone().lerp(elbow,.19))
 }
 body.position.y=.94;body.rotation.y=-.77;head.rotation.y=.7
 return {rider,body,head,deck,spine,tails,windLocks,wheels,pony,scarf,sides}
}
