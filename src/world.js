import {edge,blockSize,mixSeed} from './ride.js'
// World coordinates use negative Z for downhill travel. Static geometry is baked into street blocks.
export function buildWorld(T,scene){
 let seed=137
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(rnd()*a.length)]
 const C=c=>new T.Color(c)
 scene.fog=new T.FogExp2(0xb4e3f6,.0071)
 const sky=document.createElement('canvas');sky.width=2560;sky.height=1280
 const p=sky.getContext('2d'),grad=p.createLinearGradient(0,0,0,630)
 grad.addColorStop(0,'#124eaf');grad.addColorStop(.39,'#318ee8');grad.addColorStop(.76,'#99d9ff');grad.addColorStop(1,'#e8f9ff')
 p.fillStyle=grad;p.fillRect(0,0,2560,1280)
 function cloud(x,y,s){
  for(let j=0;j<72;j++){
   const a=rnd()*2-1,r=(.085+rnd()*.23)*(1-.54*Math.abs(a))*s
   const xx=x+a*s,yy=y-(1-a*a)*s*(.23+.37*rnd())
   for(const [t,col] of [[0,'#a8c8ef'],[-.15,'#d8eeff'],[-.36,'#fefeff']]){
    p.fillStyle=col;p.beginPath();p.ellipse(xx+r*t*.56,yy+t*r,r*1.13,r,.1,0,7);p.fill()
   }
  }
 }
 for(let i=0;i<22;i++)cloud(rnd()*2560,412+rnd()*90,40+100*rnd())
 for(const [x,y,r] of [[477,365,363],[2060,456,484],[1525,396,216],[964,420,312],[828,219,119],[1850,294,195]])cloud(x,y,r)
 p.strokeStyle='#ffffffcb';p.lineWidth=3;p.beginPath();p.moveTo(1180,210);p.lineTo(1800,-10);p.stroke()
 for(let i=0;i<10;i++){
  let x=1330+310*rnd(),y=122+140*rnd(),w=4+rnd()*8
  p.beginPath();p.moveTo(x-w,y-3);p.quadraticCurveTo(x,y-2,x+1,y+3);p.quadraticCurveTo(x+w*.4,y-1,x+w,y);p.lineWidth=1.7;p.strokeStyle='#285e8d';p.stroke()
 }
 const skyMap=new T.CanvasTexture(sky);skyMap.colorSpace=T.SRGBColorSpace;scene.background=skyMap
 const plain=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 // Wet asphalt samples the sky along the reflected view direction.
 plain.onBeforeCompile=shader=>{
  shader.uniforms.skyWet={value:skyMap}
  shader.vertexShader='varying vec3 streetP; varying float wetMask;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   streetP=(modelMatrix*vec4(position,1.)).xyz;
   wetMask=1.-step(.002,distance(color.rgb,vec3(.0934,.147,.232)));
  `)
  shader.fragmentShader='varying vec3 streetP; varying float wetMask; uniform sampler2D skyWet;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(wetMask>.99){
    vec2 p=streetP.xz;
    float n=sin(p.y*.53+sin(p.x*1.6))+sin(p.x*1.21+p.y*.26)+.16*sin(5.*p.x+7.*p.y);
    float water=smoothstep(-.5,.28,n);
    vec3 ray=normalize(streetP-cameraPosition);
    vec3 reflected=reflect(ray,normalize(vec3(0.,1.,-.115)));
    vec2 uv=vec2(.5+.36*reflected.x,.57+.89*reflected.y+.003*sin(p.y*41.));
    vec3 clouds=texture2D(skyWet,uv).rgb;
    float grit=fract(52.982*fract(dot(floor(p*65.),vec2(.06711,.005837))));
    outgoingLight=mix(outgoingLight*(.65+.3*grit),clouds*.79,.075+.72*water);
   }
   #include <opaque_fragment>
  `)
 }
 const cache=new Map(),cube=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(.5,0),rod=new T.CylinderGeometry(.5,.5,1,7)
 const m=new T.Matrix4(),t=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),eu=new T.Euler()
 const sun=new T.Vector3(.53,.77,.36).normalize()
 const skyline=new T.Group()
 scene.add(skyline)
 let pos=[],cols=[],target=skyline,center,road
 function flush(fog=true){
  if(!pos.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  const mat=fog?plain:plain.clone();mat.fog=fog
  const mesh=new T.Mesh(g,mat);target.add(mesh);pos=[];cols=[]
 }
 function shape(geo,x,y,z,w,h,d,c,rx=0,ry=0,rz=0,warp=false,flat=false){
  m.compose(t.set(x,y,-z),q.setFromEuler(eu.set(rx,ry,rz)),scale.set(w,h,d))
  const {position,normal}=geo.attributes,idx=geo.index
  if(!cache.has(c))cache.set(c,C(c))
  let col=cache.get(c)
  for(let i=0;i<(idx?idx.count:position.count);i++){
   const b=idx?idx.getX(i):i
   v.fromBufferAttribute(position,b).applyMatrix4(m)
   if(warp){v.x+=center(-v.z);v.y+=road(-v.z)}
   pos.push(v.x,v.y-target.position.y,v.z-target.position.z)
   n.fromBufferAttribute(normal,b).applyQuaternion(q)
   const dot=n.dot(sun),f=flat?1:(dot>.65?1.08:dot>.22?.94:dot>0?.79:.59)
   if(c===0x536680&&n.y>.9)cols.push(.0934,.147,.232)
   else cols.push(col.r*f,col.g*(f+.025),col.b*(1-(1-f)*.44))
  }
 }
 const box=(...a)=>shape(cube,...a)
 const orb=(...a)=>shape(ball,...a)
 const path=(x,y,z,w,h,d,c,rz=0,flat=false)=>shape(cube,x,y,z,w,h,d,c,0,0,rz,true,flat)
 const pipe=(x,y,z,w,h,c)=>shape(rod,x,y,z,w,h,w,c)
 const sea=new T.Mesh(new T.PlaneGeometry(3000,3000),new T.ShaderMaterial({
  vertexShader:'varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',
  fragmentShader:`varying vec3 P;
  void main(){
   vec2 uv=P.xz;
   float d=length(P-cameraPosition);
   float h=sin(uv.y*3.+sin(uv.x*.72))+cos(uv.x*.37+uv.y*2.);
   vec3 c=mix(vec3(.03,.74,.83),vec3(.025,.53,.82),smoothstep(0.,170.,d));
   c+=smoothstep(1.68,1.9,h)*.36;
   gl_FragColor=vec4(mix(c,vec3(.79,.94,1.),smoothstep(165.,580.,d)),1.);
  }`}))
 sea.rotation.x=-Math.PI/2;sea.position.y=-79;scene.add(sea)
 for(let i=0;i<29;i++){
  let x=-500+i*38,z=448+rnd()*110
  orb(x,-84,z,160+rnd()*120,42+rnd()*96,155,pick([0x91bed6,0x73b2ca,0x90c6da]))
 }
 for(let i=0;i<14;i++)orb(147+rnd()*110,-86,i*45,113,rnd()*73+27,180,0x82c5cd)
 for(let i=0;i<17;i++){
  let x=35+rnd()*105,z=90+rnd()*165
  box(x,-78.5,z,3,.7,7,0x294d72);box(x,-75,z,.12,7,.12,0xfffcde)
  shape(new T.ConeGeometry(1,1,3),x+1,-75,z,1.6,6,2.3,i%3?0xfffef5:0xff895e)
 }
 flush(false)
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
 function tree(x,y,z,pink){
  pipe(x,y+2,z,.29,4.2,0x85604a)
  box(x+.36,y+2.77,z,.19,1.87,.19,0x704452,0,0,-.45)
  for(let j=0;j<19;j++){
   const a=j*2.4,l=rnd()*1.46
   orb(x+Math.cos(a)*l,y+4.9-l+rnd()*.81,z+Math.sin(a)*l,1.92,1.51,2.23,
    pink?pick([0xff9ab8,0xffcee1,0xffadb9]):pick([0x338648,0x52ae52,0x91cd48,0x116358]))
  }
 }
 function house(side,z,i){
  const x=center(z)+side*(10.5+rnd()*1.6),y=road(z),w=7,h=5.4+Math.floor(3*rnd())*2.6
  const color=pick([0xffedcf,0xffc78c,0xaadbd6,0xffecbd,0xffad97,0xfff4ed]),roof=pick([0x275e7f,0x437191,0xcd5644])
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
  for(let k=1;k<h-1;k+=2.84){
   for(let j=-1;j<=1;j++){
    const b=x-side*3.53
    box(b,y+k+.37,z+j*2.92,.14,1.77,2.3,white)
    box(b-side*.08,y+k+.37,z+j*2.92,.12,1.57,2.14,glass)
    box(b-side*.144,y+k+.88,z+j*2.92,.04,.38,2.14,0x214167)
    box(b-side*.15,y+k+.64,z+j*2.92,.07,.063,2.16,white)
    box(b-side*.15,y+k+.37,z+j*2.92,.07,1.6,.065,white)
    box(b-side*.21,y+k+1.28,z+j*2.92,.62,.15,2.54,roof)
    if(k>1&&i%3===0){
     box(b-side*.46,y+k-.63,z+j*2.92,1,.2,2.55,white)
     box(b-side*.9,y+k-.12,z+j*2.92,.13,.7,2.52,metal)
    }
   }
   for(let j=-1;j<=1;j++){
    box(x+j*2.1,y+k+.35,z-4.85,1.63,1.54,.1,white)
    box(x+j*2.1,y+k+.35,z-4.93,1.46,1.33,.07,glass)
    box(x+j*2.1,y+k+.69,z-4.98,1.46,.53,.04,0x295075)
    box(x+j*2.1,y+k+.35,z-5.01,.062,1.41,.046,white)
    box(x+j*2.1,y+k+1.18,z-5,1.85,.12,.35,roof)
   }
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
 function* buildBlock(route,n){
  const start=n*blockSize,end=start+blockSize
  const {spots,cars,area}=route.section(n)
  const region=route.landmark(start),label=route.label(start)
  const bridge=region==='bridge',tunnel=region==='tunnel',mountain=region==='mountain',crossing=region==='crossing'
  seed=mixSeed(route.seed,n+812)
  target=new T.Group()
  target.userData.street=n
  target.userData.shopping=area===2
  // Keep float32 vertex data local even when the camera is kilometers from the start.
  target.position.set(0,road(start),-start)
  for(let z=n===0?-16:start;z<end;z+=2){
   path(0,-2.55,z,17,5,2.012,0x687389)
   path(0,-.046,z,9.6,.092,2.01,tunnel?0x323f55:0x536680)
   const local=z-start
   const split=bridge&&z>=640
   if(split){
    const offset=route.fork(z)
    if(offset>.001){
     const mainCenter=center
     center=d=>mainCenter(d)+route.fork(d)-offset
     path(offset,-.33,z,10.3,.64,2.06,0x446580)
     path(offset,-.045,z,10.2,.088,2.04,0x536680)
     for(const r of [-1,1]){
      path(offset+4.34*r,.015,z,.11,.022,2.05,0xf5fbfb)
      if(offset>10.7||r>0){
       path(offset+5*r,.61,z,.08,1.22,.09,white)
       path(offset+5*r,1.16,z,.11,.09,2.05,0x07b6bd)
      }
     }
     if(z%6===0)path(offset,.014,z,.12,.024,1.9,0x97fff3)
     center=mainCenter
    }
    if(z%160===0)sign(center(z)+2.57,road(z)+2.98,z,3.8,.88,'湖畔  ↗','#008971')
   }
   if(bridge&&!split){
    for(const r of [-1,1]){
     const tower=local%40===8
     const cable=3.1+8.7*((local+12)%40/20-1)**2
     path(r*5.63,.41,z,.34,.82,2.03,0xe34638)
     path(r*5.63,cable*.5,z,.063,cable,.072,white)
     const dy=17.4*((local+12)%40-20)/400
     shape(cube,r*5.63,cable,z,.2,.24,2.06*Math.hypot(1,dy),0xf44c36,Math.atan(dy),0,0,true)
     if(tower){
      path(r*5.63,5,z,.85,15,1.24,0xed4733)
      path(r*5.63,12.65,z,.42,.34,.4,0xffed88)
     }
    }
    if(local%40===8){
     path(0,11.36,z,11.7,1.09,1.26,0xdf3c33)
     path(0,8.86,z,11.7,.62,1.04,0xf8583f)
    }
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
    path(-11,-.24,z,12,1.5,4.1,0x76b856,-.19)
    for(let j=0;j<9;j++){
     let k=z+rnd()*4,x=center(k)-5.8-rnd()*2
     orb(x,road(k)+.48,k,.74,.62+rnd(),.82,pick([0x479255,0x67bd51,0xb7df51]))
     for(let m=0;m<3;m++)orb(x+m*.09,road(k)+.96,k+.1*m,.14,.14,.14,m?0xfffbee:0xffbf29)
    }
    if(z%12===0)tree(center(z)-8,road(z)+.55,z,false)
   }
   if(mountain&&z%6===0){
    orb(center(z)-15,road(z)+2,z,16,19+(z%7),16,0x609a70)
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
    for(let m=0;m<4;m++)path(r*(4.33-m*.37),.014,z+m*.29,1.74-m*.3,.009,2.4-m*.31,0x455772)
   }
   for(let r of [-1,1]){
    if(split&&r===1)continue
    path(r*5.98,.05,z,2.56,.17,2.01,0xd9cdc0)
    path(r*4.32,.009,z,.12,.017,2.01,white)
    path(r*4.67,.067,z,.22,.16,1.984,0xf0e3c7)
    if(z%6===0)path(r*.105,.01,z,.065,.022,1.95,0xffbe54)
    if(z%10===0){
     for(let j=0;j<4;j++)path(r*4.51,.024,z+j*.13,.19,.016,.058,metal)
    }
   }
   if(z%32===0){
    for(let j=-4;j<=4;j++)path(j*.91,.015,z,.5,.018,1.8,0xfff7dd)
   }
   if(z<edge){
    path(0,2.62,z,10.35,.36,2.01,0xa1b7c5)
    for(let i=-2;i<=2;i++)path(i*2,2.804,z,.025,.01,2,0x869caf)
    path(0,2.805,z+1,10,.011,.02,0x829aaf)
    for(let r of [-1,1]){
     path(4.7*r,3.3,z,.08,1.13,.08,0x275379)
     for(let h of [3.32,3.83])path(4.7*r,h,z,.07,.06,2.03,0x275379)
    }
    if(z===12)path(0,2.83,z,9.7,.06,.22,0xffad3b)
   }
   if(!split&&z%4===0){
    path(6.13,.74,z,.12,1.29,.12,white)
    path(6.13,1.33,z,.15,.12,4.05,white)
    path(6.13,.7,z,.09,.07,4.05,white)
   }
   if(!bridge&&!tunnel&&z%10===0){
    if(area!==0&&!mountain)house(-1,z,Math.abs(z/10))
    else tree(center(z)-7.1,road(z),z,z%40===0)
    if(area===2||area===1&&!mountain&&z%30!==0)house(1,z,z/10)
    if(z%20===0)tree(center(z)-5.9,road(z),z,z%60===0)
    if(z%40===0&&z>0)tree(center(z)+5.87,road(z),z,z%80===0)
   }
   if(!bridge&&!tunnel&&z%4===0){
    let r=z%12===0?1:-1
    for(let j=0;j<4;j++){
     let k=z+j*.9,x=center(k)+r*5.42
     orb(x,road(k)+.4,k,1.22,.91,1.42,0x50ad66)
     orb(x,road(k)+.76,k,.81,.66,.86,pick([0xff9aa0,0x97a5fc,0xffdf60,0xffddf6]))
    }
   }
   if(!bridge&&!tunnel&&z%20===0){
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
   path(x,.1,z,1.93,.06,4.3,ink)
   path(x,.58,z,1.84,.73,3.85,color)
   path(x,1.08,z+.13,1.65,.79,2.54,ink)
   path(x,1.15,z+.12,1.68,.53,2.46,glass)
   path(x,1.5,z+.13,1.7,.12,2.6,color)
   for(let r of [-1,1]){
    path(x+r*.67,.68,z-1.95,.4,.24,.07,0xff3823)
    for(let k of [-1,1])path(x+r*.84,.29,z+k*1.2,.28,.57,.57,ink)
   }
   path(x,.49,z-1.95,.53,.23,.08,white)
   path(x,.24,z-1.97,1.78,.13,.09,ink)
   path(x,.79,z-1.96,.46,.05,.06,metal)
   for(const r of [-1,1]){
    path(x+r*.81,1.16,z-.12,.11,.69,.12,color)
    path(x+r*.94,1.03,z+.88,.26,.14,.23,color)
    for(let k of [-1,1]){
     const b=z+1.2*k
     for(let d of [.28,.163])shape(rod,x+r*(d>.2?.9:.945),.32,b,d*2,.151,d*2,d>.2?ink:0xc2ccd7,0,0,Math.PI/2,true)
    }
   }
  }
  for(const s of spots){
   if(s.len){
    for(let i=0;i<s.len;i++){
     let z=s.z+i+.5
     if(s.type==='wall'){
      path(-4.55,1.37,z,.42,2.8,1.03,0x2988bc)
      path(-4.32,1.42,z,.05,.25,1.02,0xffe352)
     }else{
      if(s.type==='ledge')path(s.x,.35,z,.89,.7,1.02,0x90a0b2)
      else if(i%3===0)path(s.x,.4,z,.14,.79,.15,ink)
      path(s.x,.75,z,s.type==='rail'?.17:.92,.12,1.03,0xffac25)
     }
    }
   }
   if(s.type==='spin'){
    for(let k=0;k<20;k++)path(s.x,k*.018,s.z-4+k*.2,3.25,.036*k+.04,.21,k%5===0?0xfffcde:0xfb672e)
   }
   if(s.z>edge)for(let k=0;k<3;k++)for(let r of [-1,1]){
    for(let j=0;j<5;j++)path(s.x+r*j*.145,.037,s.z-6-k*1.64-j*.125,.19,.014,.39,0x76fae3)
   }
  }
  if(n>0&&n%2===0&&!(bridge&&start>=640)){
   const z=start+4
   const x=center(z),y=road(z)
   for(const r of [-1,1])pipe(x+r*4.92,y+2.68,z,.22,5.6,0x12557b)
   sign(x,y+5.07,z,10.3,1.32,label+'   ↑',area===2?'#d85332':'#096799')
   for(let j=-8;j<=8;j++)for(let k=0;k<2;k++)path(j*.53,.027,z+k*.52,.53,.04,.52,(j+k)%2?white:ink)
  }
  // Commuter railway on a viaduct above the water.
  if(!bridge&&!tunnel)for(let z=n===0?-14:start;z<end;z+=2){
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
  if(!bridge&&!tunnel){
   flush()
   for(let k=6;k<blockSize;k+=16){
    const z=start+k
    path(5.67,2.25,z,.075,4.5,.075,metal)
    path(5.27,4.38,z,.97,.06,.06,white)
    path(5.22,3.36,z,.78,1.92,.035,k%32===6?0xff533e:0x059fbc)
    for(let j=0;j<3;j++)path(5.22,2.67+j*.28,z-.026,.71,.12,.021,white,.37)
    shape(rod,5.22,3.87,z-.03,.45,.041,.45,white,Math.PI/2,0,0,true)
   }
   flush()
   target.children.at(-1).userData.detail=true
  }
  if(area===3||n===0){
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
  sea.position.set(0,route.road(z)-55,-z)
  skyline.position.set(0,sea.position.y+79,-z)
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
 return {skyMap,update}
}
