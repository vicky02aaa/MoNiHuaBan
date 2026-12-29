import {tourRng} from './mesh.js'
import {smoothTour} from '../math.js'

// One draw call, no sprite downloads. The 24 stations are a sliding window of
// the real road, sampled in the vertex shader so particles stay in their valley.
const tourMotes={summit:1,resort:1,mesa:2,reef:3,mill:4,site:4,falls:5,dam:5,forest:6}
export function buildTourParticles(T,root){
 const rand=tourRng(37,108)
 const sample=new Float32Array(560*3)
 for(let i=0;i<sample.length;i++)sample[i]=rand()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(sample,3))
 const path=Array.from({length:24},()=>new T.Vector4())
 const uniforms={mode:{value:0},tick:{value:0},scroll:{value:0},resolution:{value:720},strength:{value:0},path:{value:path}}
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   uniform vec4 path[24];
   uniform float mode,tick,scroll,strength,resolution;
   varying vec4 hue;
   void main(){
    float wind=mode==2.?8.:mode==1.?1.5:.41;
    float d=mod(66.*position.z-scroll-tick*wind*.36,66.);
    int n=int(d/3.);
    vec4 frame=mix(path[n],path[n+1],fract(d/3.));
    float k=position.x*127.41;
    float a=position.x*2.-1.;
    float side=a<0.?-1.:1.;
    float bob=sin(k+tick*(.9+position.z));
    float x=a*13.+bob*1.8;
    float y=mod(position.y*13.-tick*(1.45+position.x*.92),13.);
    vec3 c=vec3(.96,.985,1.);
    float opacity=.94,radius=.037+position.y*.055;
    if(mode==2.){
     x=mod(x+tick*wind,24.)-12.;
     y=2.34*position.y+.65*bob;
     c=vec3(1.,.81,.48);
     opacity=.52;
    }else if(mode==3.){
     x=side*(10.8+abs(a)*8.+bob*.6);
     y=mod(position.y*17.+tick*(1.29+position.x),17.)-4.;
     c=vec3(.56,1.,1.);
     radius*=3.;
     opacity=.69;
    }else if(mode==4.||mode==5.){
     x=side*(7.6+abs(a)*5.+bob*.41);
     float u=fract(position.y+tick*(.33+position.x*.4));
     y=u*5.-.63;
     c=mode==4.?vec3(1.,.54+.34*position.z,.17):vec3(.74,.96,1.);
     opacity=1.-u*u;
     if(mode==5.){radius*=2.4;opacity*=.5;}
    }else if(mode==6.){
     c=vec3(1.,.91,.33);
     opacity=.45+.38*bob;
     y=position.y*4.+.44*bob;
    }
    vec3 p=frame.xyz+vec3(x*cos(frame.w),y,x*sin(frame.w));
    vec4 q=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*q;
    gl_PointSize=clamp(radius*resolution*projectionMatrix[1][1]*.5/max(1.,-q.z),1.,13.);
    hue=vec4(c,opacity*strength*smoothstep(1.4,5.,-q.z)*(1.-smoothstep(41.,62.,-q.z)));
   }`,
  fragmentShader:`
   uniform float mode;
   varying vec4 hue;
   void main(){
    float d=length(gl_PointCoord-.5)*2.;
    float mask=1.-smoothstep(.57,1.,d);
    if(mode==3.)mask*=.15+.85*smoothstep(.34,.64,d);
    gl_FragColor=vec4(hue.rgb,hue.a*mask);
   }`
 })
 const points=new T.Points(geo,mat)
 points.frustumCulled=false;points.visible=false;points.name='沿途微粒'
 const size=new T.Vector2()
 points.onBeforeRender=renderer=>{uniforms.resolution.value=renderer.getDrawingBufferSize(size).y}
 root.add(points)
 function update(g,area,quality){
  const mode=tourMotes[area.id],u=g.z%640
  points.visible=!!mode&&u>0&&u<640
  if(!points.visible)return
  const n=quality==='high'?560:quality==='medium'?312:136
  geo.setDrawRange(0,mode===6||mode===4?n/2:n)
  uniforms.mode.value=mode
  uniforms.strength.value=smoothTour(Math.min(u,640-u)/42)
  uniforms.tick.value=g.time
  uniforms.scroll.value=g.z%66
  for(let i=0;i<path.length;i++){
   const z=g.z-6+i*3,p=g.route.map(z)
   path[i].set(p.x,g.route.road(z),p.z,p.angle)
  }
 }
 return {update,reset(){points.visible=false}}
}
