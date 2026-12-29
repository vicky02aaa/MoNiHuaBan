// Local presentation only. A quality change must never enter the 120 Hz
// simulation, the saved career, or the input mapping.
export const displayKey='shiomi.display.v1'
export const displayChoices={
 quality:['画质',['auto','自动'],['high','高'],['medium','中'],['low','低']],
 camera:['巡游跟拍',['chase','追随'],['wide','高位'],['close','近地']],
 fov:['动态视野',['fixed','固定'],['natural','自然'],['sport','强烈']],
 shake:['镜头震动',['off','关闭'],['subtle','轻微'],['full','明显']],
 blur:['边缘动感模糊',['off','关闭'],['soft','轻微'],['fast','强烈']],
 hints:['路线提示',['all','完整'],['hazard','仅危险']],
 sound:['滑行音效',['off','关闭'],['soft','轻柔'],['full','标准']],
 counter:['性能显示',['off','关闭'],['on','帧率']]
}
export function createDisplay(storage,reducedMotion=false){
 const defaults={quality:'auto',camera:reducedMotion?'wide':'chase',fov:reducedMotion?'fixed':'natural',
  sound:'off',shake:reducedMotion?'off':'subtle',blur:'off',hints:'all',counter:'off'}
 let saved
 try{saved=JSON.parse(storage?.getItem(displayKey)||'null')}catch{}
 const valid=(key,value)=>Object.hasOwn(displayChoices,key)&&displayChoices[key].slice(1).some(([v])=>v===value)
 const values={...defaults}
 for(const k of Object.keys(values))if(valid(k,saved?.[k]))values[k]=saved[k]
 let tier=2,turbo=false,slow=0,fast=0,frames=0,total=0,fps=null
 const tiers=['low','medium','high']
 function store(){
  if(!storage)return false
  try{storage.setItem(displayKey,JSON.stringify(values));return true}catch{return false}
 }
 function resetTiming(){slow=fast=frames=total=0;fps=null}
 return {
  values,choices:displayChoices,
  get fps(){return fps},
  get active(){return values.quality==='auto'?tiers[tier]:values.quality},
  get scale(){return values.quality==='auto'&&turbo?.44:this.active==='high'?1:this.active==='medium'?.8:.6},
  set(k,value){
   if(!valid(k,value))return false
   values[k]=value
   if(k==='quality'){tier=2;turbo=false;resetTiming()}
   return store()
  },
  reset(){Object.assign(values,defaults);tier=2;turbo=false;resetTiming();return store()},
  resetTiming,
  sample(ms){
   if(!(ms>0&&ms<10000))return false
   total+=ms;frames++
   if(total>=720){fps=Math.round(frames*10000/total)/10;frames=total=0}
   if(values.quality!=='auto')return false
   // Use asymmetric thresholds to avoid alternating tiers around 30/60 FPS.
   slow=ms>29?slow+(ms>80?4:1):Math.max(0,slow-2)
   fast=ms<18.7?fast+1:Math.max(0,fast-4)
   if(slow>=16&&(tier>0||!turbo&&ms>70)){
    if(tier>0)tier--
    else turbo=true
    slow=fast=0
    return true
   }
   if(fast>218&&(tier<2||turbo)){
    if(turbo)turbo=false
    else tier++
    slow=fast=0
    return true
   }
   return false
  }
 }
}


// Reduce only rigid, vertex-coloured trim. The skin, weights, cloth, bindings,
// board material and full-detail geometry stay untouched and can be restored.
export function riderDetail(T,rider){
 const parts=[]
 rider.traverse(o=>{
  const g=o.geometry
  if(o.isMesh&&!o.isSkinnedMesh&&g?.index?.count>960&&g.attributes.color&&
     Object.keys(g.attributes).length===3)parts.push({o,high:g})
 })
 let last='high'
 function decimate(geo,tier){
  const {position,normal,color}=geo.attributes
  geo.computeBoundingBox()
  const bounds=geo.boundingBox,size=bounds.getSize(new T.Vector3())
  const dim=Math.max(size.x,size.y,size.z)
  const step=tier==='low'?Math.max(.009,Math.min(.024,dim/17)):Math.max(.005,Math.min(.013,dim/29))
  const buckets=new Map(),remap=new Uint32Array(position.count)
  const pos=[],rgb=[],norm=[],weights=[],idx=[]
  const q=(v,min)=>Math.round((v-min)/step)
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   const r=color.getX(i),g=color.getY(i),b=color.getZ(i)
   const c=(Math.round(r*255)*256+Math.round(g*255))*256+Math.round(b*255)
   const key=((c*256+q(x,bounds.min.x))*256+q(y,bounds.min.y))*256+q(z,bounds.min.z)
   let j=buckets.get(key)
   if(j==null){
    j=weights.length;buckets.set(key,j)
    pos.push(0,0,0);rgb.push(r,g,b);norm.push(0,0,0);weights.push(0)
   }
   remap[i]=j;weights[j]++
   const offset=j*3
   pos[offset]+=x;pos[offset+1]+=y;pos[offset+2]+=z
   norm[offset]+=normal.getX(i);norm[offset+1]+=normal.getY(i);norm[offset+2]+=normal.getZ(i)
  }
  for(let i=0;i<weights.length;i++){
   const k=i*3,length=Math.hypot(norm[k],norm[k+1],norm[k+2])||1
   for(let j=k;j<k+3;j++){pos[j]/=weights[i];norm[j]/=length}
  }
  const raw=geo.index.array
  for(let i=0;i<raw.length;i+=3){
   const a=remap[raw[i]],b=remap[raw[i+1]],c=remap[raw[i+2]]
   if(a!==b&&b!==c&&c!==a)idx.push(a,b,c)
  }
  if(!idx.length||idx.length>raw.length*.94)return geo
  const reduced=new T.BufferGeometry()
  for(const [field,data] of Object.entries({position:pos,normal:norm,color:rgb}))
   reduced.setAttribute(field,new T.Float32BufferAttribute(data,3))
  reduced.setIndex(idx)
  return reduced
 }
 return tier=>{
  if(last===tier)return
  last=tier
  for(const p of parts){
   if(!p[tier])p[tier]=decimate(p.high,tier)
   p.o.geometry=p[tier]
  }
 }
}

// Optional directional blur. Sample the already shaded framebuffer, leaving
// the centre and the second (HUD) canvas untouched. No CPU pixel readback.
export function makeSpeedBlur(T,renderer){
 const scene=new T.Scene(),camera=new T.Camera()
 const uniforms={frame:{value:null},amount:{value:0}}
 const material=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   uniform sampler2D frame;
   uniform float amount;
   varying vec2 v;
   void main(){
    vec2 d=v-vec2(.5,.54);
    float q=smoothstep(.26,.59,length(d*vec2(1.13,1.)));
    vec2 stride=d*(amount*q);
    vec3 c=texture2D(frame,v).rgb;
    if(q>.001){
     c=c*.34+texture2D(frame,v-stride).rgb*.25+texture2D(frame,v-stride*2.).rgb*.19+
       texture2D(frame,v-stride*3.).rgb*.14+texture2D(frame,v-stride*4.).rgb*.08;
    }
    gl_FragColor=vec4(c,1.);
   }`})
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),material)
 plane.frustumCulled=false;scene.add(plane)
 let frame
 return {
  draw(w,h,amount){
   if(!frame||frame.image.width!==w||frame.image.height!==h){
    frame?.dispose()
    frame=new T.FramebufferTexture(w,h)
    frame.magFilter=frame.minFilter=T.LinearFilter
    uniforms.frame.value=frame
   }
   uniforms.amount.value=amount
   renderer.copyFramebufferToTexture(frame)
   renderer.render(scene,camera)
  },
  release(){frame?.dispose();frame=uniforms.frame.value=null}
 }
}
