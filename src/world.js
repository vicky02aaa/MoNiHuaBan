import {clamp,blockSize,mixSeed,metroRoof,metro,metroLaunchZones,localTrain} from './ride.js'
// World coordinates use negative Z for downhill travel. Static geometry is baked into street blocks.
export function buildWorld(T,scene){
 const prior=new Set(scene.children)
 let seed=137
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(rnd()*a.length)]
 const C=c=>new T.Color(c)
 scene.fog=new T.FogExp2(0xf6dace,.0062)
 const sky=document.createElement('canvas');sky.width=2560;sky.height=1280
 // The panorama is decoded before the first render. Layer the far coastline into the haze.
 const p=sky.getContext('2d')
 if(globalThis.coastSky){
  p.drawImage(globalThis.coastSky,0,0,2560,1280)
  for(let k=0;k<3;k++){
   p.beginPath();p.moveTo(0,1280)
   for(let i=0;i<=2560;i+=3){
    const ridge=27*Math.sin(i*.008+k)+14*Math.sin(i*.023+k*3)+6*Math.cos(i*.057)+3*rnd()
    p.lineTo(i,869+39*k+ridge+35*Math.sin(i*.003+k))
   }
   p.lineTo(2560,1280);p.closePath()
   p.fillStyle=['#cb93a255','#9e8fa876','#6a84a1b0'][k];p.fill()
  }
  const haze=p.createLinearGradient(0,916,0,1240)
  haze.addColorStop(0,'#ffdbc100');haze.addColorStop(1,'#f7d2b9')
  p.fillStyle=haze;p.fillRect(0,916,2560,364)
 }
 const skyMap=new T.CanvasTexture(sky);skyMap.colorSpace=T.SRGBColorSpace;scene.background=skyMap
 const plain=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const dusk={value:0},night={value:0}
 const skyLayer=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthTest:false,depthWrite:false,
  uniforms:{dusk,night,sky:{value:skyMap},pan:{value:skyMap.offset}},
  vertexShader:`varying vec2 v;
   void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader:`uniform sampler2D sky;
   uniform float dusk,night;
   uniform vec2 pan;
   varying vec2 v;
   void main(){
    vec2 uv=pan+v*vec2(.84,.59);
    vec3 cloud=texture2D(sky,uv).rgb;
    float h=smoothstep(.18,1.,v.y);
    vec3 sunset=mix(vec3(1.,.26,.062),vec3(.19,.063,.34),h);
    sunset+=vec3(.61,.25,.064)*exp(-18.*length((v-vec2(.69,.57))*vec2(1.7,1.)));
    vec3 deep=mix(vec3(.065,.088,.246),vec3(.004,.008,.049),h);
    vec2 cell=uv*vec2(230.,123.);
    float seed=fract(sin(dot(floor(cell),vec2(17.2,63.4)))*9753.);
    float stars=step(.963,seed)*(1.-smoothstep(.01,.142,length(fract(cell)-.5)));
    vec2 moon=(v-vec2(.72,.78))*vec2(1.78,1.);
    float radius=length(moon);
    vec3 glow=vec3(.57,.85,1.)*(.38*exp(-radius*16.)+1.-smoothstep(.037,.04,radius));
    vec3 evening=sunset*(.45+cloud*.78)+vec3(.16,.045,.034);
    vec3 midnight=deep*(.45+cloud*.77)+glow+stars*h;
    gl_FragColor=vec4(mix(mix(cloud,evening,dusk),midnight,night),1.);
    #include <colorspace_fragment>
   }`
 }))
 skyLayer.frustumCulled=false;skyLayer.renderOrder=-100;scene.add(skyLayer);scene.background=null
 const asphalt=new T.MeshStandardMaterial({color:0x666379,roughness:.96,metalness:0,side:T.DoubleSide})
 asphalt.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 streetP;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   streetP=(modelMatrix*vec4(position,1.)).xyz;`)
  shader.fragmentShader='varying vec3 streetP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 cell=floor(streetP.xz*85.);
   float grain=fract(52.982*fract(dot(cell,vec2(.06711,.005837))));
   float worn=.035*sin(streetP.z*.91+streetP.x*2.);
   diffuseColor.rgb*=.79+worn+.36*mix(grain,.5,smoothstep(5.,29.,distance(streetP,cameraPosition)));`)
 }
 const cache=new Map(),cube=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(.5,0),rod=new T.CylinderGeometry(.5,.5,1,7)
 const m=new T.Matrix4(),t=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),eu=new T.Euler()
 const sun=new T.Vector3(.53,.77,.36).normalize()
 const skyline=new T.Group()
 scene.add(skyline)
 let parkSurface=null,widthWarp=null,paving=[],pos=[],cols=[],target=skyline,center,road
 // Atlas surfaces share one indexed draw per street batch.
 const atlas=new T.Texture(globalThis.detailAtlas)
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;atlas.needsUpdate=true
 const print=new T.MeshBasicMaterial({map:globalThis.detailAtlas?atlas:null,vertexColors:true,side:T.DoubleSide})
 function tint(shader){
  Object.assign(shader.uniforms,{dusk,night})
  shader.fragmentShader='uniform float dusk,night;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 lit=diffuseColor.rgb;
   vec3 base=mix(vec3(1.),vec3(1.,.57,.45),dusk);
   base=mix(base,vec3(.115,.197,.45),night);
   float lamp=smoothstep(.6,.95,lit.r)*smoothstep(.31,.65,lit.g);
   float strip=smoothstep(.46,.76,lit.g)*smoothstep(.35,.68,lit.b);
   float distanceFade=smoothstep(36.,305.,gl_FragCoord.z/gl_FragCoord.w);
   vec3 air=mix(vec3(.61,.73,.84),vec3(.065,.082,.235),night);
   diffuseColor.rgb=mix(lit*base,air,distanceFade*.49)+night*(vec3(.57,.31,.105)*lamp+vec3(.035,.22,.34)*strip);
  `)
 }
 plain.onBeforeCompile=print.onBeforeCompile=tint
 const sheets=()=>({coords:[],uv:[],rgb:[],faces:[]})
 let pages=sheets()
 function sheet(tile,nx,ny,point,tint=0xffffff,data=pages){
  const {coords,uv,rgb,faces}=data,color=C(tint)
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/ny,[x,y,z,f=1]=point(u,v),k=coords.length/3
   coords.push(x,y,z)
   uv.push((tile%2+.018+.964*u)/2,(1-(tile>>1)+.018+.964*v)/2)
   rgb.push(color.r*f,color.g*f,color.b*f)
   if(i&&j)faces.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)
  }
 }
 function bindPages(parent,data){
  if(!data.coords.length)return
  const g=new T.BufferGeometry()
  for(const [name,a] of [['position',data.coords],['color',data.rgb],['uv',data.uv]])g.setAttribute(name,new T.Float32BufferAttribute(a,name==='uv'?2:3))
  g.setIndex(data.faces)
  const mesh=new T.Mesh(g,print)
  mesh.position.copy(parent.position).multiplyScalar(-1)
  parent.add(mesh)
 }
 function collar(parent){
  const data=sheets()
  sheet(0,16,9,(u,v)=>{
   const r=2*u-1
   return [.178*r,.008+.208*v-.022*r*r,.185-.063*r*r+.006*Math.sin(12*u+v),.8+.24*v]
  },0xffffff,data)
  bindPages(parent,data);parent.children.at(-1).position.set(0,0,0)
 }
 function flush(fog=true){
  bindPages(target,pages);pages=sheets()
  if(!pos.length)return
  if(paving.length){
   const surface=new T.BufferGeometry()
   surface.setAttribute('position',new T.Float32BufferAttribute(paving,3));surface.computeVertexNormals()
   const street=new T.Mesh(surface,asphalt);street.receiveShadow=true;street.name='Dry asphalt'
   target.add(street);paving=[]
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  const colors=new Uint8Array(cols.length)
  for(let i=0;i<cols.length;i++)colors[i]=Math.min(255,Math.round(cols[i]*255))
  g.setAttribute('color',new T.BufferAttribute(colors,3,true))
  const mat=fog?plain:plain.clone();mat.fog=fog;mat.onBeforeCompile=tint
  const mesh=new T.Mesh(g,mat);target.add(mesh);pos=[];cols=[]
 }
 function shape(geo,x,y,z,w,h,d,c,rx=0,ry=0,rz=0,warp=false,flat=false,clipLeft=null){
  m.compose(t.set(x,y,-z),q.setFromEuler(eu.set(rx,ry,rz)),scale.set(w,h,d))
  const {position,normal}=geo.attributes,idx=geo.index
  if(!cache.has(c))cache.set(c,C(c))
  let col=cache.get(c)
  for(let i=0;i<(idx?idx.count:position.count);i++){
   const b=idx?idx.getX(i):i
   v.fromBufferAttribute(position,b).applyMatrix4(m)
   if(clipLeft)v.x=Math.max(v.x,clipLeft(-v.z))
   if(warp){if(widthWarp)v.x*=widthWarp(-v.z);if(parkSurface)v.y+=parkSurface(-v.z,v.x);v.x+=center(-v.z);v.y+=road(-v.z)}
   if(warp&&c===0x536680&&normal.getY(b)>.9){
    paving.push(v.x,v.y-target.position.y,v.z-target.position.z);continue
   }
   pos.push(v.x,v.y-target.position.y,v.z-target.position.z)
   n.fromBufferAttribute(normal,b).applyQuaternion(q)
   const dot=n.dot(sun),f=flat?1:(dot>.65?1.08:dot>.22?.94:dot>0?.79:.59)
   cols.push(col.r*(f*1.09)+.013,col.g*(f*.93+.023)+.006,col.b*(.62+f*.27)+.027)
  }
 }
 const box=(...a)=>shape(cube,...a)
 const orb=(...a)=>shape(ball,...a)
 const path=(x,y,z,w,h,d,c,rz=0,flat=false)=>shape(cube,x,y,z,w,h,d,c,0,0,rz,true,flat)
 const pipe=(x,y,z,w,h,c)=>shape(rod,x,y,z,w,h,w,c)
 const sea=new T.Mesh(new T.PlaneGeometry(3000,3000),new T.ShaderMaterial({
  vertexShader:'varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',
  uniforms:{night,dusk},fragmentShader:`uniform float night,dusk;varying vec3 P;
  void main(){
   vec2 uv=P.xz;
   float d=length(P-cameraPosition);
   float h=sin(uv.y*3.+sin(uv.x*.72))+cos(uv.x*.37+uv.y*2.);
   vec3 c=mix(vec3(.17,.69,.72),vec3(.14,.54,.70),smoothstep(0.,170.,d));
   c+=smoothstep(1.68,1.9,h)*.36;
   gl_FragColor=vec4(mix(c,vec3(.91,.84,.82),smoothstep(165.,580.,d))*mix(vec3(1.),vec3(.9,.56,.75),dusk)*mix(vec3(1.),vec3(.34,.39,.62),night),1.);
  }`}))
 sea.name="Ocean";sea.rotation.x=-Math.PI/2;sea.position.y=-79;scene.add(sea)
 const foothill=new T.SphereGeometry(.5,15,8),windows=new T.PlaneGeometry()
 for(let i=0;i<29;i++){
  let x=-500+i*38,z=448+rnd()*110
  shape(foothill,x,-84,z,160+rnd()*120,36+rnd()*81,155,pick([0xaca6bd,0x9d9bb3,0xbdb4bf]))
 }
 for(let i=0;i<14;i++)orb(147+rnd()*110,-86,i*45,113,rnd()*73+27,180,0x9dafbb)
 for(let i=0;i<17;i++){
  let x=35+rnd()*105,z=90+rnd()*165
  box(x,-78.5,z,3,.7,7,0x294d72);box(x,-75,z,.12,7,.12,0xfffcde)
  shape(new T.ConeGeometry(1,1,3),x+1,-75,z,1.6,6,2.3,i%3?0xfffef5:0xff895e)
 }
 // Layered coastal skyline, baked once with low-cost illuminated window rows.
 skyline.name='Harbour'
 for(let i=-42;i<=42;i++){
  const a=i*.075,r=326+43*Math.cos(i*11),x=r*Math.sin(a),z=r*Math.cos(a)
  const h=33+30*Math.sin(i*11)**2+(i%9===0?46:0)
  box(x,h*.5-82,z,15,h,15,[0x7891a7,0x8fa2b2,0xa5acbb][Math.abs(i)%3],0,-a)
  box(x,h-82,z,11,4,11,0x9caabb,0,-a)
  if(i%9===0)pipe(x,h-73,z,.57,17,0xc2b6bb)
  for(let j=0;j<h/5;j++){
   const d=r-7.56
   shape(windows,d*Math.sin(a),h-86-j*4.6,d*Math.cos(a),12,1.19,1,(i+j)%5===0?0xffdfad:0x556685,0,-a)
  }
 }
 flush(false)
 // Bake one mesh per vehicle type, then reuse it for each active road user.
 const soft=new T.SphereGeometry(.5,10,7)
 const oval=(...a)=>shape(soft,...a)
 const rim=new T.CylinderGeometry(.5,.5,1,24)
 function bodyShell(w,h,d,r,taper){
  const g=new T.BoxGeometry(w,h,d,10,6,12),a=g.attributes.position
  const limit=new T.Vector3(w/2-r,h/2-r,d/2-r),min=limit.clone().negate()
  for(let i=0;i<a.count;i++){
   const v=new T.Vector3().fromBufferAttribute(a,i),c=v.clone().clamp(min,limit)
   v.sub(c).normalize().multiplyScalar(r).add(c)
   const f=v.y/h+.5
   a.setXYZ(i,v.x*(1-taper*f*.36),v.y,v.z*(1-taper*f))
  }
  g.computeVertexNormals()
  return g
 }
 const shell=bodyShell(1.83,.67,3.82,.18,0),cabin=bodyShell(1.65,.64,2.72,.088,.31),lid=bodyShell(1.46,.105,1.89,.05,0)
 const coach=bodyShell(1.83,.61,3.82,.132,0),coachTop=bodyShell(1.67,1,3.7,.116,0)
 const fleet=new Map(),agents=new Map(),walkers=[]
 const tire=0x212530,windowBlue=0x374e5e
 for(const [type,color] of Object.entries({taxi:0xe9ad3d,sedan:0x9eabb2,van:0xeadfc9,bus:0x347974,bike:0x9c4735})){
  target=new T.Group()
  const length=type==='bus'?6.5:3.82,big=type==='van'||type==='bus'
  if(type==='bike'){
   for(const r of [-1,1]){
    shape(new T.TorusGeometry(.31,.035,6,18),0,.33,r*.57,1,1,1,tire,0,Math.PI/2)
    box(0,.56,r*.34,.055,.66,.065,color,r*.67)
    box(.14*r,.68,0,.108,.68,.135,tire,-r*.48)
    box(.14*r,1.23,.33,.1,.55,.095,0xdaac8b,.88)
   }
   box(0,.85,0,.06,.07,.92,color)
   orb(0,1.25,-.07,.46,.69,.39,0xbf5938)
   orb(0,1.67,.09,.26,.32,.27,0xd6a783)
   orb(0,1.77,.09,.31,.18,.34,0xe5e8d4)
  }else{
   const roof=type==='bus'?2.76:big?2.02:1.48
   box(0,.29,0,1.72,.27,length-.12,tire)
   if(big){
    shape(coach,0,.62,0,1,1,length/3.82,color)
    shape(coachTop,0,(roof+.88)/2,0,1,roof-.86,(length-.12)/3.7,windowBlue)
    box(0,roof,0,1.71,.096,length-.08,color)
   }else{
    shape(shell,0,.62,0,1,1,1,color)
    shape(cabin,0,1.16,.13,1,1,1,windowBlue)
    shape(lid,0,roof,.13,1,1,1,color)
    box(0,.964,-1.33,.54,.035,.049,0xf23c37)
    for(const r of [-1,1]){
     box(.891*r,.57,0,.045,.045,3.22,0xbec9cb)
     box(.91*r,.82,.2,.014,.047,.24,0xe6ddd1)
     for(const k of [-1,1])box(r*.777,1.18,.13+k*1.10,.069,.71,.088,color,-k*.57,0,r*.14)
    }
   }
   sheet(3,8,4,(u,v)=>[(.5-u)*(big?1.58:1.49-.16*v),.966+v*(roof-1.02),big?-length/2+.045:-1.16+.345*v,.82])
   if(type==='taxi')box(0,roof+.15,0,.56,.22,.21,0xffedb4)
   if(type==='bus')box(0,1.15,0,1.84,.47,length,0xe2e3da)
   for(const r of [-1,1]){
    for(let j=big?-1:0;j<=(big?1:0);j++)box((big?.834:.786)*r,(roof+.89)/2,j*length*.35-.08,.054,roof-.84,.076,color,0,0,big?0:r*.14)
    oval(.94*r,1.11,big?length*.44:.81,.208,.132,.196,color)
    box(.852*r,.94,0,.044,.036,length*.75,0xd0d5cf)
    for(const s of [-1,1]){
     oval(.917*r,.84,s*.47,.032,.047,.204,0xe7e5db)
     box(.68*r,.782,s*(length/2+.077),.312,.019,.017,s===1?0xfffedd:0xff5850)
    }
    // Layered optics, grille, bumper, licence surround and side indicators.
    box(.37*r,.61,length/2+.03,.57,.23,.057,tire)
    for(let j=0;j<3;j++)box(.31*r,.54+j*.063,length/2+.063,.57,.017,.022,0x9daeb9)
    box(.64*r,.72,length/2+.039,.46,.2,.044,windowBlue)
    box(.65*r,.764,length/2+.073,.39,.059,.031,0xffffdf)
    box(.817*r,.68,length/2+.07,.051,.125,.023,0xff941e)
    box(.69*r,.35,length/2+.017,.305,.045,.055,0xffecc5)
    box(.699*r,.745,-length/2-.033,.281,.061,.032,0xff6946)
    box(.54*r,.701,-length/2-.037,.106,.044,.021,0xffdc8e)
    box(.37*r,.83,-length/2-.008,.43,.04,.043,0xabbcca)
    box(.91*r,.43,0,.025,.043,length-.53,0x32313e)
    box(.976*r,1.11,big?length*.44-.099:.71,.124,.076,.015,0x84b6cc)
    for(let k=-1;k<=1;k++)box(k*.126,.485,r*(length/2+.039),.059,.084,.016,0x354154)
    box(.62*r,.72,length/2,.44,.17,.048,0xfff6cf)
    box(.67*r,.73,-length/2,.35,.23,.055,0xe53429)
    box(0,.49,r*(length/2+.016),.57,.184,.036,0xeae6d7)
    for(const k of [-1,1]){
     const z=k*(length/2-.68)
     shape(rim,.86*r,.317,z,.637,.224,.637,tire,0,0,Math.PI/2)
     for(let n=0;n<6;n++)box(.998*r,.317,z,.018,.042,.42,0xd9e2de,n*Math.PI/6)
     shape(rim,1.009*r,.317,z,.116,.023,.116,tire,0,0,Math.PI/2)
     shape(rim,.978*r,.317,z,.38,.033,.38,0xb0b5bb,0,0,Math.PI/2)
    }
   }
  }
  flush();fleet.set(type,target)
 }
 function walker(i){
  const root=new T.Group(),coat=[0xd07549,0xded6bf,0x578e95,0x486183,0x964d54][i%5]
  target=root
  const skin=[0xf4c098,0xc08064,0xe2aa82][i%3],hair=[0x422d36,0x252635,0x753a2d][i%3]
  oval(0,1.1,0,.485,.743,.356,coat)
  oval(0,1.55,0,.281,.345,.284,skin)
  oval(0,1.637,-.028,.318,.25,.318,hair)
  oval(0,1.563,-.09,.305,.294,.175,hair)
  if(i%3===0)oval(0,1.735,-.105,.168,.165,.15,hair)
  if(i%3===1){
   oval(0,1.702,0,.34,.146,.33,coat)
   oval(0,1.664,.145,.31,.033,.224,coat)
  }
  for(const r of [-1,1]){
   oval(r*.055,1.549,.128,.025,.032,.017,tire)
   oval(r*.134,1.536,0,.045,.077,.055,skin)
   box(r*.076,1.37,.118,.076,.132,.036,0xffefd5,0,0,-r*.64)
   box(r*.142,1.234,.106,.034,.329,.057,0x38435a,.17)
  }
  for(let k=0;k<3;k++)oval(0,1.26-k*.105,.169,.027,.027,.026,0xffdf95)
  oval(0,1.146,-.167,.368,.491,.245,0x35455c)
  oval(0,1.083,-.256,.265,.22,.099,0x976956)
  box(0,1.122,-.301,.21,.021,.015,0xd3bb87)
  flush()
  const limbs=[]
  for(const r of [-1,1])for(const leg of [true,false]){
   target=new T.Group();root.add(target);limbs.push(target)
   const trouser=i%2?0x333e4c:0x57414b
   oval(0,leg?-.17:-.11,0,leg?.185:.146,leg?.52:.379,.178,leg?trouser:coat)
   oval(0,leg?-.54:-.37,.012,leg?.15:.124,leg?.47:.349,.154,leg?trouser:coat)
   if(leg)oval(0,-.74,.066,.175,.143,.287,tire)
   if(leg)box(0,-.75,.045,.155,.128,.267,0xf1ebdf)
   else oval(0,-.56,0,.096,.144,.107,0xd7a687)
   flush();target.position.set(r*(leg?.097:.251),leg?.815:1.345,0)
  }
  root.scale.setScalar(.92+i%4*.037);root.visible=false;scene.add(root)
  return {root,limbs}
 }
 for(let i=0;i<15;i++)walkers.push(walker(i))
 // Assemble cars and wildlife once. Positions use the same longitudinal frame as contact.
 function prefab(build){
  const saved=target
  target=new T.Group();build();flush()
  const model=target;target=saved
  return model
 }
 const trains=[0xff6435,0x28d9dc,0x60b785].flatMap((stripe,line)=>{
  const car=prefab(()=>{
   box(0,-.23,0,3.22,2.4,11.23,0xdce9ee)
   box(0,-1.5,0,2.74,.22,10.9,0x43576b)
   for(const side of [-1,1])box(side*1.48,1.031,0,.105,.013,11.23,stripe)
   box(0,1,0,3.09,.04,11.26,0xabc6d6)
   box(0,.08,0,3.24,.12,11.29,stripe)
   box(0,.48,0,3.25,.74,11.28,0x11263f)
   box(0,-1.31,0,3.26,.19,11.3,stripe)
   for(const side of [-1,1]){
    for(let j=-4;j<=4;j++){
     box(1.63*side,.48,j*1.19,.026,.59,.97,j%3?0xffecb6:0x7cdeee)
     if(j%3===0)box(1.65*side,-.47,j*1.19,.03,1.88,.056,0x43536a)
    }
    for(const end of [-1,1]){
     box(side*1.18,.44,end*5.64,.51,.12,.07,0xfffddb)
     box(side*1.14,-1.56,end*5.64,.29,.16,.07,0xff4644)
    }
   }
   // Full cab faces, running gear and coupling bellows are visible above the track.
   for(const end of [-1,1]){
    box(0,.48,end*5.635,2.56,.61,.075,0x18374b)
    box(0,.53,end*5.68,1.92,.49,.028,0x8cbacb)
    box(0,-.51,end*5.66,.86,1.35,.058,0x344e60)
    box(0,-1.62,end*5.71,1.06,.2,.18,0x273544)
    for(const side of [-1,1])box(side*1.22,.06,end*5.69,.28,.17,.065,0xfff6cc,0,true)
   }
   for(const side of [-1,1])for(const z of [-4.1,-2.9,2.9,4.1]){
    oval(side*1.44,-1.69,z,.36,.58,.58,0x1d2f41)
    oval(side*1.6,-1.69,z,.052,.28,.28,0x99b1c0)
   }
   for(let k=-4;k<=4;k++)box(0,1.025,k*1.16,2.98,.012,.052,0x708da4)
  })
  const pad=line===1?null:prefab(()=>{
   box(0,1.05,0,1.62,.018,3.4,0x173e5a)
   for(const side of [-1,1])box(side*.77,1.064,0,.075,.014,3.4,0x58fcfa,0,0,0,false,true)
   for(const z of [-1.1,0,1.1])for(const side of [-1,1])box(side*.29,1.064,z,.12,.015,.8,0xffefbb,0,side*.67,0,false,true)
  })
  return Array.from({length:line===1?5:line===2?2:3},()=>{const o=car.clone();o.name=(line===1?'Express':line===2?'Local':'Metro')+' carriage';if(pad){const q=pad.clone();q.name='moving roof boost';o.add(q)}scene.add(o);return o})
 })
 const shark=prefab(()=>{
  oval(0,0,0,7.8,1.64,2.24,0x215780)
  oval(.38,-.31,0,6.84,1.18,2.14,0xabe6ea)
  oval(-3.25,.02,0,3.72,.65,.8,0x28768d)
  for(const side of [-1,1]){
   oval(-5,side*.65,0,.65,2.42,.17,0x268598,0,0,side*.58)
   oval(-.32,-.34,side*1.3,1.28,.17,2.81,0x21899c,0,-side*.58)
   orb(3.02,.04,side*.68,.18,.18,.18,0x112139)
  }
  oval(-.64,.86,0,.98,1.65,.24,0x286987,0,0,.44)
  for(let i=0;i<62;i++){
   const a=i*2.4,x=5.6*(i/62-.5),w=Math.sqrt(1-x*x/15.21)
   orb(x,.82*Math.sin(a)*w,1.12*Math.cos(a)*w,.13,.12,.12,0xcafcff)
  }
 })
 const school=prefab(()=>{
  for(let i=0;i<17;i++){
   const x=3.1*Math.sin(i*4.7),y=Math.cos(i*1.4),z=i*.46
   oval(x,y,z,.62,.22,.18,i%3?0x8af8ff:0xffcf64)
   orb(x-.33,y,z,.23,.28,.07,0xffbf42)
  }
 })
 const shoals=Array.from({length:10},(_,i)=>{const o=(i%5===0?shark:school).clone();scene.add(o);return o})
 function transit(game){
  const {route,z,time}=game,u=z%1280,b=z-u
  const x=s=>route.center(s)+route.fork(s),y=s=>route.height(s,true)
  function locate(o,s,dx,dy){
   const f=route.map(s,x(s)+dx)
   o.position.set(f.x,y(s)+dy,f.z)
   o.rotation.set(Math.atan((y(s+4)-y(s-4))/8),-f.angle-Math.atan((x(s+4)-x(s-4))/8),0,'YXZ')
  }
  const consists=game.trainConsists()
  trains.forEach((o,i)=>{
   const express=i>=3&&i<8,local=i>=8,c=consists[local?1:0],j=local?i-8:i
   const s=express?b+1070+(((time-(game.expressAt??time))*23)%200)+(i-3)*11.35:(c?.tail??0)+metro.first+j*metro.spacing
   o.visible=express?u>970&&s>b+1123&&s<b+1236:!!c
   if(o.visible)locate(o,s,express?9:c.x,express?3.78:metroRoof-1.02)
   if(!express){const pad=o.getObjectByName('moving roof boost');if(pad)pad.visible=game.mode==='escape'&&!((game.metroBoostLap===Math.floor(z/1280))&&game.metroBoostUsed.has(local?j+3:j))}
  })
  shoals.forEach((o,i)=>{
   o.visible=u>=830&&u<1130
   if(!o.visible)return
   const whale=i%5===0,phase=time*.46+i*2.3
   const s=b+976+i*13+(whale?22:0)+3*Math.cos(phase)
   locate(o,s,whale?2.1*Math.sin(phase):(i%2?1:-1)*(10.2+1.0*Math.sin(phase)),whale?9.7+.55*Math.sin(phase*2):4.1+1.35*Math.cos(phase))
   o.rotation.y+=(i%2?1:-1)*.72+Math.sin(phase)*.46;o.rotation.z=.13*Math.sin(phase*3)
  })
 }
 function animateCity(game){
  transit(game);tide.value=game.time
  const {traffic,route,z,time}=game
  for(const [id,o] of agents)if(!traffic.some(c=>c.id===id)){scene.remove(o);agents.delete(id)}
  for(const c of traffic){
   if(!agents.has(c.id)){
    const o=fleet.get(c.kind).clone();o.name=c.kind
    o.traverse(a=>a.castShadow=true);agents.set(c.id,o);scene.add(o)
   }
   const o=agents.get(c.id),s=c.z
   o.position.set(route.center(s)+c.x,route.road(s)+.02,-s)
   const frame=route.map(s,o.position.x)
   o.position.x=frame.x;o.position.z=frame.z
   const slope=(route.road(s+1)-route.road(s-1))*.5
   o.rotation.set(c.dir*Math.atan(slope),Math.PI*(c.dir<0?1:0)-frame.angle-Math.atan((route.center(s+1)-route.center(s-1))*.5),0,'YXZ')
  }
  let used=0
  for(let i=Math.max(1,Math.floor((z-12)/12));i<=(z+138)/12;i++){
   const stride=i%5===0?2.25:1.13,walk=(time*stride+i*1.71)%18
   const s=i*12+(i%4===0?3:9-Math.abs(walk-9)),zone=route.landmark(s)
   const metro=s%1280>=844&&s%1280<949
   if(!metro&&(route.pavement(s).bend||(s<80&&i%2===1)||zone==='tunnel'||zone==='bridge'||zone==='mountain'||s<16))continue
   const {root,limbs}=walkers[used++],side=i%2?1:-1
   root.visible=true
   const swing=Math.sin(time*stride*4.7+i)*(i%4===0?0:.48)
   root.position.set(route.center(s)+side*(side>0?5.14:5.08-.29*Math.exp(-Math.pow((s-20*Math.round(s/20))/.97,2))),route.road(s)+.16+.04*Math.abs(swing),-s)
   if(metro)root.position.set(route.center(s)+route.fork(s)-(s%1280>=856&&s%1280<880?5.18:5.34)-(route.pavement(s).branch-5.1),route.height(s,true)+.03,-s)
    root.position.y+=.033*Math.abs(swing)*2
   const frame=route.map(s,root.position.x)
   root.position.x=frame.x;root.position.z=frame.z
   root.rotation.y=(walk>9?0:Math.PI)-frame.angle
   limbs.forEach((l,k)=>l.rotation.x=(k===0||k===3?1:-1)*swing)
  }
  for(;used<walkers.length;used++)walkers[used].root.visible=false
 }
 target=skyline
 // Shop lettering is shared across the route.
 const signs=new Map()
 function sign(x,y,z,width,height,label,col,angle=0){
  const id=label+col+angle
  if(!signs.has(id)){
   const c=document.createElement('canvas');c.width=512;c.height=128
   const ctx=c.getContext('2d');ctx.fillStyle=col;ctx.fillRect(0,0,512,128)
   ctx.strokeStyle='#fff6da';ctx.lineWidth=5;ctx.strokeRect(7,7,498,114)
   ctx.fillStyle='#fffcef';ctx.textAlign='center';ctx.font='900 76px "Microsoft YaHei", sans-serif';ctx.fillText(label,256,91,464)
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
   signs.set(id,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),signs.get(id))
  mesh.position.set(x,y-target.position.y,-z-target.position.z);mesh.rotation.y=angle;target.add(mesh)
 }
 const white=0xfff6db,metal=0x426081,glass=0x4281a1,ink=0x273954
 function hedge(x,y,z,w,h,d,c){
  sheet(1,8,4,(u,v)=>{
   const a=u*6.283185,b=(v-.5)*Math.PI
   const r=.57*Math.cos(b)*(1+.09*Math.sin(5*a+z))
   return [x+w*r*Math.cos(a),y+h*.56*Math.sin(b),-z+d*r*Math.sin(a),.63+.47*v+.19*Math.cos(a)]
  },c)
 }
 const cubeLeaf=new T.PlaneGeometry(.84,.56)
 function tree(x,y,z,pink){
  pipe(x,y+2,z,.29,4.2,0x85604a)
  box(x+.36,y+2.77,z,.19,1.87,.19,0x704452,0,0,-.45)
  const sakura=pink||Math.floor(z/10)%4!==2
  for(let j=0;j<5;j++){
   const a=j*2.4
   box(x+.54*Math.cos(a),y+3.27,z+.54*Math.sin(a),.14,1.96,.14,0x754151,Math.sin(a)*.75,0,-Math.cos(a)*.75)
  }
  // Fine tapered branches and individual sprays at the canopy silhouette.
  for(let j=0;j<9;j++){
   const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a)
   shape(rod,x+dx*1.11,y+3.81,z+dz*1.11,.071,1.79,.069,0x794844,dz*1.04,0,-dx*1.04)
   for(let k=0;k<7;k++){
    const b=a+k*.091,rad=1.94+.31*Math.sin(k*4+j)
    shape(ball,x+rad*Math.cos(b),y+4.03+.26*Math.cos(j+k*3),z+rad*Math.sin(b),.46,.21,.34,
     sakura?[0xffb4c9,0xffe4d6,0xee91a4][k%3]:[0x8ab961,0x487b56,0xb2d369][k%3],b,0,j*.86)
   }
  }
  // Loose sprays catch light beyond the textured crown. Keep one batch per block.
  for(let j=0;j<96;j++){
   const a=j*2.4,rad=2.21+.57*Math.sin(j*7.72),h=4.84+.68*Math.cos(j*1.784)
   const c=sakura?[0xffcdc5,0xf7a4b1,0xffe8d7,0xd78897]:[0x89b571,0x506f56,0xc6da70,0x638259]
   shape(cubeLeaf,x+rad*Math.cos(a),y+h,z+rad*Math.sin(a),.14,.09,.14,c[j%4],a,j,j*.27)
  }
  for(let j=0;j<15;j++){
   const a=j*2.4,l=Math.sqrt(rnd())*2.13,b=Math.cos(a)*l,c=Math.sin(a)*l
   const top=5.95-l*.8+rnd()*.49
   const tint=sakura?(j%3?0xffede7:0xffbdc6):0x87d784
   // Six square UV charts avoid the pinching at a spherical texture's poles.
   for(let face=0;face<6;face++)sheet(1,3,3,(u,v)=>{
    const h=u*2-1,k=v*2-1,r=face%2?1:-1
    const [dx,dy,dz]=face<2?[r,h,k]:face<4?[h,r,k]:[h,k,r]
    const f=(1.06+.085*Math.sin(dx*7+dy*4+j)+.09*Math.cos(dz*7-dy*9+j))/Math.hypot(h,k,1)
    return [x+b+f*dx,y+top+f*(dy*.82+.12*dx),-z-c+f*dz,.71+.24*dy*f+.13*dx*f+.11*dz*f+.076*b]
   },tint)
  }
 }
 // Share the luminous face and spill textures across recycled blocks.
 const blades=new Map(),pools=new Map()
 const shops=['潮風','月見','珈琲','花火','青空','夜市','星海','柚子']
 const tubes=['#3bf9ff','#ff417e','#ffb22f','#c582ff']
 function marquee(side,z,y,x,index){
  const key=index%shops.length,color=tubes[key%4]
  if(!blades.has(key)){
   const c=document.createElement('canvas');c.width=240;c.height=640
   const ctx=c.getContext('2d')
   ctx.fillStyle='#18162f';ctx.fillRect(50,52,140,536)
   ctx.shadowColor=color;ctx.strokeStyle=color;ctx.lineWidth=7
   ctx.font='bold 102px "Microsoft YaHei",sans-serif';ctx.textAlign='center'
   for(const radius of [38,14,4]){
    ctx.shadowBlur=radius;ctx.strokeRect(53,55,134,530)
    ctx.fillStyle=radius===4?'#fff6e2':color
    for(let j=0;j<2;j++)ctx.fillText(shops[key][j],120,271+j*149,111)
    ctx.beginPath();ctx.arc(120,130,31,0,Math.PI*2);ctx.stroke()
    for(let j=0;j<3;j++)ctx.fillRect(80,475+j*19,80,6)
   }
   ctx.shadowBlur=0;ctx.fillStyle='#fff'
   for(let j=0;j<11;j++)ctx.fillRect(67+j*10,567,4,4)
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
   const mat=new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false})
   mat.userData.light=night
   blades.set(key,mat)
  }
  const sign=new T.Mesh(new T.PlaneGeometry(2.14,5.35),blades.get(key))
  sign.name='Blade sign'
  sign.position.set(x,y+5.7-target.position.y,-z-target.position.z)
  sign.rotation.y=-side*.18;target.add(sign)
  if(!pools.has(color)){
   const c=document.createElement('canvas');c.width=c.height=96
   const p=c.getContext('2d'),g=p.createRadialGradient(48,48,0,48,48,48)
   g.addColorStop(0,'#fff');g.addColorStop(.5,'#ffffff59');g.addColorStop(1,'#ffffff00')
   p.fillStyle=g;p.fillRect(0,0,96,96)
   pools.set(color,new T.MeshBasicMaterial({color,map:new T.CanvasTexture(c),blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  }
  const light=new T.Mesh(new T.PlaneGeometry(5.4,8.2),pools.get(color))
  light.position.copy(sign.position);light.position.z+=.08;target.add(light)
  const pool=new T.Mesh(new T.PlaneGeometry(7.3,9),pools.get(color))
  pool.position.set(center(z)+side*4.64,road(z)+.075-target.position.y,-z-target.position.z)
  pool.rotation.x=-Math.PI/2+Math.atan((road(z+1)-road(z-1))*.5);target.add(pool)
 }
 function house(side,z,i){
  const x=center(z)+side*(10.5+rnd()*1.6),y=road(z),w=7,h=5.4+Math.floor(3*rnd())*2.6
  const color=pick([0xf7dcc0,0xe6a189,0x8ac3bb,0xedd3a6,0xdb8b83,0xffeed8]),roof=pick([0x275e7f,0x437191,0xcd5644])
  box(x,y+h*.5-3,z,w,h+6,9.65,color)
  box(x,y+.22,z,w+.05,.46,9.73,0x75858e)
  for(let j of [-1,1]){
   box(x+j*3.29,y+h*.5,z-4.87,.16,h,.17,white)
   pipe(x+3.42*j,y+h*.5,z-4.98,.088,h,metal)
  }
  box(x,y+h-.21,z,w+.22,.19,9.92,0x6c7a95)
  box(x,y+h,z,w+.58,.28,10.25,roof)
  if(i%3===1){
   for(let r of [-1,1])box(x+r*1.86,y+h+.65,z,4.2,.22,10.24,roof,0,0,-r*.36)
  }else{box(x+.5,y+h+.7,z,2.5,1.4,3.4,color);pipe(x-1.8,y+h+1,z,.06,2,metal)}
  // Recessed stairwell, sill shadows, braces and balcony planters.
  for(const k of [-1,1]){
   const edge=z+k*4.02
   box(x-side*3.57,y+h*.49,edge,.18,h,.24,white)
   box(x-side*3.55,y+h*.49,edge-k*.24,.07,h,.21,0x687288)
   box(x-side*3.98,y+h-.48,edge,.72,.088,.105,metal,0,0,-side*.61)
   box(x-side*4.04,y+2.86,z+k*2.25,.38,.22,1.16,0xb46553)
   for(let m=-2;m<=2;m++)orb(x-side*4.04,y+3.07+.043*Math.cos(m),z+k*2.25+m*.22,.34,.36,.31,m%2?0x50715c:0x91b252)
  }
  const rows=h>7?2:1
  for(let k=0;k<rows;k++){
   const lo=y+k*h/rows,span=h/rows-.28
   sheet(2,1,1,(u,v)=>[x-side*3.525,lo+span*v,-z+side*(u-.5)*9.38,.93],i%2?0xffebe1:0xf0faff)
   sheet(2,1,1,(u,v)=>[x+(u-.5)*6.52,lo+span*v,-z+4.85,.76])
   for(const t of [.38,.91])box(x-side*3.71,lo+t*span,z,.55,.095,7.3,roof)
   for(let m=-2;m<=2;m++)box(x-side*3.61,lo+.62*span,z+m*1.53,.12,.49*span,.065,0x38435b)
   const railX=x-side*4.14
   box(x-side*3.86,lo+.57*span,z,.84,.12,7.3,white)
   box(railX,lo+.57*span+.77,z,.062,.064,7.24,metal)
   for(let j=-8;j<=8;j++)box(railX,lo+.57*span+.39,z+j*.45,.038,.78,.038,metal)
  }
  if(i%2===0||target.userData.shopping){
   const front=x-side*3.81
   box(front,y+1.12,z,.23,2.28,2.13,ink)
   for(let m of [-1,1]){
    box(front-.15*side,y+1.16,z+.47*m,.065,2.05,.88,0x2b6573)
    box(front-.2*side,y+1.15,z+.14*m,.052,.61,.036,white)
    box(front-.18*side,y+.65,z+2.1*m,.68,.34,1.35,0x98654b)
    for(let k=-1;k<=1;k++)orb(front-.18*side,y+1,z+2.1*m+.38*k,.71,.62,.58,0x76ad48)
   }
   let clr=pick([0xff6348,0x13aaa7,0xf7a02b])
   for(let j=0;j<13;j++)box(x-side*4.2,y+2.65,z+(j-6)*.52,1.75,.23,.53,j%2?white:clr,0,0,side*.28)
   sign(x-side*4.92,y+4,z-3.2,2.5,.68,pick(['喫茶 潮風','サイダー','海 の 家','波乗り','青空商店','ラムネ']),pick(['#e44d38','#007f93','#156695']))
  }
  if(target.userData.shopping){
   const index=Math.abs(i+(side>0?3:0))
   const lane=center(z)+side*5.61
   const tint=[0x39efff,0xff4e91,0xffc155,0xab81ff][index%4]
   marquee(side,z+2.84,y,lane,index)
   for(const k of [3.91,7.31])box((lane+x)/2,y+k,z+2.84,Math.abs(x-lane),.091,.102,metal)
   const tower=5+index%4*3
   box(x+side*2.2,y+h+tower/2-.32,z,5.86,tower,8.14,0x404365)
   for(let k=0;k<tower-1;k+=2){
    box(x-side*.78,y+h+k+.83,z,.09,.82,7.63,0x233458)
    for(let j=-2;j<=2;j++){
     const lit=(k+j+index)%4!==0
     box(x-side*.86,y+h+k+.84,z+j*1.42,.12,.69,1.18,lit?(j%2?0xffcf86:0x70c1ed):0x343957)
     box(x+side*2+j,y+h+k+.84,z-4.13,.84,.68,.09,lit?0xffcb74:0x252f57)
    }
   }
   for(const r of [-1,1]){
    const shopX=x-side*3.75
    box(shopX,y+1.48,z+r*2.44,.15,1.97,2.35,0xffbf75)
    for(let k=-1;k<=1;k++)box(shopX-side*.12,y+1.46,z+r*2.44+k*.97,.09,2.03,.066,ink)
    for(const h of [.56,1.31,2.29])box(shopX-side*.16,y+h,z+r*2.44,.092,.078,2.21,ink)
   }
   box(x-side*4.88,y+2.48,z,.097,.078,6.73,tint)
   box(x-side*3.91,y+h-.24,z,.21,.128,9.73,tint)
   const front=x-side*4.77
   for(let j=-2;j<=2;j++){
    box(front,y+2.32,z+j*1.24,.017,.62,.021,ink)
    orb(front,y+2.02,z+j*1.24,.46,.58,.46,j%2?0xe84846:0xffc570)
    box(front,y+1.75,z+j*1.24,.18,.06,.18,ink)
   }
  }
  const facade=x-side*3.69
  // Ventilation unit, rain hood, wall battens and flower boxes.
  box(facade,y+3.3,z+4,.54,.73,1.15,white)
  for(let k=-2;k<=2;k++)box(facade-side*.28,y+3.32+k*.104,z+4,.03,.045,.87,metal)
  for(let k=0;k<7;k++)box(facade,y+1.28,z-4.5+k*.12,.23,2.55,.064,0x964e37)
  for(let k=0;k<8;k++)box(x-side*4.27,y+1.27,z+1.56+k*.15,.15,.16,.15,k%3?0xff7594:white)
  box(x-side*4.18,y+1.08,z+2.1,.41,.18,1.33,0x477e46)
  if(i%4===1){
   let a=x-side*4
   box(a,y+1.18,z-2,1.14,2.36,1.35,0xf54432)
   box(a-side*.58,y+1.65,z-2,.03,.9,1.1,0xecffff)
   for(let j=0;j<2;j++)for(let k=0;k<5;k++)box(a-side*.61,y+1.45+j*.4,z-2.44+k*.22,.06,.24,.12,pick([0x26b4ec,0xff763e,0x3477cc]))
  }
 }
 // The arcade is built in link coordinates. Road and shop vertices sample the same grade.
 function arcade(link,z,surface,route){
  const mainX=center,mainY=road,u=z%160
  const teal=0x087c83,cream=0xffe9ba,red=0xc64835,night=0x223a54
  if(u===26){
   path(5.66,2.38,z,.12,4.84,.12,night)
   sign(center(z)+4.35,road(z)+4.04,z,3.9,1,'横丁   ↗','#086e78')
  }
  if(u===34||u===38||u===42){
   for(const r of [-1,1])shape(cube,surface.gap+.55+r*.29,.042,z,.14,.014,.96,cream,0,r*.73,0,true)
  }
  if(!surface.gap)return
  center=s=>link.point(s).x;road=s=>link.point(s).y
  const w=link.width
  if(u>=78&&u<=124){
   // Long west flight and two east flights separated by a timber landing.
   const landing=u>=94&&u<=102||u>=118
   if(landing){
    path(w/2-.09,-.2,z,w+.18,.4,2.01,0xab6950)
    for(let k=-2;k<=2;k++)path(w/2-.09,.004,z+k*.4,w+.14,.014,.375,0xe8ae72)
   }
   const width=landing?w:w*2,offset=landing?-w/2:0
   const grade=road
   for(const d of [-1,-.5,0,.5,1]){
    const edge=Math.abs(d)===1,mid=z+d-(edge?d*.125:0),depth=edge?.251:.501
    const level=grade(z+d)
    road=()=>level
    path(offset,-.37,mid,width,.74,depth,0x465569)
    path(offset,-.055,mid,width,.12,depth,Number.isInteger(d)?0xb6b6ab:0xb1afa4)
    if(d!==1)path(offset,.009,z+d+.19,width-.34,.011,.11,cream)
   }
   road=grade
  }else{
   path(0,-.26,z,w*2,.49,2.014,0x435467)
   // Clip the plank ends at each vertex, including the taper onto the main road.
   const seam=s=>2.1-route.fork(s)
   shape(cube,0,-.045,z,w*2,.115,2,0xa87355,0,0,0,true,false,seam)
   for(let i=-2;i<=2;i++){
    const right=i*1.24+.609
    if(right>Math.min(seam(z-1),seam(z+1)))
     shape(cube,i*1.24,.014,z,1.218,.014,1.994,i%2?0xd39c71:0xdba97d,0,0,0,true,false,s=>Math.min(right,seam(s)))
   }
  }
  if(u>=52&&u<=126){
   // The three lines remain open to lateral transfers.
   for(const x of [-1.36,0,1.92])if(u%6===0){
    const c=x===0?cream:x<0?0xff8353:0x3fead6
    for(const s of [-1,1])shape(cube,x+s*.135,.032,z,.073,.018,.61,c,0,-s*.51,0,true)
   }
   if(u===54||u===76||u===100){
    for(const side of [-1,1])path(side*3.1,2.07,z,.08,4.14,.08,teal)
    path(0,4.08,z,6.24,.06,.06,night)
    for(let i=-6;i<=6;i++){
     const x=i*.45,h=3.98-.26*(1-Math.abs(i)/6)
     path(x,(h+4.08)/2,z,.018,4.08-h,.02,night)
     path(x,h-.17,z,.34,.36,.028,i%3===0?red:i%3===1?cream:teal)
     path(x,h-.23,z-.02,.085,.114,.02,cream)
    }
   }
  }
  for(const rail of route.street(z)){
   if(z<rail.z||z>=rail.z+rail.len)continue
   const x=rail.x,color=x<0?0xff771c:0x00cabd
   if(rail.type==='ledge'){
    const h=rail.h
    if(x<0){
     for(let i=-2;i<=2;i++)path(x+i*.132,h-.043,z,.122,.086,2.004,0xc57a41)
     path(x,.23,z,.15,.39,.15,night)
     path(x,.085,z,.57,.08,.17,teal)
    }else{
     path(x+.17,.24,z,.94,.48,2.004,0x864438)
     for(let k=-1;k<=1;k++)path(x-.306,.24+k*.145,z,.022,.014,2,0xfcc591)
     path(x+.12,h-.049,z,.91,.098,2.01,cream)
     for(let k=-2;k<=2;k++){
      const d=z+k*.39
      shape(ball,x+.48,h+.076,d,.34,.27,.48,k%2?0x408769:0x5fb274,0,0,0,true)
      shape(ball,x+.44,h+.203,d,.133,.118,.16,k%2?0xf97482:0xffd145,0,0,0,true)
     }
    }
    path(x-.283,h,z,.066,.038,2.01,color)
    continue
   }
   if(rail.arc){
    const track=center
    center=d=>track(d)+route.railX(rail,d)
    for(const d of [-.75,-.25,.25,.75]){
     path(0,.71,z+d,.159,.14,.505,0xff5262)
     path(0,.784,z+d,.104,.015,.505,cream)
    }
    path(0,.35,z,.084,.72,.11,night)
    path(0,.05,z,.26,.12,.24,red)
    center=track
    continue
   }
   if(rail.h)path(x,.62,z,.19,.065,2.01,0xff5366)
   path(x,.706,z,.155,.138,2.012,color)
   path(x,.781,z,.106,.018,2.015,cream)
   path(x,.41,z,.063,.055,2.015,night)
   if((z-rail.z)%4===1||z===rail.z+rail.len-1){
    path(x,.265,z,.09,.82,.102,night)
    path(x,.056,z,.24,.16,.24,color)
   }
  }
  if(u>=60&&u<=76){
   for(const r of [-1,1]){
    path(r*2.23,.024,z,.08,.016,2.01,cream)
    if(u%4===0)path(-.85+r*.21,.024,z,.104,.015,.69,0xff9822)
   }
  }
  for(const r of [-1,1]){
   if(surface.joined&&r<0)continue
   const edge=surface.joined?Math.max(w,4.8-surface.gap):w
   const saved=center
   if(surface.joined)center=s=>mainX(s)+Math.max(w+route.fork(s),4.8)-edge
   path(r*(edge-.37),.021,z,.095,.022,2.018,cream)
   path(r*(edge-.04),.13,z,.16,.28,2.02,night)
   path(r*edge,.65,z,.093,1.28,.095,night)
   for(const h of [.49,1.12])path(r*edge,h,z,.12,.095,2.025,h>1?teal:cream)
   center=saved
  }
  if(!surface.joined){
   if(u%8===0)path(0,-5.3,z,1.6,10.1,1.41,0x445b70)
   const shop=Math.floor((u-2)/8),tone=[red,teal,0x315485,0xc68833][shop%4]
   const side=shop%3?1:-1
   if(u>=58&&u<=118){
    path(side*5.26,2.21,z,3.76,6.8,2.025,0xf6d7b0)
    path(side*5.26,-1.14,z,3.82,.48,2.03,night)
    path(side*5.26,-6.38,z,3.57,10.1,2.025,0x687389)
    path(side*7.19,1.63,z,.18,1.97,1.77,0x406175)
    path(side*7.19,4.31,z,.18,1.99,1.77,0x406175)
    if(u===58||u%8===2){
     const end=z-1.025,x=center(end)+side*5.26,y=road(end)
     sheet(2,1,1,(a,b)=>[x+(a-.5)*3.67,y+5.5*b,-end,.93])
     path(side*5.26,2.68,end,4.04,.22,.55,tone)
    }
    path(side*3.36,1.45,z,.13,2.84,2.02,night)
    path(side*3.27,1.43,z,.06,1.68,1.83,0x739995)
    const pane=(a,b)=>{
     const d=z+(a-.5)*1.91
     return [center(d)+side*3.215,road(d)+.22+b*5.23,-d,.89]
    }
    sheet(2,2,1,pane)
    for(let k=-1;k<=1;k++)path(side*3.18,1.43,z+k*.67,.05,2.48,.059,night)
    path(side*3.25,1.39,z,.08,.075,1.95,cream)
    path(side*3.36,4.29,z,.14,1.43,1.68,0x34516b)
    path(side*3.23,3.48,z,.44,.11,2.04,night)
    path(side*5.1,5.72,z,4.66,.24,2.05,night)
    for(let j=0;j<4;j++){
     const d=z-.75+j*.5,c=j%2?tone:cream
     path(side*2.98,2.98,d,1.07,.098,.51,c,side*.28)
     path(side*2.48,2.73,d,.082,.24,.51,c)
    }
   }
   if(u>=56&&u<=76){
    path(-side*3.64,1.98,z,.85,4.45,2.016,0xb76b4f)
    path(-side*3.04,3.98,z,1.56,.17,2.02,night)
    path(-side*3.2,1.65,z,.13,2.58,1.81,0x31535b)
    for(const h of [.46,1.66,2.85])path(-side*3.11,h,z,.12,.08,2.02,cream)
   }
   if(u===60||u===116){
    const x=center(z),y=road(z)
    for(const r of [-1,1]){
     path(r*3.15,2.78,z,.2,5.56,.22,red)
     path(r*3.15,.38,z,.28,.76,.28,night)
    }
    path(0,4.3,z,6.9,.24,.25,red)
    path(0,5.24,z,7.45,.39,.54,red)
    path(0,5.48,z,7.8,.15,.72,night)
    sign(x,y+4.79,z-.3,3.18,.98,u===60?'潮 見 横 丁':'海 岸 通 り','#153b55')
   }
   if(u%8===6){
    const x=center(z),y=road(z)
    path(0,4.68,z,6.64,.041,.04,night)
    for(let j=-2;j<=2;j++){
     const h=y+4.36+.046*j*j
     shape(lantern,x+j*1.19,h,z,.21,.31,.21,j%2?0xff6b37:0xffde95)
     for(const cap of [-1,1])box(x+j*1.19,h+cap*.29,z,.2,.08,.21,night)
    }
    if(u>=62&&u<=110)sign(x+side*2.53,y+3.49,z,.95,1.38,['茶','氷','湯','魚'][shop%4],'#ac3f32')
   }
  }
  center=mainX;road=mainY
 }
 const lantern=new T.SphereGeometry(1,10,7)
 // Bake local road coordinates once. Signs and parked vehicles stay rigid.
 function curveBlock(route,group,start){
  const origin=route.map(start)
  const fixed=start%1280>=720||start%1280<80
  for(const obj of group.children){
   const pos=obj.position
   if(fixed)continue
   if(obj.isGroup||obj.geometry.isPlaneGeometry||obj.geometry.type==='PlaneGeometry'){
    const frame=route.map(start-pos.z,pos.x)
    pos.x=frame.x-origin.x;pos.z=frame.z-origin.z
    obj.rotation.y-=frame.angle
    continue
   }
   const geo=obj.geometry,a=geo.attributes.position
   for(let i=0;i<a.count;i++){
    const f=route.map(start-a.getZ(i)-pos.z,a.getX(i)+pos.x)
    a.setXYZ(i,f.x-origin.x,a.getY(i)+pos.y,f.z-origin.z)
   }
   pos.set(0,0,0)
   if(geo.attributes.normal)geo.computeVertexNormals()
  }
  group.position.x=origin.x;group.position.z=origin.z
 }
 const bankStrip=new T.PlaneGeometry(1,1,1,4).rotateX(-Math.PI/2)
 const bankCuts=[0,.2,.4,.6,.8,1,1.2,1.4,1.6,1.8,2,2.2,2.35,2.43,2.6,2.8,3,3.18,3.4,3.6]
 const domeGlass=new T.MeshBasicMaterial({color:0x4cefff,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide})
 const tide={value:0}
 // Continuous water volume backdrop, independent of the solid glass ribs.
 const oceanShell=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 oceanShell.onBeforeCompile=shader=>{
  shader.uniforms.tide=tide
  shader.vertexShader='varying vec3 waterPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n waterPos=position;')
  shader.fragmentShader='uniform float tide; varying vec3 waterPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 k=waterPos.xz*.28+vec2(waterPos.y*.19,0.);
   float waves=sin(k.x*2.7+sin(k.y*2.2+tide*.35))+cos(k.y*3.3+sin(k.x*1.7-tide*.27));
   float glint=pow(max(0.,1.-abs(waves)),6.);
   diffuseColor.rgb*=.92+.22*glint;
  `)
 }
 domeGlass.onBeforeCompile=shader=>{
  shader.uniforms.tide=tide
  shader.vertexShader='varying vec3 shell;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n shell=position;')
  shader.fragmentShader='uniform float tide; varying vec3 shell;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 uv=shell.xz+shell.y*0.7;
   float ripple=sin(uv.x*1.8+sin(uv.y*.7+tide))+cos(uv.y*1.4+sin(uv.x+tide*.56));
   diffuseColor.a+=.11*pow(max(0.,1.-abs(ripple)),7.);
  `)
 }
 function harbor(z,route){
  const u=z%1280,x=2.55,ink=0x132745,white=0xfff4df,cyan=0x48ffed,gold=0xffb82d,red=0xf55835
  if(u>=1122&&u<1198){
   parkSurface=route.park
   for(let j=0;j<18;j++)shape(bankStrip,-4.97+(j+.5)*.255,.012,z+1,.256,1,2.005,j===0||j===16?gold:j===8?cyan:0x97aac0,0,0,0,true)
   parkSurface=null
  }
  if(u===1124||u===1158||u===1194){
   const title=u===1124?'港湾   07   ↗':u===1158?'RMB   ·   SKY LINE':'↓   FERRY'
   sign(center(z)+x,road(z)+(u===1124?4.7:8),z,4.5,.94,title,'#095669')
  }
  const f=route.port(z,x)
  if(f){
   const truck=u>=1136&&u<1144,bus=u>=1144&&u<1156,ac=u>=1198&&u<1208
   const canopy=u>=1208&&u<1218,ship=u>=1222,steps=u>=1156&&u<1172
   const h=f.h
   if(bus||truck){
    path(x,h*.5,z+1,2.68,h-.08,1.998,truck?0x1e8299:white)
    path(x,.54,z+1,2.73,.54,2.004,truck?ink:red)
    for(const s of [-1,1]){
     if(bus){
      path(x+s*1.35,1.94,z+1,.036,1.14,1.94,ink)
      path(x+s*1.372,2.26,z+1,.024,.37,1.7,0x7cc6da)
     }else for(let i=0;i<6;i++)path(x+s*1.35,1.82,z+i/3,.05,1.83,.08,cyan)
     if([1136,1142,1144,1154].includes(u)){
      shape(ball,x+s*1.29,.48,z+1,.38,1.04,1.04,ink,0,0,0,true)
      shape(ball,x+s*1.43,.48,z+1,.16,.64,.64,0xafbaca,0,0,0,true)
     }
    }
    if(u===1144){path(x,1.98,z-.01,2.54,1.25,.04,ink);path(x,2.43,z-.05,1.6,.19,.04,gold)}
   }
   if(ac){
    for(const side of [-1,1]){
     for(let j=0;j<9;j++)path(x+side*.87,h+.023,z+.26+j*.18,.62,.025,.072,0x46566e)
     path(x+side*.45,h+.025,z+1,.037,.028,1.75,0x8393a5)
    }
    path(x,h-.67,z+1,2.72,1.28,1.96,white)
    for(const s of [-1,1]){
     shape(ball,x+s*1.36,h-.68,z+1,.09,1.08,1.08,ink,0,0,0,true)
     for(let i=-3;i<=3;i++)path(x+s*1.426,h-.67+i*.13,z+1,.035,.028,1.04,white)
    }
    path(4.64,3.24,z+1,1.23,6.48,2.02,0x405474)
    path(3.99,5.55,z+1,.054,1.2,1.7,0xffc585)
   }
   if(canopy)path(x,h-.27,z+1,2.73,.5,2,red)
   if(ship){
    path(x,-1.64,z+1,2.72,3.2,2.03,ink)
    if(u<1234){
     path(x,h*.48,z+1,2.72,h*.96,2.01,white)
     path(x,h*.46,z+1,2.75,.36,2,ink)
     for(const side of [-1,1]){
      path(x+side*1.32,h+.36,z,.048,.78,.05,white)
      path(x+side*1.32,h+.75,z+1,.068,.06,2.01,red)
     }
     if(u===1222)for(const side of [-1,1]){
      path(x+side*1.05,1.63,z-.06,.22,.23,.09,red)
      path(x+side*.58,1.29,z-.06,.68,.48,.09,ink)
     }
    }
    path(x,h-.22,z+1,2.74,.36,2.01,0x985132)
    if(u<1234){
     path(4.58,2.15,z+1,1.18,4.3,2.02,white)
     path(3.97,3.45,z+1,.05,.92,1.75,ink)
     path(4.58,4.3,z+1,1.25,.13,2.01,red)
    }
   }
   parkSurface=(s)=>route.port(s,x)?.h??(u>=1244?0:h)
   shape(bankStrip,x,.009,z+1,2.74,1,2,steps?0x394765:canopy?u%4?white:red:ship?0xca8150:truck?0x287d8d:bus?0xd55333:ac?white:ink,0,0,0,true)
   for(const s of [-1,1])path(x+s*1.29,.027,z+1,.083,.03,2.004,cyan,0,true)
   if(bus||truck)for(const s of [-1,1]){
    path(x+s*.99,.021,z+1,.31,.02,1.81,truck?0x1a4356:0xe68661)
    for(let j=0;j<7;j++)path(x+s*.99,.037,z+.21+j*.25,.25,.022,.058,ink)
   }
   if(steps||ship)for(let j=0;j<5;j++)path(x,.018,z+j*.4,2.48,.022,.04,steps?gold:0x824734)
   if(u<1136||u===1146||u===1212)for(const s of [-1,1])path(x+s*.39,.032,z+1,.9,.025,.16,gold,0,true)
   parkSurface=null
  }
  if(u>=1156&&u<1198){
   parkSurface=s=>route.lineHeight(s)
   for(const d of [.5,1.5]){
    path(x,-.05,z+d,.124,.108,1.013,ink)
    path(x,.009,z+d,.083,.024,1.013,u<1172?gold:cyan,0,true)
   }
   parkSurface=null
   if(u<1172)path(x,f.h+.35,z,.093,.7,.1,ink)
   if(u===1172||u===1196){
    path(4.5,3,z,.21,6,.23,gold)
    path(3.51,route.lineHeight(z)-.17,z,2,.13,.16,ink)
   }
  }
 }
 function marina(z,route){
  const u=z%1280,baseX=center,baseY=road
  center=s=>baseX(s)+route.fork(s);road=s=>route.height(s,true)
  const navy=0x102844,cyan=0x79ffff,gold=0xffb948,ivory=0xfff1d0
  const board=(x,y,w,h,text,color,a=0)=>sign(center(z)+x,road(z)+y,z,w,h,text,color,a)
  const tube=u>=960&&u<1120,inside=u>=840&&u<960
  if(route.expansion(z,true)?.id==='maintenance'){
   const amber=0xffbc55,blue=0x16425a
   for(const side of [-1,1]){
    path(side*5.71,.46,z,.18,.9,2.01,blue)
    path(side*5.85,.96,z,.16,.1,2.02,amber,0,true)
    if(u%8===0){
     path(side*6.14,.92,z,.72,1.75,1.28,0x375970)
     for(let i=0;i<3;i++)path(side*5.76,.55+i*.35,z,.04,.12,.86,i===2?0x6bffe4:amber,0,true)
     path(side*6.3,2.3,z,.14,4.55,.14,blue)
    }
   }
   if(u===1040||u===1064)board(1.25,4.8,4.0,.77,u===1040?'地铁检修区':'升降梁  ·  低姿','#735028')
  }
  if(u>=1122&&u<1246)harbor(z,route)
  if(u===804)board(5,6,7,1.24,'海底都市  ↗','#007575')
  if(tube){
   // The pressure corridor gradually opens from the enclosed metro into a glass ocean vault.
   const reveal=clamp((u-960)/18,0,1)*clamp((1120-u)/12,0,1)
   if(u===960||u===978||u===1108||u===1118){
    for(let j=-9;j<=9;j++){
     const a=j*Math.PI/18
     path(7.25*Math.sin(a),.3+7.25*Math.cos(a),z,1.45,.45,.8,navy,-a)
     path(7.02*Math.sin(a),.3+7.02*Math.cos(a),z,1.3,.11,.22,0x54d7eb,-a,true)
    }
    if(u===978)board(-3.55,4.75,2.8,.67,'检修捷径  ↑','#735028')
    if(u===960||u===1108)board(0,5.6,6.4,.76,u===960?'海底连廊  ·  PRESSURE LOCK':'海底出口  ·  ASCENT','#10384d')
   }
   if(u%80===0){
    const panel=new T.PlaneGeometry(1,1,24,40),p=panel.attributes.position
    for(let i=0;i<p.count;i++){
     const a=p.getX(i)*Math.PI,s=z+39+80*p.getY(i)
     p.setXYZ(i,center(s)+7.24*Math.sin(a),road(s)+.3+7.24*Math.cos(a)-target.position.y,-s-target.position.z)
    }
    target.add(new T.Mesh(panel,domeGlass))
    const water=new T.PlaneGeometry(1,1,56,80),q=water.attributes.position,colors=[]
    for(let i=0;i<q.count;i++){
     const a=q.getX(i)*Math.PI,s=z+39+80*q.getY(i),depth=Math.pow(Math.max(0,Math.cos(a)),.74)
     q.setXYZ(i,center(s)+14*Math.sin(a),road(s)+.3+14*Math.cos(a)-target.position.y,-s-target.position.z)
     const c=C(0x082c4c).lerp(C(0x4aaec3),depth)
     const mottled=.82+.10*Math.sin(a*8+s*.19)+.065*Math.sin(s*.43+a*15)+.04*Math.sin(s*.93-a*26)
     c.multiplyScalar(mottled)
     c.lerp(C(0x82d9dc),Math.pow(Math.max(0,Math.sin(a*12+s*.13)),13)*depth*.18)
     colors.push(c.r,c.g,c.b)
    }
    water.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const sea=new T.Mesh(water,oceanShell);sea.name='Ocean water volume';target.add(sea)
   }
   parkSurface=route.park
   for(let j=-12;j<12;j++)shape(bankStrip,(j+.5)*.425,.028,z,.425,1,2,j===-12||j===11?cyan:j===3?gold:j%4===0?0x296384:0x245775,0,0,0,true)
   // Continuous service-line paint follows the same curved bank surface.
   if(u>=980&&u<1084){for(const x of [-4.45,-2.65])shape(bankStrip,x,.035,z,.09,1,2.01,0xffb86a,0,0,0,true,true)
    if(u%8===0)for(const x of [-4.2,-2.9])shape(cube,x,.042,z,.19,.018,.72,0xffb86a,0,x<-3.5?-.62:.62,0,true,true)}
   parkSurface=null
   path(0,-.37,z,10.2,.7,2,navy)
   // Two concentric vaults. The open space between ribs reveals the moving shoals.
   for(let j=-9;j<=9;j++){
    const a=j*Math.PI/18,s=Math.sin(a),c=Math.cos(a)
    if(reveal<1)path(7.42*s,.3+7.42*c,z,1.4,.32,2.02,0x16394f,-a)
    if(reveal===1&&u%8===0&&j%3===0){
     const h=7+2*Math.cos(j*.31)
     path(11.4*s,h,z,.15,2.7,1.35,0x4399ad,-a,true)
     for(let k=0;k<3;k++)path(13.75*s,.3+13.75*c,z+.32*k,.08,.045,1.35,0x73c6ce,-a+.17*Math.sin(u*.21+k),true)
    }
    if(u%12===0||u===960){
     path(7.3*s,.3+7.3*c,z,1.33,.31,.36,navy,-a)
     path(7.12*s,.3+7.12*c,z,1.3,.055,.085,cyan,-a,true)
    }
   }
   if(u%6===0)for(const side of [-1,1]){
    const x=side*(8.5+rnd()*3)
    for(let i=-2;i<=2;i++){
     const h=1.1+rnd()*3.8
     path(x+i*.57,h*.5-.46,z+i*.39,.21,h,.28,i%2?0xff637c:0xffbb77,-i*.29)
     shape(ball,x+i*.6,2+5*rnd(),z+i*.36,.14,.16,.14,cyan,0,0,0,true)
    }
   }
   for(const side of [-1,1]){
    path(side*9,-.53,z,8,.66,2.02,0x17475c)
    path(side*13.2,5.2,z,.26,10.5,2.04,0x0a3855)
    path(side*7.23,.42,z,.14,1.24,2.04,navy)
    path(side*7.18,1.07,z,.16,.07,2.02,cyan)
    if(u%8===0){
     for(let i=0;i<3;i++){
      shape(ball,side*(9.2+i*.95),-.17,z+i*.53,1.9,1.1+i*.34,2.05,0x25516a,0,.34*i,0)
     }
     for(let i=0;i<6;i++){
      const y=.45+i*.64,x=side*(9.6+.25*Math.sin(i*.6))
      path(x,y,z+.16*i,.11,.74,.16,0x2b807d,side*.12)
      shape(ball,x+side*.38*Math.sin(i*2.1),y+.12,z+.16*i,.19,.97,.42,i%2?0x287f79:0x47a895,0,0,-side*.52*Math.cos(i))
     }
    }
    path(side*3.5,6.63,z,.085,.055,2.04,ivory)
   }
  }else{
   const extra=inside?route.pavement(z).branch-5.1:0
   if(inside)widthWarp=s=>route.pavement(s).branch/5.1
   path(0,-.45,z,10.2,.89,2.04,inside?0x536886:0x455b71)
   widthWarp=null
   if(inside){
    const shop=u<880
    path(0,7.36,z,16+extra*2,.46,2.04,navy)
    if(u%10===0)path(0,6.97,z,15+extra*2,.39,.52,0x586886)
    for(const r of [-1,1]){
     path(r*(6.15+extra),-.23,z,2.2,.48,2.02,0x8e9aab)
     path(r*(7.25+extra),3.5,z,.21,7.4,2.03,0x28425a)
     path(r*3.4,6.69,z,.33,.095,1.94,ivory,0,true)
     path(r*(4.87+extra),.018,z,.13,.028,2,gold)
     if(u%8===0){
      path(r*(6.94+extra),3.42,z,.43,6.9,.49,0xe6ceaa)
      const id=(u/8+(r+1))%4
      board(r*(6.79+extra),4.17,6.4,1.22,shop?['潮風マート','ラムネ','珈琲店','鮨 みなと'][id]:'潮見   M 07',shop?['#03906e','#c84268','#b35833','#4649ae'][id]:'#007689',-r*1.57)
      for(let j=-2;j<=2;j++){
       path(r*(7.04+extra),1.82,z+j*1.32,.18,2.94,1.25,shop?0xffce8a:0x497290)
       path(r*(6.89+extra),1.37,z+j*1.32,.19,.17,1.32,navy)
      }
      if((r===-1||shop)&&!(r===-1&&u>=856&&u<880)){
       path(r*(6.27+extra),1.18,z,1,2.35,1.28,shop?0xf25344:0x30afbf)
       for(let j=-2;j<=2;j++)path(r*(5.75+extra),1.65+j*.22,z,.056,.154,1.07,j===-2?navy:ivory)
      }
     }
    }
    if(u===848||u===880||u===936)board(0,5.89,6.1,1.02,u===848?'↓  地下鉄   M07':u===880?'2   湾岸線  →':'↑  海底回廊','#13345a')
    if(u>=856&&u<880){
     // Recessed escalator beside the stairs.
     for(let j=0;j<5;j++)path(-6.22-extra,.06+(880-u-j*.4)*.131,z-.8+j*.4,1.52,.22,.4,0xa5b6c1)
     for(const x of [-7,-5.46])path(x-extra,1+(880-u)*.131,z,.087,.12,2.04,navy,.0)
    }
    if(u>=854&&u<956){
     // Both tracks are a contrasting, continuous bed with visible sleepers and rails.
     path(-4.6,.009,z,3.64,.018,2.04,0x29394d)
     for(const x of [-5.6,-3.6])path(x,.046,z,.09,.07,2.04,0x99a9b8)
     if(u%4===0)path(-4.6,.026,z,2.4,.045,.22,0x435267)
    }
    if(u>=880&&u<946){
     parkSurface=route.park
     for(let i=0;i<9;i++)shape(bankStrip,-8.85+(i+.5)*.2,.023,z,.201,1,2.04,i===0||i===8?gold:0x627a78,0,0,0,true)
     parkSurface=null
     if(u===882||u===906)board(-7.75,4.75,2.5,.6,'↑  登车坡道','#356e60')
    }
    if(!shop){
     path(1.14,.014,z,.16,.024,2,gold)
     for(const x of [2,4])path(x,.037,z,.09,.07,2,0x7b93a8)
     if(u%4===0)path(3,.026,z,2.4,.046,.22,0x243c54)
     // Flush elastic launch pads: distinct from the cyan horizontal boost lanes.
     if(metroLaunchZones.some(([a,b])=>u>=a&&u<b)){
      path(.31,.032,z,1.1,.035,2.01,0x254d45)
      for(const side of [-1,1])path(.31+side*.5,.057,z,.055,.012,2.01,0x9aef83,0,true)
      for(const side of [-1,1])shape(cube,.31+side*.22,.066,z,.11,.014,.62,0xe9ff9e,0,side*.68,0,true,true)
     }
     if(u===898||u===918)board(.3,5.12,2.4,.57,'↑  弹跳板','#3d7751')
    }
   }else if(u>=1120&&u<1240){
    path(9,.46,z,4.4,.83,2.02,0x425678)
    for(const x of [8,10])path(x,.94,z,.09,.14,2.02,ivory)
    path(9,5.5,z,.037,.045,2.03,navy)
    if(u%12===0){
     path(11.12,1,z,.29,9,.32,navy)
     path(9.57,5.64,z,3.34,.15,.17,navy)
     path(9,-7,z,1.7,14,1.4,0x778aa2)
    }
    if(u===1136){
     for(let j=0;j<10;j++)path(5.42,j*.36,z,.21,.36,.21,j%2?gold:navy)
     for(const r of [-1,1])path(5.42,3.7,z,2,.24,.21,gold,r*.7)
     path(5.42,2.93,z-.17,1.16,.41,.21,0xff4747)
     for(const j of [-1,1])path(0,.02,z+j*.7,10,.04,.1,navy)
    }
    path(52,-12,z,141,.14,2.04,u%8?0x147e98:0x20869c)
    for(let i=0;i<6;i++)path(15+rnd()*70,-11.9,z,1+rnd()*8,.02,.14,0x82d8db)
    if(u===1170||u===1210){
     path(0,14,z,12,.94,1.4,ivory)
     for(const r of [-1,1])path(5.55*r,3,z,.93,26,1.48,ivory)
    }
    if(u>=1150&&u<1230)for(const r of [-1,1]){
     const h=s=>6+8*((s%40-10+40)%40/20-1)**2
     shape(cube,r*5.54,h(u),z,.16,.16,Math.hypot(2,h(u+1)-h(u-1))+.18,gold,Math.atan((h(u+1)-h(u-1))/2),0,0,true)
     path(r*5.54,h(u)/2,z,.067,h(u),.067,ivory)
    }
    if(u===1170||u===1200){
     const x=u===1170?-62:51
     path(x,-10,z,27,4,7,navy);path(x+5,-6.89,z,7,3,5,ivory)
     for(let j=-3;j<1;j++)path(x+j*3,-7,z,2.86,2,5,j%2?gold:0xfe5c51)
    }
   }
  }
  for(const r of route.street(z)){
   if(z<r.z||z>=r.z+r.len)continue
   path(r.x,r.h,z,.113,.115,2.01,gold)
   if(z%4===0)path(r.x,r.h-.39,z,.09,.78,.1,ivory)
  }
  if(!inside)for(const r of [-1,1]){
   if(r<0&&route.pavement(z).joined)continue
   const h=route.park(z,r*5.1)
   path(r*5.15,h+.48,z,.13,.96,2.03,navy)
   path(r*5.15,h+.98,z,.16,.09,2.03,cyan,0,true)
  }
  center=baseX;road=baseY
 }
 // A curve sign is a small independent baked object, not part of the road batch.
 // This lets the chase boom avoid occluding the rider without hiding solid terrain.
 function turnSign(z,x,bank,branch){
  const root=new T.Group();root.name='弯道指示牌'
  root.position.set(center(z)+x,road(z)-target.position.y,-z-target.position.z)
  root.userData.turnSign={z,branch}
  const coords=[],rgb=[]
  const part=(px,py,pz,w,h,d,c,turn=0)=>{
   m.compose(t.set(px,py,pz),q.setFromEuler(eu.set(0,0,turn)),scale.set(w,h,d))
   const col=C(c),a=cube.attributes.position,idx=cube.index
   for(let i=0;i<idx.count;i++){v.fromBufferAttribute(a,idx.getX(i)).applyMatrix4(m);coords.push(v.x,v.y,v.z);rgb.push(col.r,col.g,col.b)}
  }
  const h=branch?1.42:1.31
  part(0,h,0,branch?.93:.99,branch?.95:1.02,.09,branch?0x17364b:0x151f35)
  for(const r of [-1,1])part(0,h+.15*r,.071,.59,.165,.046,branch?0xfff2c9:0xffcb43,r*bank*.62)
  part(0,branch?.87:.53,0,.073,branch?.87:.97,.073,branch?0x126579:0xfff2c9)
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  root.add(new T.Mesh(geo,plain));target.add(root)
 }
 function passRoad(z,p,route){
  const u=z%1280,d=z%160,inner=u<480,seaBlue=0x126579,ivory=0xfff2c9,orange=0xff6937
  const bank=inner?-1:1
  // Inlaid edge stripes and changing chevrons mark the apex from either route.
  if(d>=46&&d<=116&&d%8===0){
   path(3.96,.026,z,.55,.028,3.98,ivory)
   path(3.96,.026,z+4,.55,.028,3.98,orange)
  }
  if(d===10){
   path(-4.99,2.7,z,.16,5.38,.16,metal)
   path(0,5.16,z,10.2,.14,.14,metal)
   sign(center(z)-2.4,road(z)+4.74,z,4.64,1.13,inner?'主 路   ↑':'灯塔岬   ↑','#194568')
   sign(center(z)+2.4,road(z)+4.74,z,4.64,1.13,inner?'近 道   ↗':'滑板公园  ↗','#007d79')
  }
  if(p.gap>0){
   const cx=center,cy=road
   center=t=>cx(t)+route.fork(t);road=t=>route.height(t,true)
   const w=p.branch
   path(0,-.42,z,2*w+.13,.81,2.016,0x3b5a69)
   const left=p.joined?Math.max(-w,2.0-p.gap):-w
   path((w+left)/2,.002,z,w-left,.022,2.012,inner?0x9e5344:0x257e85)
   const court=u>=518&&u<=586
   if(court){
    // Adjacent strips share the same edge coordinates and longitudinal samples.
    // The painted lines are part of the riding surface, with no stacked boxes.
    parkSurface=route.park
    for(const side of [-1,1]){
     for(let i=1;i<bankCuts.length;i++){
      const a=bankCuts[i-1],b=bankCuts[i],x=(a+b)*.5
      const c=x>3.18?orange:x>2.43?0x267898:x>2.35?ivory:0x48a8ac
      shape(bankStrip,x*side,.024,z,b-a,1,2,c,0,0,0,true)
     }
     path(side*3.48,.082,z,.116,.115,2,0xffcd66)
     path(side*3.6,-1.05,z,.025,2.14,2,seaBlue)
    }
    parkSurface=null
   }else if(u>=588&&u<=598){
    parkSurface=(s,x)=>route.park(Math.min(s,z-u+598.9999),x)
    for(let i=0;i<12;i++)
     path(.1+(i+.5)*.225,-.007,z,.225,.084,2,i===0||i===11?ivory:orange)
    for(const side of [-1,1])path(1.45+.61*side,.051,z,.074,.017,2,ivory)
    parkSurface=null
    if(u===598)path(1.45,.55,z+.962,1.35,1.1,.072,seaBlue)
   }
   if(u>=606&&u<=620){
    path(1.45,.73,z,.119,.1,2,orange)
    path(1.45,.783,z,.093,.018,2,ivory)
    if(u%4===2||u===620){
     path(1.45,.35,z,.092,.7,.095,seaBlue)
     path(1.45,.058,z,.35,.076,.25,orange)
    }
   }
   for(const r of [-1,1]){
    if(r<0&&p.joined)continue
    const edge=r<0?-w:Math.max(w,4.8-p.gap)
    path(edge-r*.33,.024,z,.115,.02,2.012,ivory)
    const rim=court?route.park(z,edge):0
    path(edge,(.98+rim)/2,z,.14,.98+rim,.14,ivory)
    if(court){
     parkSurface=route.park
     path(edge,.91,z,.14,.1,2,ivory)
     parkSurface=null
     if(u%12===0){
      path(edge,1.93,z,.08,3.86,.08,seaBlue)
      path(edge,3.56,z,.065,.82,1.48,r>0?orange:0x145493)
      for(const dy of [0,.2])path(edge-r*.05,3.44+dy,z,.04,.08,1.02,ivory)
     }
     continue
    }
    for(const h of [.31,.91])path(edge,h,z,.14,.105,2.02,h>.5?ivory:seaBlue)
   }
   if(!p.joined&&d%10===0)path(0,-10,z,1.3,19.4,1.51,0x536476)
   if(!p.joined){
    path(-w+.16,.025,z,.15,.021,2.015,inner?0xffb432:0x45e6de)
    if(!court&&d%6===0){
     const side=bank*(w-.06)
     turnSign(z,side,bank,true)
    }
    if(!court&&d%8===0)for(const r of [-1,1])shape(cube,r*.27,.029,z,.11,.018,.87,0xffedb2,0,r*.69,0,true)
   }
   if(d>=20&&d<=40&&d%4===0)for(const r of [-1,1])shape(cube,.73+r*.26,.033,z,.11,.023,.82,ivory,0,r*.78,0,true)
   center=cx;road=cy
  }
  if(d%6===0&&d>=16&&d<=132){
   const side=p.joined?-1:bank
   const x=side*4.52
   turnSign(z,x,bank,false)
  }
  if(d%4===0){
   path(-4.92,.72,z,.11,1.45,.11,seaBlue)
   for(const h of [.42,1.21])path(-4.92,h,z,.1,.11,4.02,ivory)
  }
  if(d%8===0){
   path(-4.04,.023,z,.43,.027,4.01,orange)
   path(-4.04,.023,z+4,.43,.027,4.01,ivory)
  }
  if(d%20===0){
   const x=center(z)-8.9
   tree(x,road(z)-.3,z,true)
   path(-9,-2.72,z,6.5,5,20.12,0x527d62)
  }
  if(d===80&&!inner){
   const x=center(z)-19,y=road(z)
   shape(new T.CylinderGeometry(1.44,2.56,25,24),x,y+1,z,1,1,1,ivory)
   for(const h of [3,9])shape(new T.CylinderGeometry(1.85,2.03,2.1,24),x,y+h,z,1,1,1,0xda3929)
   for(const h of [13.5,16.2])shape(rod,x,y+h,z,4.4,.4,4.4,metal)
   shape(rod,x,y+14.8,z,2.74,2.5,2.74,0xffda68)
   shape(new T.ConeGeometry(2.38,1.9,16),x,y+17.23,z,1,1,1,0xcf3b2a)
  }
 }
 // Expansion props are entirely outside the playable road envelope; road
 // interactions themselves come from the canonical section/obstacle definitions.
 // The raised lantern street uses the same longitudinal samples as the riding surface.
 function lanternStreet(route,z,p){
  const d=z%160,ink=0x222441,coral=0xee5365,cream=0xffe197
  if(d===0)sign(center(z)+2.6,road(z)+4.15,z,4.4,.96,'星灯高街  ↗','#a72f53')
  if(!p.gap)return
  const cx=center,cy=road
  center=s=>cx(s)+route.fork(s);road=s=>route.height(s,true)
  const left=p.joined?Math.max(-p.branch,3-p.gap):-p.branch
  path((left+p.branch)/2,-.16,z,p.branch-left,.32,2.02,0x783950)
  for(const side of [-1,1]){
   if(side<0&&(p.joined||p.gap<10.5))continue
   const edge=side*5.24
   path(side*4.8,.02,z,.12,.03,2.01,cream,0,true)
   path(edge,.74,z,.15,.16,2.03,coral)
   if(d%4===0)path(edge,.4,z,.18,.85,.18,ink)
   if(d%8===0&&d>=40&&d<=120){
    path(edge,2.8,z,.21,5.6,.21,ink)
    path(edge,5.4,z,1.06,.24,.63,coral)
    path(edge,4.82,z,.16,.35,.16,cream)
   }
   if(side>0&&d>=40&&d<=120&&d%8===0){
    path(7.6,-1,z,4,8,7.9,ink)
    path(5.56,1.72,z,.08,1.42,6.7,0xffbb78,0,true)
    path(6.8,3,z,3.45,.28,8,0x244757)
    for(let j=-3;j<=3;j++)path(5.48,1.7,z+j,.12,1.6,.11,coral)
   }
  }
  if(d%16===0&&d>=48&&d<=112){
   path(0,5.72,z,11.8,.27,.31,coral)
   for(let i=-4;i<=4;i++){
    const y=5.12+.02*i*i
    shape(ball,i*1.02,y,z,.59,.78,.59,i%2?cream:coral,0,0,0,true)
    path(i*1.02,y-.48,z,.09,.26,.09,cream,0,true)
   }
  }
  for(const r of route.street(z)){
   if(z<r.z||z>=r.z+r.len)continue
   const len=Math.min(2,r.z+r.len-z)
   path(r.x,r.h-.05,z+len/2,.16,.1,len,0x79ffed,0,true)
   if((z-r.z)%4===0)path(r.x,.36,z,.09,.72,.09,cream)
  }
  center=cx;road=cy
 }
 function expansionDetails(route,z){
  const region=route.expansion(z),u=z%1280
  if(region?.id==='mountain'){
   const rock=0x607578,green=0x50876b,cream=0xffdc9b
   path(-10.8,-.55,z,7.2,2.5,2.02,rock)
   path(-7.3,.35,z,.42,1.55,2.02,0x889599)
   path(-7.3,1.16,z,.54,.12,2.02,cream)
   if(z%4===0){path(-7.5,2.27,z,.14,2.2,.14,0x3b5363);path(-7.5,3.3,z,.15,.08,4.01,cream)}
   if(z%10===0){
    for(let k=0;k<4;k++)shape(foothill,center(z)-14.2-k*3.1,road(z)+.5+k*2.1,z+k*1.6,6.6,6.2+k*2.1,10.6,k%2?rock:green)
    if(z%20===0)tree(center(z)-10.8,road(z)+1,z,false)
   }
   if(u===168||u===336||u===416)sign(center(z)-6.55,road(z)+3.25,z,3.5,.75,'云岭  ·  山道','#346259')
   if(u>=176&&u<=194&&u%4===0)path(-3.77,.04,z,.14,.02,3.92,0xffc369,0,true)
  }else if(region?.id==='construction'){
   const steel=0x4c5867,amber=0xffa43a,concrete=0x9fafa9
   path(-8.7,-.14,z,5.2,.29,2.01,concrete)
   path(-7.2,.85,z,.17,1.72,2.01,steel)
   path(-7.08,1.19,z,.10,.22,2.01,amber,0,true)
   if(z%4===0){path(-7.1,2.16,z,.12,2.45,.12,steel);path(-7.1,3.3,z,.14,.12,4.01,steel)}
   if(z%8===0){
    for(const x of [-10.4,-8.1])path(x,2.9,z,.16,5.8,.16,steel)
    for(const h of [2.7,5.6])path(-9.25,h,z,2.7,.18,2,amber)
    path(-9.25,4.15,z,3.26,.13,.12,steel,-.92)
    for(let i=0;i<3;i++)path(-12.1,.23+i*.3,z,2.1,.26,1.64,concrete)
   }
   if(u===674||u===734){
    for(const x of [-13,-12.2])path(x,7,z,.2,14,.2,amber)
    for(let i=1;i<=12;i++){path(-12.6,i*1.1,z,1.02,.12,.22,steel);path(-12.6,i*1.1,z,1.42,.13,.14,amber,.73)}
    path(-10,13.8,z,7.4,.36,.55,amber);path(-10,14.34,z,6.9,.14,.2,steel)
    path(-7.8,11,z,.05,5.2,.08,steel);path(-7.8,8.3,z,.37,.27,.37,amber)
   }
   if(u===686||u===722)sign(center(z)-6.5,road(z)+2.75,z,3.2,.74,u===686?'施工區  ·  跳':'施工區  ·  蹲','#9f5827')
   if(u>=684&&u<=756&&u%4===0)for(const x of [-4.18,4.18])path(x,.014,z,.2,.019,1.86,amber,0,true)
  }
 }
 function* buildBlock(route,n){
  const start=n*blockSize,end=start+blockSize
  const {spots,cars,area}=route.section(n)
  const bends=route.pavement(start).bend,slalom=start%1280>=160&&start%1280<320
  const region=route.landmark(start),label=route.label(start)
  const graph=route.network(start)
  const ocean=start%1280>=800,bridge=ocean||region==='bridge',tunnel=!ocean&&region==='tunnel',mountain=!ocean&&region==='mountain',crossing=!ocean&&region==='crossing'
  seed=mixSeed(route.seed,n+812)
  target=new T.Group()
  target.userData.street=n
  target.userData.shopping=area===2
  // Keep float32 vertex data local even when the camera is kilometers from the start.
  target.position.set(0,road(start),-start)
  for(let z=n===0?-16:start;z<end;z+=2){
   path(0,-2.55,z,bends?9.65:17,5,2.012,0x687389)
   const pavement=route.pavement(z)
   expansionDetails(route,z)
   path(0,-.046,z,2*pavement.main,.092,2.01,tunnel?0x323f55:0x536680)
   const local=z-start
   const lantern=route.expansion(z,true)?.id==='lantern'
   const split=lantern||ocean||bends||(pavement.shop?z%160>=20:bridge&&z>=640)
   if(ocean){
    if(area===2&&z%10===0)house(-1,z,Math.abs(z/10))
    if(z%1280>=804)marina(z,route)
   }
   else if(lantern)lanternStreet(route,z,pavement)
   else if(bends)passRoad(z,pavement,route)
   else if(split&&pavement.shop&&route.expansion(z,true)?.id!=='roof')arcade(graph.links[1],z,pavement,route)
   else if(split){
    const offset=route.fork(z)
    if(offset>.001){
     const mainCenter=center,mainRoad=road
     const roofZone=route.expansion(z,true)?.id==='roof'
     center=d=>mainCenter(d)+route.fork(d)-offset
     if(roofZone)road=d=>route.height(d,true)
     path(offset,-.33,z,10.3,.64,2.06,0x446580)
     path(offset,-.045,z,2*pavement.branch,.088,2.04,0x536680)
     for(const r of [-1,1]){
      path(offset+4.34*r,.015,z,.11,.022,2.05,0xf5fbfb)
      if((!pavement.joined||r>0)&&!(r>0&&z%1280>=702&&z%1280<716)){
       path(offset+5*r,.61,z,.08,1.22,.09,white)
       path(offset+5*r,1.16,z,.11,.09,2.05,0x387b83)
      }
     }
     if(z%6===0)path(offset,.014,z,.12,.024,1.9,0x97fff3)
     const u=z%1280,span=route.span(z)
     const mint=0x4ef8dc,orange=0xff9134,pink=0xff5489,steel=0x213658
     if(u===668&&!roofZone){
      sign(center(z)+offset-3,road(z)+3.9,z,3.51,.92,'←  滨街','#157c87')
      sign(center(z)+offset+1.55,road(z)+3.9,z,5.2,.92,'P   停车楼   ↑','#bc542d')
     }
     if(span){
      const grade=road,{left,right,id,start:a,end:b}=span
      const roofLink=id==='roofLink',walk=id==='walk',awning=id==='awning',terrace=id==='terrace'
      const color=roofLink?0xff87cc:awning?pink:walk||terrace?mint:orange
      const mid=offset+(left+right)/2,width=right-left
      // Evaluate in the current 1280 m tile. Clamp both ends at each deck seam.
      road=d=>grade(d)+span.h(clamp((u+d-z-a)/(b-a),0,1))
      path(mid,-.147,z,width,.284,2.008,steel)
      path(mid,-.031,z,width,.062,2.006,roofLink?0x8f5678:walk?0x397488:terrace?0x397372:0x515670)
      if(awning){
       for(let j=0;j<12;j++){
        const x=offset+left+width*(j+.5)/12
        path(x,.008,z,width/12,.017,2.012,j%2?0xff6482:0xffe1ae)
        if(u===776)path(x,-.13,z+.94,width/12,.29,.12,j%2?pink:white)
       }
      }
      for(const side of [-1,1]){
       const x=mid+side*(width*.5-.122)
       path(x,.013,z,.19,.028,2.015,color)
       path(x,-.175,z,.26,.072,2.02,color)
       if(walk){
        path(x,.04,z,.28,.082,2.01,steel)
        path(x,-.31,z,.31,.058,2.01,white)
        if(side<0){
         path(x,.53,z,.082,1.05,.077,steel)
         path(x,1.05,z,.088,.083,2.01,mint)
        }
       }
       if(!walk&&!awning&&u%4===0)path(x-side*.45,-.306,z,.56,.024,.36,0xfff1af)
       if(u>=702&&u<=712||u>=740&&u<=752){
        const lane=u>=740?.55:.35
        shape(cube,offset+lane+side*.42,.033,z,.22,.028,1.19,color,0,side*.8,0,true)
       }
      }
      if(terrace||id==='garage'){
       if(u%4===0)path(offset+3.64,.013,z,2.38,.022,.105,white)
       if(u%4===2)path(offset-3.72,.013,z,2.29,.022,.104,white)
      }
      if(u===712||u===752||u===734||u===760)path(mid,.038,z,width,.022,.232,color)
      if(u===706)sign(center(z)+offset-3.12,road(z)+3.82,z,3.29,.75,'连廊  ↖','#167c83')
      if(roofLink){
       for(const side of [-1,1])path(offset+2.65+side*.4,.045,z,.19,.026,1.16,0xffd5ee,side*.64,true)
       if(u===754)sign(center(z)+offset+3.05,road(z)+3.5,z,3.4,.72,'天台捷径  ↑','#93416f')
      }
      road=grade
     }
     if(u===708){
      sign(center(z)+offset+3.4,road(z)+9.15,z,3.32,.76,'P   ↻   右线','#1c5885')
      for(let j=0;j<112;j++){
       const t=(j+.5)/112,p=route.spiral(z,t)
       const piece=(r,h,w,d,c)=>{const q=route.spiral(z,t,r)
        box(q.x,q.y+h,q.s,w,.12,d,c,-.098,-p.a,0)}
       piece(0,-.062,3.18,.634,0x374565)
       for(const side of [-1,1]){
        piece(side*1.39,.004,.086,.619,side<0?orange:mint)
        if(j>10&&j<101){
         piece(side*1.52,.63,.08,.626,white)
         if(j%4===0){const q=route.spiral(z,t,side*1.52);box(q.x,q.y+.29,q.s,.074,.67,.074,steel)}
        }
       }
       if(j%4===1)piece(0,-.045,.095,.44,white)
      }
     }
     if(u>=680&&u<=752&&(u<694||u>722)&&!roofZone){
      // Open parking bays: vehicles sit beyond the playable street width.
      const x=offset+8.21
      path(x,-2.84,z,5.79,5.59,2.01,steel)
      for(const level of [0,2.8,5.6]){
       path(x,level-.166,z,5.89,.32,2.014,0x344364)
       path(x-2.953,level-.104,z,.048,.104,2.014,level===5.6?orange:mint)
       if(u%6===0){
        path(x-2.66,level+1.22,z,.29,2.61,.31,steel)
        path(x-2.67,level+.56,z,.31,.22,.33,orange)
        path(x-1.68,level+2.39,z,1.94,.056,.13,white)
       }
       if(u%12===2&&Math.floor(u/12)%3===level/2.8){
        const cab=fleet.get(level===2.8?'taxi':'sedan').clone()
        cab.position.set(center(z)+x,road(z)+level+.09-target.position.y,-z-target.position.z)
        cab.rotation.y=Math.PI/2
        cab.traverse(o=>{if(o.isMesh)o.geometry=o.geometry.clone()})
        target.add(cab)
       }
      }
      if(u%18===6)sign(center(z)+x-2.78,road(z)+6.91,z,1.29,1.16,'P','#145798')
      if(u>=694&&u<=744){
       path(offset-6.54,-1.3,z,2.5,7.2,2.015,0x374065)
       path(offset-5.25,1.34,z,.11,1.01,1.66,u%6?0xffbe7a:0x457ea2)
       path(offset-6.5,2.35,z,2.68,.16,2.012,0x53919e)
      }
     }
     if(u>=756&&u<=776&&!roofZone){
      path(offset+6.36,-.78,z,2.53,7.47,2.018,0x392746)
      path(offset+5.07,1.37,z,.066,2.24,1.88,0xffbc81)
      path(offset+5.05,2.77,z,.19,.16,2.012,pink)
      if(u===764)sign(center(z)+offset+5.86,road(z)+4.1,z,3.24,.82,'花  茶  屋','#bc365f')
     }
     center=mainCenter;road=mainRoad
    }
    if(z%160===0)sign(center(z)+2.57,road(z)+2.98,z,3.8,.88,z%1280===640?'屋上   ↗':'湖畔  ↗','#008971')
   }
   if(bridge&&!split){
    for(const r of [-1,1]){
     const tower=local%40===8
     const cable=3.1+8.7*((local+12)%40/20-1)**2
     path(r*5.63,.41,z,.34,.82,2.03,0xb94451)
     path(r*5.63,cable*.5,z,.063,cable,.072,white)
     const dy=17.4*((local+12)%40-20)/400
     shape(cube,r*5.63,cable,z,.2,.24,2.06*Math.hypot(1,dy),0xe46e60,Math.atan(dy),0,0,true)
     if(tower){
      path(r*5.63,5,z,.85,15,1.24,0xed4733)
      path(r*5.63,12.65,z,.42,.34,.4,0xffed88)
     }
    }
    if(local%40===8){
     path(0,11.36,z,11.7,1.09,1.26,0xc64651)
     path(0,8.86,z,11.7,.62,1.04,0xf8583f)
    }
   }
   if(slalom&&z%6===0&&(!lantern||route.curvature(z+3)>0)){
    const r=route.curvature(z+3)>0?-1:1
    if(!(r<0&&z%1280>=264&&z%1280<298)){
     path(r*4.95,1.16,z,.94,.86,.15,0x173047)
     for(const k of [-1,1])path(r*4.95,1.16+.145*k,z-.09,.56,.16,.04,0xffbf47,r*k*.61)
    }
    path(r*4.18,.027,z,.39,.021,3.05,0xff5732)
    path(r*4.18,.027,z+3,.39,.021,3.05,white)
   }
   if(tunnel){
    const rib=local%10===0
    path(0,7.33,z,12.4,.62,2.03,0x414c62)
    for(const r of [-1,1]){
     path(r*5.96,2.84,z,.55,6.2,2.03,0x46546c)
     path(r*5.7,1.16,z,.12,.21,2.04,0xffaf33)
     path(r*5.09,6.37,z,2.8,.51,2.04,0x718698,-r*.78)
     if(rib){
      path(r*5.61,2.83,z,.26,5.89,.32,0xbcc4c7)
      path(r*3.7,6.89,z,.34,.22,1.87,0xfff8ac)
      path(r*5.34,1.72,z,.18,.66,.24,0x58fff3)
     }
    }
   }
   if((mountain||area===0&&!bridge)&&z%4===0){
    path(-11,-.24,z,12,1.5,4.1,0x548762,-.19)
    for(let j=0;j<9;j++){
     let k=z+rnd()*4,x=center(k)-5.8-rnd()*2
     hedge(x,road(k)+.48,k,.74,.62+rnd(),.82,pick([0x479255,0x67bd51,0xb7df51]))
     for(let m=0;m<3;m++)orb(x+m*.09,road(k)+.96,k+.1*m,.14,.14,.14,m?0xfffbee:0xffbf29)
    }
    if(z%12===0)tree(center(z)-8,road(z)+.55,z,false)
   }
   if(mountain&&z%6===0){
    shape(foothill,center(z)-15,road(z)+2,z,16,19+(z%7),16,0x609a70)
    tree(center(z)+6.3,road(z),z,true)
   }
   if(crossing&&local===42){
    for(const r of [-1,1]){
     for(let k=0;k<12;k++)path(r*5.08,.36+k*.31,z,.17,.32,.17,k%2?ink:0xffcd29)
     path(r*5.08,3.86,z,1.96,.22,.22,0xffc427,.74)
     path(r*5.08,3.86,z,1.96,.22,.22,0xffc427,-.74)
     path(r*5.08,2.84,z,1.11,.52,.28,ink)
     for(let l of [-1,1])path(r*5.08+l*.28,2.84,z-.16,.26,.28,.07,l===r?0xff3e32:0x722234)
     path(0,.032,z+r*.74,9.4,.045,.16,0x263949)
    }
   }
   if(z%8===0&&!tunnel&&!bridge){
    const r=z%16===0?1:-1
    for(let m=0;m<4;m++)path(r*(4.33-m*.37),.014,z+m*.29,1.74-m*.3,.009,2.4-m*.31,0x60646a)
   }
   for(let r of [-1,1]){
    if(split&&r===1&&(pavement.joined||ocean&&z%1280<=804))continue
    if(split&&r===1){
     path(4.7,.58,z,.13,1.12,2.01,0x708997)
     if(bends){
      path(4.7,1.14,z,.19,.096,2.02,0xffe4bc)
      path(4.61,.73,z,.06,.23,2.02,z%4?0xe65933:0xffebcb)
      if(z%8===0)path(4.65,1.35,z,.16,.34,.16,0xffb141)
     }
    }
    if(!split||r<0)path(r*5.98,.05,z,2.56,.17,2.01,0xd9cdc0)
    path(r*4.32,.009,z,.12,.017,2.01,white)
    path(r*4.67,.067,z,.22,.16,1.984,0xf0e3c7)
    if(z%6===0)path(r*.105,.01,z,.065,.022,1.95,0xffbe54)
    if(z%10===0){
     for(let j=0;j<4;j++)path(r*4.51,.024,z+j*.13,.19,.016,.058,metal)
    }
   }
   if(z%18===0&&z>14){
    const side=z%36===0?1:-1
    for(let i=0;i<6;i++)path(side*(2.9+.055*Math.sin(i*2)),.006,z+i*.26,.021,.009,.29,0x41464d)
   }
   if(z%24===8&&!bridge){
    const x=z%48===8?3.75:-3.75
    shape(rod,x,.015,z,.68,.02,.68,0x343b41,0,0,0,true)
    for(let k=-2;k<=2;k++)path(x+k*.085,.028,z,.032,.009,.39,0x636567)
   }
   if(!split&&!bends&&!bridge&&!tunnel&&z%160===32){
    for(const r of [-1,1]){
     path(5.48*r,1.97,z,.095,3.96,.095,metal)
     path(5.48*r,3.65,z,.43,1.04,.29,ink)
     for(let k=0;k<3;k++)path(5.48*r,3.97-k*.32,z-.16,.24,.24,.064,k===2?0x54dc90:0x513838)
    }
    path(-6.24,2.62,z-6,1.95,.16,4.6,0x3d6367)
    path(-7,1.34,z-6,.095,2.51,4.4,0x678b93)
    path(-6.67,.56,z-6,.59,.14,3.46,0xa57249)
    sign(center(z-6)-6.24,road(z-6)+2.31,z-6,1.82,.44,'晴海  BUS','#22695f')
   }
   if(z%32===0&&z!==0){
    for(let j=-4;j<=(split&&pavement.joined?1:4);j++)path(j*.91,.015,z,.5,.018,1.8,0xfff7dd)
   }
   if(z===12){
    path(0,.023,z,9.12,.028,.21,0xffad3b)
    for(const x of [-2.5,0,2.5])for(const r of [-1,1])
     shape(cube,x+r*.21,.032,z-1.14,.14,.019,.71,white,0,r*.72,0,true)
   }
   if(!split&&z%4===0){
    path(6.13,.74,z,.12,1.29,.12,white)
    path(6.13,1.33,z,.15,.12,4.05,white)
    path(6.13,.7,z,.09,.07,4.05,white)
   }
   if(!bends&&!bridge&&!tunnel&&z%10===0){
    if(area===2&&z%40===0){
     for(let j=-6;j<=6;j++){
      const h=6.8+j*j*.042
      path(j*.82,h,z,.86,.038,.034,ink,j*.10)
      shape(ball,j*.82,h-.19,z,.206,.274,.206,j%2?0xffdb97:0x8dffff,0,0,0,true)
     }
    }
    if(area!==0&&!mountain)house(-1,z,Math.abs(z/10))
    else tree(center(z)-7.1,road(z),z,z%40===0)
    if(!lantern&&(area===2||area===1&&!mountain&&z%30!==0))house(1,z,z/10)
    if(z%20===0)tree(center(z)-5.9,road(z),z,z%60===0)
    if(!split&&z%40===0&&z>0)tree(center(z)+5.87,road(z),z,z%80===0)
   }
   if(!bends&&!bridge&&!tunnel&&z%4===0){
    let r=!split&&z%12===0?1:-1
    for(let j=0;j<4;j++){
     let k=z+j*.9,x=center(k)+r*6.7
     hedge(x,road(k)+.4,k,1.22,.91,1.42,0x54845f)
     hedge(x,road(k)+.76,k,.81,.66,.86,pick([0xcb8780,0x948eba,0xd3ac62,0xe5ced9]))
    }
   }
   if(!bends&&!bridge&&!tunnel&&z%20===0){
    let a=center(z)-5.25,y=road(z)
    pipe(a,y+4.3,z,.21,8.8,0x626276)
    for(let h of [7.4,8.2])box(a,y+h,z,2.23,.14,.17,metal)
    box(a+1,y+5.8,z,2.2,.09,.11,ink);box(a+2,y+5.72,z,.86,.14,.38,white)
    for(let j=-1;j<=1;j++){
     let last
     for(let i=0;i<=7;i++){
      const f=i/7,pt=new T.Vector3(a+j*.86+(center(z+20)-center(z))*f,y+8.49-.87*Math.sin(f*Math.PI)+(road(z+20)-y)*f,-z-20*f)
      if(last){
       const vec=pt.clone().sub(last),mid=pt.clone().lerp(last,.5)
       let rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),vec.clone().normalize()))
       box(mid.x,mid.y,-mid.z,.038,.038,vec.length()+.02,ink,rot.x,rot.y,rot.z)
      }last=pt
     }
    }
    // Slanted shadows across the sidewalk and tarmac.
    for(let j=0;j<44;j++)path(-4.7+j*.149,.022,z+j*.062,.178,.009,.14,0x4f607a)
   }
   if(z%40===0)flush()
   if(z%6===0)yield
  }
  flush()
  for(const [i,c] of cars.entries()){
   const {x,z}=c,color=pick([0xf7784a,0xffcc42,0x299cae,0xf5f1df,0x3075be])
   path(x,.019,z,1.93,.008,4.3,ink)
   const parked=fleet.get(color===0xffcc42?'taxi':'sedan').clone()
   parked.userData.obstacle={z,x,len:1.91,width:.93}
   parked.position.set(center(z)+x,road(z)+.025-target.position.y,-z-target.position.z)
   parked.rotation.set(-Math.atan((road(z+1)-road(z-1))*.5),Math.PI-Math.atan((center(z+1)-center(z-1))*.5),0,'YXZ')
   parked.traverse(o=>{if(o.isMesh)o.geometry=o.geometry.clone()})
   target.add(parked)
  }
  for(const s of [...spots,...route.wallLinks(n)]){
   if(s.len){
    for(let i=0;i<s.len;i++){
     let z=s.z+i+.5
     if(s.type==='wall'){
      path(-4.55,1.37,z,.42,2.8,1.03,0x2988bc)
      path(-4.32,1.42,z,.05,.25,1.02,0xffe352)
     }else{
      if(s.type==='ledge')path(s.x,.35,z,.89,.7,1.02,0x90a0b2)
      else if(i%3===0)path(s.x,(s.h??.81)*.5,z,.14,(s.h??.81)-.02,.15,ink)
      path(s.x,(s.h??.81)-.06,z,s.type==='rail'?.17:.92,.12,1.03,0xffac25)
     }
    }
   }
   if(s.type==='spin'){
    for(let k=0;k<20;k++)path(s.x,k*.018,s.z-4+k*.2,3.25,.036*k+.04,.21,k%5===0?0xfffcde:0xfb672e)
   }
   if(s.type!=='drop')for(let k=0;k<3;k++)for(let r of [-1,1]){
    for(let j=0;j<5;j++)path(s.x+r*j*.145,.037,s.z-6-k*1.64-j*.125,.19,.014,.39,0x76fae3)
   }
  }
  if(!bends&&n>0&&n%2===0&&!(bridge&&start>=640)){
   const z=start+4
   const x=center(z),y=road(z)
   for(const r of [-1,1])pipe(x+r*4.92,y+2.68,z,.22,5.6,0x12557b)
   sign(x,y+5.07,z,10.3,1.32,label+'   ↑',area===2?'#d85332':'#096799')
   for(let j=-8;j<=8;j++)for(let k=0;k<2;k++)path(j*.53,.027,z+k*.52,.53,.04,.52,(j+k)%2?white:ink)
  }
  const streetX=center
  if(n===0)center=z=>streetX(z)+13
  // Commuter railway on a viaduct above the water.
  if(!bends&&!bridge&&!tunnel)for(let z=n===0?-14:start;z<end;z+=2){
   path(10,-1.83,z,4,.56,2.04,0x80959d)
   for(let r of [-1,1])path(10+r*.76,-1.5,z,.12,.14,2.04,metal)
   if(z%12===0)path(10,-17,z,1.85,30,1.9,0x6d869b)
   if(z%40===0)flush()
  }
  if(crossing||n===0){
   for(let k=0;k<26;k++){
    const z=start+7+k
    path(14,-.86,z,4.6,.62,1.015,0x9eacc2)
    path(12,-.53,z,.32,.055,.97,0xffb931)
    path(14,3.47,z,5,.19,1.018,0x117b8d)
    path(11.55,3.33,z,.12,.26,1.018,white)
    if(k%6===0){
     path(14,1.4,z,.21,4,.23,metal)
     path(14,3.24,z,4.85,.24,.24,metal)
     path(14.6,.04,z,.72,.18,2.46,0xfb7341)
     path(14.6,-.27,z,.32,.54,2.14,metal)
    }
   }
   sign(center(start+7)+13.95,road(start+7)+2.65,start+6.8,4.1,1.01,'潮見坂駅','#155778')
  }
  center=streetX
  if(!bends&&!bridge&&!tunnel){
   flush()
   for(let k=6;k<blockSize;k+=16){
    const z=start+k
    if(n===0&&z>=20)continue
    path(5.67,2.25,z,.075,4.5,.075,metal)
    path(5.27,4.38,z,.97,.06,.06,white)
    path(5.22,3.36,z,.78,1.92,.035,k%32===6?0xff533e:0x059fbc)
    for(let j=0;j<3;j++)path(5.22,2.67+j*.28,z-.026,.71,.12,.021,white,.37)
    shape(rod,5.22,3.87,z-.03,.45,.041,.45,white,Math.PI/2,0,0,true)
   }
   flush()
   target.children.at(-1).userData.detail=true
  }
  if(n===0)center=z=>streetX(z)+13
  if(!ocean&&!bends&&(area===3||n===0)){
   const f=start+15+Math.floor(rnd()*19)
   for(let i=0;i<3;i++){
    let z=f+i*12
    for(let j=-5;j<=5;j++){
     path(10,.05,z+j,2.99,2.96,1.02,0xfff3c9)
     path(10,-.8,z+j,3.01,.98,1.03,0x188677)
     path(10,.68,z+j,3.04,1.06,.86,0x205671)
     path(10,1.63,z+j,3.07,.26,1.04,0x8c9da6)
    }
    path(10,.69,z-5.55,2.63,1.09,.13,ink)
    for(let r of [-1,1])path(10+r,-.52,z-5.56,.35,.26,.09,0xffdd75)
   }
  }
  flush()
  center=streetX
  // Shadow-map frustum culls distant batches. Atlas foliage casts onto dry asphalt.
  for(const child of target.children)if(child.material===print)child.castShadow=true
  curveBlock(route,target,start)
  scene.add(target)
  return target
 }
 const blocks=new Map()
 let activeRoute=null,last=-1,pending=null
 function complete(job){
  let result=job.next()
  while(!result.done)result=job.next()
  const group=result.value
  blocks.set(group.userData.street,group)
 }
 function update(route,z){
  const current=Math.floor(z/blockSize)
  // Move the distant coast with the descent. Never bring water through the street.
  const anchor=route.map(z)
  sea.position.set(anchor.x,route.road(z)-82,anchor.z)
  skyline.position.set(anchor.x,sea.position.y+79,anchor.z)
  for(const [i,b] of blocks)for(const child of b.children)if(child.userData.detail)child.visible=i<=current+1
  if(current===last&&activeRoute===route){
   // Only the farthest block is built incrementally. It is ready before it enters view.
   if(pending){
    const result=pending.next()
    if(result.done){blocks.set(current+4,result.value);pending=null}
   }
   return
  }
  if(pending){complete(pending);pending=null}
  center=route.center
  road=route.road
  for(const [key,group] of blocks){
   if(activeRoute===route&&key>=current-1&&key<=current+4)continue
   scene.remove(group)
   group.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
   blocks.delete(key)
  }
  for(let i=Math.max(0,current-1);i<=current+4;i++){
   if(blocks.has(i))continue
   const job=buildBlock(route,i)
   if(i===current+4)pending=job
   else complete(job)
  }
  last=current
  activeRoute=route
 }
 function lighting(phase,g){
  for(const mat of pools.values())mat.opacity=phase.night*.52+phase.dusk*.08
  for(const mat of blades.values())mat.color.setScalar(.55+phase.dusk*.34+phase.night*.52)
  dusk.value=phase.dusk;night.value=phase.night
  scene.fog.color.set(0xf6dace).lerp(C(0xff916a),phase.dusk).lerp(C(0x283773),phase.night)
  scene.fog.density=.0062+.002*phase.night+(phase.rain||0)*.0025
  scene.fog.color.lerp(C(0x91a0ba),(phase.rain||0)*.27)
  const u=g?.z%1280,depth=g?.coast?clamp(Math.min(u-946,1125-u)/18,0,1):0
  scene.fog.color.lerp(C(0x0c5571),depth)
  scene.fog.density+=depth*.011
  night.value*=1-.63*depth;dusk.value*=1-depth
 }
 // Fade only the car intersecting the chase boom, never a whole fleet material.
 const ghosts=new Map()
 function sightline(game,x,rear,back){
  function check(o,c){
   const d=game.z-c.z,near=clamp((d-c.len)/back,0,1),far=clamp((d+c.len)/back,0,1)
   const cx=game.route.center(c.z)+c.x
   const a=x+(rear-x)*near,b=x+(rear-x)*far
   const gap=Math.max(Math.min(a,b)-cx,cx-Math.max(a,b))
   const dim=!game.coast&&d>-c.len-.24&&d<back+c.len&&gap<c.width+.48
   if(!!o.userData.dim===dim)return
   o.userData.dim=dim
   o.traverse(m=>{
    if(!m.isMesh)return
    if(!dim){m.material=m.userData.opaque;return}
    const base=m.material
    m.userData.opaque=base
    if(!ghosts.has(base)){
     const ghost=base.clone()
     ghost.onBeforeCompile=base.onBeforeCompile
     Object.assign(ghost,{transparent:true,opacity:.14,depthWrite:false,side:T.FrontSide})
     ghosts.set(base,ghost)
    }
    m.material=ghosts.get(base)
   })
  }
  for(const c of game.traffic)if(agents.has(c.id))check(agents.get(c.id),c)
  for(const block of blocks.values())for(const o of block.children)if(o.userData.obstacle)check(o,o.userData.obstacle)
 }
 const signPosition=new T.Vector3(),boomEnd=new T.Vector3(),boomRay=new T.Vector3(),signOffset=new T.Vector3()
 function cameraSigns(game,camera,rider){
  boomEnd.copy(rider.position);boomEnd.y+=1
  boomRay.subVectors(boomEnd,camera.position);const len=boomRay.lengthSq()
  for(const block of blocks.values())for(const o of block.children){
   const s=o.userData.turnSign;if(!s)continue
   o.visible=true
   if(s.z>game.z+.6||s.z<game.z-15)continue
   o.getWorldPosition(signPosition);signPosition.y+=1.1
   signOffset.subVectors(signPosition,camera.position)
   const f=clamp(signOffset.dot(boomRay)/Math.max(.001,len),0,1)
   const distance=signOffset.addScaledVector(boomRay,-f).length()
   if(distance<1.35||signPosition.distanceTo(camera.position)<2.4)o.visible=false
  }
 }
 // Park the classic world's nodes between sessions. Re-attaching them to
 // the scene keeps the same resources, including live carriage transforms.
 const permanent=scene.children.filter(o=>!prior.has(o))
 let active=true
 function setClassic(enabled){
  if(active===enabled)return
  active=enabled
  for(const obj of [...permanent,...blocks.values(),...agents.values()]){
   if(enabled)scene.add(obj)
   else scene.remove(obj)
  }
 }
 return {sightline,lighting,skyMap,update,animateCity,collar,cameraSigns,setClassic}
}
