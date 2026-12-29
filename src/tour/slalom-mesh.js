import {tourSlalomTarget} from './slalom.js'
import {TourMesh} from './mesh.js'

// Open, luminous three-part arches. Unlike the solid striped barriers these
// don't block the deck. The next ring turns gold on the same step as scoring.
function tourLightRing(T,color){
 const m=new TourMesh()
 const p=(i,r)=>[Math.sin(i*Math.PI/18)*r,1.17+Math.cos(i*Math.PI/18)*r,0]
 for(let i=0;i<36;i++){
  if(i%12===6)continue
  m.quad(p(i,1.12),p(i+1,1.12),p(i+1,.93),p(i,.93),0x173653)
  const rim=(j,r)=>{const pt=p(j,r);pt[2]=-.012;return pt}
  m.quad(rim(i,1.081),rim(i+1,1.081),rim(i+1,.964),rim(i,.964),color,4)
 }
 for(let i=0;i<2;i++){
  const y=2.6+.25*i
  for(const s of [-1,1])m.quad([s*.35,y+.14,0],[0,y,0],[0,y+.115,0],[s*.35,y+.26,0],color,4)
 }
 return m.geometry(T)
}
// The dotted trail is the same curve used in the swept-envelope test.
function tourSlalomTrail(T,material,g,p){
 const z=p.marks[0].z,m=new TourMesh(g.route,z)
 for(let s=z-12;s<p.marks[2].z;s+=2.7){
  const x=tourSlalomTarget(p,s),next=tourSlalomTarget(p,s+.83)
  for(const d of [-1,1]){
   const a=x+d*.26,b=next
   m.quad([a,.032,s],[b,.032,s+.51],[b,.032,s+.84],[a,.032,s+.33],0xffcf53,4)
  }
 }
 const trail=m.bake(T,material)
 trail.name='追光引导'
 return trail
}
export function buildTourSlalom(T,root,material){
 const layer=new T.Group()
 layer.name='追光门';root.add(layer)
 const current=tourLightRing(T,0xffc443),next=tourLightRing(T,0x69f4ff)
 const rings=[0,1,2].map(()=>{
  const o=new T.Mesh(current,material)
  layer.add(o)
  return o
 })
 let trail,active
 function reset(){
  if(trail){layer.remove(trail);trail.geometry.dispose();trail=active=null}
  layer.visible=false
 }
 function update(g){
  const p=g.tour.slalom.race
  if(!p||p.done||p.marks[0].z-g.z>110){reset();return}
  if(active!==p){
   reset();active=p
   trail=tourSlalomTrail(T,material,g,p);layer.add(trail)
  }
  layer.visible=true
  trail.visible=g.display?.values.hints!=='hazard'
  for(let i=0;i<3;i++){
   const ring=rings[i],mark=p.marks[i],pos=g.route.map(mark.z,mark.x)
   ring.visible=i>=p.next
   ring.geometry=i===p.next?current:next
   ring.position.set(pos.x,g.route.road(mark.z)+.066*Math.sin(g.time*3+i),pos.z)
   ring.rotation.set(0,-pos.angle,0,'YXZ')
  }
 }
 return {reset,update}
}
