import {tourRegions} from './route.js'

// One offline atlas for wayfinding. Rendered once in the player's CJK fonts.
export const tourSigns=['疾光','下一站','极限路线','前方施工','接滑','小心落石','夜市','右行','左行','港湾','站台 02','检修中','旧书店','果物屋','甜品社','流星百货','晴海酒店','星空剧场','海风食堂','清凉汽水','出口','入口','神社','咖啡','地铁','雪具租赁','观景台','风力发电','慢行','海上公园','下坡','换乘','注意列车','跨海大桥','自由滑行','缆车站','中央车站','机房','雨棚']
function makeTourAtlas(T){
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=1024
 const c=canvas.getContext('2d')
 const names=tourRegions.map(a=>a.name).concat(tourSigns)
 names.forEach((name,i)=>{
  const x=i%8*256,y=Math.floor(i/8)*128
  c.fillStyle='#07192e';c.fillRect(x,y,256,128)
  c.fillStyle='#9ff7f2';c.fillRect(x+7,y+6,242,3);c.fillRect(x+7,y+119,242,3)
  c.textAlign='center';c.textBaseline='middle'
  c.font='900 48px "Microsoft YaHei","Noto Sans CJK SC",sans-serif';c.fillStyle='#ffffff'
  c.fillText(name,x+128,y+51,225)
  c.font='bold 19px Arial,sans-serif';c.fillStyle='#89fbe6'
  const sub=i<25?'SWIFTLIGHT     /     '+String(i+1).padStart(2,'0'):'S   W   I   F   T   L   I   G   H   T'
  c.fillText(sub,x+128,y+96,220)
 })
 const atlas=new T.CanvasTexture(canvas)
 atlas.anisotropy=2
 return atlas
}
export function tourSign(m,x,y,z,width,height,text){
 const i=typeof text==='number'?text:tourRegions.length+tourSigns.indexOf(text)
 const u=i%8/8,v=1-Math.floor(i/8)/8,l=x-width/2,r=x+width/2
 m.quad([l,y,z],[r,y,z],[r,y+height,z],[l,y+height,z],0xffffff,9,1,[u+.001,v-.124,u+.124,v-.001])
}
export function tourMaterials(T){
 const uniforms={
  casts:{value:Array.from({length:5},()=>new T.Vector4(0,0,0,0))},
  lean:{value:0},blackout:{value:0},time:{value:0},rideTime:{value:0},dusk:{value:0},night:{value:0},rain:{value:0},deep:{value:0},
  horizon:{value:new T.Vector3()},range:{value:300},atlas:{value:makeTourAtlas(T)},
  skyPan:{value:0},elevation:{value:0},fov:{value:1},aspect:{value:1}
 }
 // Colours in this batch are artist-selected sRGB bytes. All tone and fog
 // effects below are computed in display space, independent of the GLB.
 const world=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`
  attribute vec4 tint;
  uniform float rideTime;
  varying vec3 col;
  varying vec2 st;
  varying float kind,street;
  varying vec3 facePoint;
  varying float dist;
  void main(){
   vec3 v=position;
   street=step(64.,tint.w);
   if(mod(floor(tint.w/32.),2.)>.5)v.y+=.26*sin(rideTime*1.81);
   facePoint=(modelMatrix*vec4(v,1.)).xyz-cameraPosition;
   vec4 p=modelViewMatrix*vec4(v,1.);
   gl_Position=projectionMatrix*p;
   col=tint.rgb/255.;
   st=uv;
   kind=mod(tint.w,32.);
   dist=-p.z;
  }`,
 fragmentShader:`
  varying vec3 col;
  varying vec2 st;
  varying float dist,kind,street;
  varying vec3 facePoint;
  uniform vec4 casts[5];
  uniform vec3 horizon;
  uniform float time,night,dusk,rain,range,deep,blackout,lean;
  uniform sampler2D atlas;
  float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
  float seam(float p,float w,float blur){return smoothstep(w,w+blur,abs(fract(p+.5)-.5));}
  void main(){
   vec3 c=col;
   vec3 n=normalize(cross(dFdx(facePoint),dFdy(facePoint)));
   float sun=max(0.,dot(n,normalize(vec3(-.47,.87,-.27))));
   float light=.74+.32*sun+.065*max(0.,n.y);
   float glow=0.;
   float k=floor(kind+.5);
   if(k==4.||k==14.)glow=k==4.?1.:.64;
   else if(k==9.){c=texture2D(atlas,st).rgb;glow=.97;}
   else if(k==2.||k==16.){
    vec2 uv=st*vec2(.42,.32);
    vec2 pane=fract(uv);
    float bias=hash(floor(uv));
    float windowed=step(.08,pane.x)*step(.12,pane.y)*step(pane.y,.88);
    if(k==16.)windowed*=step(pane.x,.79)*step(pane.y,.76);
    vec3 glass=mix(vec3(.12,.24,.4),vec3(.75,.92,.98),.24+bias*.28+pane.y*.24);
    c=mix(c,glass,k==16.?windowed*.79:windowed*.62);
    c=mix(c,vec3(1.,.825,.54),night*step(.52,bias)*windowed);
    glow=night*step(.52,bias)*windowed;
   }else if(k==3.){
    vec2 uv=st*vec2(.5,5.);
    float wave=sin(uv.x+sin(uv.y*.88+time*1.45))+sin(uv.y+time*1.29);
    c=mix(c,vec3(.71,.98,1.),smoothstep(1.3,2.,wave)*.69+.12*wave);
    glow=.19;
   }else if(k==5.)c*=mix(.21,1.,step(.46,fract(st.x*1.6-st.y*1.6)));
   else if(k==18.){
    float caustic=sin(st.x*2.+sin(st.y*1.3+time))+sin(st.y*.92+.64*time+sin(st.x*1.65));
    c+=vec3(.06,.14,.17)*(.6+.4*caustic);
    c+=vec3(.13,.27,.32)*(1.-seam(st.x*.42,.012,.013)*seam(st.y*.24,.008,.01));
    glow=.43;
   }
   else if(k==17.){if(min(fract(st.x*5.),fract(st.y*5.))>.15)discard;}
   else if(k>=1.&&(lean<.5||dist<35.)){
    float near=1.-smoothstep(16.,80.,dist);
    float grain=hash(floor(st*72.))-.5;
    float blur=.013+.0015*max(dist,0.);
    c*=1.+.13*grain*near;
    if(k==1.||k==13.){
     float tyres=smoothstep(.31,.5,abs(fract(st.x*.32)-.5));
     c*=1.-.048*tyres*near+.028*sin(st.y*.53+st.x*.69);
     if(k==13.||rain>0.){
      float wet=max(rain,step(12.5,k));
      c+=wet*vec3(.114,.165,.22)*smoothstep(-.65,1.,sin(st.x*2.+sin(st.y*1.2)*.22)+.29*grain);
      c+=night*wet*vec3(.25,.11,.26)*pow(abs(sin(st.x*1.26+grain*.12)),18.);
     }
    }else if(k==6.){
     vec2 tile=st*vec2(1.2,2.1);
     tile.x+=.5*mod(floor(tile.y),2.);
     c*=.83+.17*seam(tile.x,.02,blur)*seam(tile.y,.028,blur)+.11*hash(floor(tile));
    }else if(k==7.){
     c*=.84+.13*seam(st.y*2.,.025,blur)+.08*sin(st.y*41.+sin(st.x*.98));
    }else if(k==8.){
     c*=.8+.2*seam(st.x*.5,.005,blur)*seam(st.y*.25,.005,blur);
     c+=.09*step(.94,abs(sin((st.x+st.y)*19.)))*near;
    }else if(k==10.||k==11.||k==12.){
     float swale=sin(st.x*1.35+sin(st.y*.36)+grain*.16);
     c*=.94+.065*swale;
     if(k==11.)c+=vec3(.13,.13,.08)*max(0.,swale);
     if(k==12.)c*=.95+.05*sin(st.y*8.+swale*3.);
    }
   }
   if(street>.5){
    float edge=smoothstep(3.,7.2,abs(st.x));
    c*=1.-.175*edge;
    if(lean<.5){
     float cloud=.54+.26*sin(st.y*.55+st.x*.21)+.20*cos(st.y*.71+st.x*.17);
     c*=1.-.13*cloud*edge;
     if(dist<62.){
      for(int i=0;i<5;i++){
       vec4 obj=casts[i];
       if(obj.z>0.){
        vec2 p=(facePoint.xz+cameraPosition.xz-obj.xy)*obj.zw;
        c*=.62+.38*smoothstep(.32,1.2,dot(p,p));
       }
      }
     }
     if(k==10.||k==11.||k==12.){
      float groove=abs(abs(st.x+.19*sin(st.y*.42))-.98);
      c*=.91+.09*smoothstep(.01,.32,groove);
      c+=.046*step(.994,hash(floor(st*65.)));
     }
    }
   }
   if((k==8.||k==11.||k==13.||k==18.)&&lean<.5){
    vec3 halfV=normalize(vec3(-.37,.65,-.84)-normalize(facePoint));
    c+=vec3(.16,.19,.24)*pow(max(0.,dot(n,halfV)),22.);
   }
   c*=mix(light,1.,max(glow,night*.6));
   vec3 tint=mix(vec3(1.),vec3(1.04,.82,.79),dusk);
   tint=mix(tint,vec3(.39,.46,.77),night);
   tint=mix(tint,vec3(.34,.75,.93),deep*.66);
   tint*=1.-.68*blackout;
   c=mix(c*tint,c*1.075,glow);
   float fog=smoothstep(8.,range,max(0.,dist));
   gl_FragColor=vec4(mix(c,horizon,fog*(1.-glow*.19)),1.);
  }`
 })
 const sky=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
 fragmentShader:`
 varying vec2 v;
 uniform float time,night,dusk,rain,skyPan,elevation,fov,aspect,deep;
 uniform vec3 horizon;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
 float cloud(vec2 p){
   vec2 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
 }
 void main(){
   vec2 p=(v-.5)*vec2(aspect,1.)*fov+vec2(skyPan,elevation);
   float h=smoothstep(-.14,.56,p.y);
   vec3 zenith=mix(vec3(.16,.51,.87),vec3(.31,.32,.66),dusk);
   zenith=mix(zenith,vec3(.035,.054,.175),night);
   vec3 c=mix(horizon,zenith,h);
   vec2 q=p*vec2(4.3,12.)+vec2(time*.013,0.);
   float vapor=cloud(q)*.55+cloud(q*2.21)*.29+cloud(q*4.7)*.16;
   vec3 bank=mix(vec3(1.,.985,.97),vec3(1.,.64,.5),dusk);
   c=mix(c,bank,smoothstep(.48,.72,vapor)*.86*(1.-night*.83)*smoothstep(-.14,.14,p.y));
   float star=step(.991,hash(floor(p*280.)))*night*h;
   float sun=length(p-vec2(.38,.205-.108*dusk+.18*night));
   c+=vec3(.99,.71,.37)*(1.-night)*.6*exp(-sun*8.);
   c=mix(c,mix(vec3(1.,.98,.8),vec3(.86,.95,1.),night),1.-smoothstep(.037,.04,sun));
   c+=star*.56+vec3(.1,.19,.36)*night*exp(-sun*9.);
   c=mix(c,horizon,rain*.48);
   vec3 ocean=mix(vec3(.018,.16,.3),vec3(.06,.74,.86),smoothstep(-.37,.8,p.y));
   float ray=cloud(vec2(p.x*16.+p.y*5.+.16*time,p.y*1.7));
   ocean+=vec3(.04,.21,.18)*ray*smoothstep(-.27,.7,p.y);
   c=mix(c,ocean,deep);
   gl_FragColor=vec4(c,1.);
  }`
 })
 return {uniforms,world,sky}
}
