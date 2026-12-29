import {buildTourParticles} from './particles.js'
import {buildTourSlalom} from './slalom-mesh.js'
import {buildTourLife} from './life.js'
import {tourIncidentRenderer} from './incident-mesh.js'
import {tourLineGeometry} from './line-mesh.js'
import {buildTourProps} from './props.js'
import {tourRng,TourMesh,tourMix} from './mesh.js'
import {tourMaterials} from './paint.js'
import {tourGround,tourNatural} from './terrain.js'
import {tourUrban} from './city.js'
import {tourMonuments} from './landmarks.js'
import {smoothTour} from '../math.js'

export function buildTourWorld(T,scene){
 const {uniforms,world,sky}=tourMaterials(T)
 const root=new T.Group()
 root.name='万里长坡';scene.add(root)
 const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),sky)
 backdrop.renderOrder=-100;backdrop.frustumCulled=false;root.add(backdrop)
 const props=buildTourProps(T,root,world)
 const incident=tourIncidentRenderer(T,root,world)
 const life=buildTourLife(T,root,world)
 const particles=buildTourParticles(T,root)
 const slalom=buildTourSlalom(T,root,world)
 const cells=new Map(),tasks=[]
 let current,owner,lastQuality
 function release(mesh){if(mesh){root.remove(mesh);mesh.geometry.dispose()}}
 function* construct(route,i,detail){
  const start=i*80,m=new TourMesh(route,start),area=route.regionAt(start)
  const next=tourRng(route.seed,i+(detail?19999:0))
  if(!detail){
   tourGround(m,area,start,next)
   tourLineGeometry(m,area,start)
   yield
   tourMonuments(m,area,start,next)
   yield
  }
  if(area.index<=7)tourNatural(m,area,start,next,detail)
  yield
  tourUrban(m,area,start,next,detail)
  if(!m.pos.length)return null
  const mesh=m.bake(T,world)
  mesh.userData.tourCell=i
  mesh.userData.detail=detail
  mesh.name=area.name+(detail?' · 近景':' · 主景')
  root.add(mesh)
  return mesh
 }
 function reset(){
  for(const c of cells.values()){release(c.main);release(c.detail)}
  props.reset();incident.reset();life.reset();particles.reset();slalom.reset()
  tasks.length=0;cells.clear();current=owner=null;root.visible=false
 }
 function tick(job){
  const {cell,key,gen}=job
  const result=gen.next()
  if(result.done)cell[key]=result.value
  return result.done
 }
 function update(g,t){
  const r=g.route,idx=Math.floor(g.z/80)
  if(owner!==r){reset();owner=r;root.visible=true}
  props.update(g)
  incident.update(g)
  life.update(g)
  slalom.update(g)
  const quality=g.display?.active??'high'
  const far=quality==='high'?5:quality==='medium'?4:3
  const near=quality==='high'?2:1
  if(current!==idx||lastQuality!==quality){
   lastQuality=quality
   tasks.length=0
   for(const [i,c] of cells){
    if(i<idx-1||i>idx+far){release(c.main);release(c.detail);cells.delete(i)}
    else if(i>idx+near&&c.detail){release(c.detail);delete c.detail}
   }
   for(let i=idx-1;i<=idx+far;i++){
    if(!cells.has(i))cells.set(i,{})
    const cell=cells.get(i)
    for(const key of ['main','detail']){
     const detail=key==='detail'
     if(cell[key]!==undefined||detail&&i>idx+near)continue
     const job={cell,key,gen:construct(r,i,detail)}
     if(i-idx>(detail?1:Math.min(3,far-1)))tasks.push(job)
     else while(!tick(job)){}
    }
   }
   current=idx
  }
  if(tasks.length&&tick(tasks[0]))tasks.shift()
  const {night,dusk}=r.light(g.z),weather=r.weather(g.z),area=r.regionAt(g.z)
  particles.update(g,area,quality)
  const u=g.z%640,depth=area.id==='reef'?smoothTour(Math.min(u,640-u)/54):0
  const horizon=tourMix(tourMix(tourMix(0xdeeefc,0xffc7a8,dusk),0x39436c,night),0x137a98,depth)
  uniforms.horizon.value.set((horizon>>16)/255,((horizon>>8)&255)/255,(horizon&255)/255)
  uniforms.time.value=t
  uniforms.rideTime.value=g.time
  uniforms.night.value=night;uniforms.dusk.value=dusk;uniforms.rain.value=weather.rain
  uniforms.range.value=(293-67*weather.rain-126*depth)*(quality==='low'?.61:quality==='medium'?.82:1)
  uniforms.lean.value=quality==='low'?1:0
  uniforms.deep.value=depth
  uniforms.blackout.value=g.tour.stage.dark
  let cast=0
  const shapes=uniforms.casts.value
  if(quality!=='low')for(const o of g.obstacles){
   if(o.hit||o.h<.3||o.z<g.z-12||o.z>g.z+62)continue
   const p=r.map(o.z,o.x)
   shapes[cast++].set(p.x+.22,p.z+.15,1/(o.w+.31),1/(o.depth+.52))
   if(cast===shapes.length)break
  }
  for(;cast<shapes.length;cast++)shapes[cast].set(0,0,0,0)
 }
 const dir=new T.Vector3()
 function cameraFrame(camera){
  camera.getWorldDirection(dir)
  uniforms.skyPan.value=Math.atan2(dir.x,-dir.z)*.63
  uniforms.elevation.value=Math.asin(dir.y)
  uniforms.aspect.value=camera.aspect
  uniforms.fov.value=Math.tan(camera.fov*Math.PI/360)*2
 }
 return {root,update,reset,cameraFrame}
}
