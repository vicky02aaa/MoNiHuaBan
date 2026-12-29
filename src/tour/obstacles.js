import {clamp,mixSeed,smoothTour} from '../math.js'
import {tourRegions,tourWidth} from './route.js'

// Four authored encounters per biome. A model is reusable, but its motion,
// response and clearance are separate from the artwork. w and depth are
// half-extents. Gameplay uses the exact same descriptors as the mesh builder.
const tourKinds={
 jump:'跃过',duck:'下蹲',side:'绕行',break:'冲破',spring:'借力',deck:'登顶',
 ramp:'飞跃',slow:'避开',boost:'顺势加速',ice:'稳住方向',wind:'迎风修正'
}
function feature(label,model,kind,motion,w,h,depth,extra={}){
 return Object.freeze({label,model,kind,motion,w,h,depth,...extra})
}
const tourBook={
 summit:[
  feature('积雪木栅','fence','jump','still',1.84,.63,.17),
  feature('冰棱门','icicle','duck','lift',1.77,1.84,.32),
  feature('落雪巨石','rock','side','roll',.97,2.07,1),
  feature('薄冰墙','glass','break','still',1.63,1.94,.13)],
 resort:[
  feature('滑雪板架','skis','jump','pop',1.52,.78,.37),
  feature('吊椅','chair','duck','swing',1.68,2.18,.56),
  feature('压雪车','plow','deck','drive',1.31,1.33,2.46),
  feature('弹性雪垫','tube','spring','still',1.63,.22,1.61,{impulse:8.7})],
 ridge:[
  feature('防风索','cable','jump','pulse',2.04,.57,.17),
  feature('测风翼','wing','duck','sweep',1.45,1.64,.51),
  feature('风机叶片','blade','side','swing',.68,2.86,.47),
  feature('山口侧风','vane','wind','gust',1.86,.03,3.41,{push:4.6})],
 forest:[
  feature('盘根','root','jump','still',1.63,.62,.61),
  feature('倒伏松枝','bough','duck','drop',2.03,1.78,.47),
  feature('滚木','log','jump','roll',1.23,.92,.57),
  feature('木板屏障','plank','break','tip',1.68,1.89,.17)],
 falls:[
  feature('碎桥板','plank','jump','pop',1.76,.61,.67),
  feature('水帘横索','cable','duck','swing',1.95,1.45,.17),
  feature('涌泉','spray','spring','pulse',1.23,.23,2.06,{impulse:9.2}),
  feature('湿滑苔藓','patch','ice','still',1.87,.038,4.71)],
 mesa:[
  feature('风滚草','brush','jump','bounce',.69,.84,.58),
  feature('岩穴垂石','rock','duck','still',1.9,2.24,.75),
  feature('岩柱','column','side','drop',1,3.62,.92),
  feature('流沙坑','dune','slow','gust',1.9,.06,3.52,{drag:4.7})],
 pass:[
  feature('防撞水马','barrier','jump','slide',1.18,.77,.31),
  feature('限高杆','arm','duck','pulse',1.92,1.42,.21),
  feature('山道巴士','bus','deck','incoming',1.26,1.89,3.62),
  feature('滑坡土堆','rock','ramp','rise',1.48,.8,2.45,{impulse:5.7})],
 blossom:[
  feature('花坛矮墙','flower','jump','still',1.44,.66,.59),
  feature('飘动暖帘','fabric','duck','flutter',2.03,1.95,.16),
  feature('骑行客','bike','side','avoid',.59,1.76,1.1),
  feature('纸灯笼墙','paper','break','swing',1.55,1.95,.25)],
 arches:[
  feature('街边石凳','bench','deck','still',1.48,.52,.45),
  feature('钟楼摆锤','bell','duck','swing',1.06,2.48,.76),
  feature('木轮货车','cart','side','drift',.88,1.47,1.48),
  feature('弹力遮阳棚','awning','spring','pulse',1.62,.36,2.2,{impulse:7.7})],
 park:[
  feature('抬升滑台','ledge','deck','lift',1.36,.7,2.36),
  feature('悬挂滑板','skate','duck','sweep',1.69,1.56,.42),
  feature('转动跳箱','vault','side','pivot',1.12,1.42,.75),
  feature('弧面跳板','wedge','ramp','still',1.65,1.34,3.15,{impulse:7.7})],
 avenue:[
  feature('滚动足球','ball','jump','bounce',.44,.77,.42),
  feature('咖啡摊篷','awning','duck','fold',1.69,1.61,.52),
  feature('滑出车位的轿车','sedan','deck','door',1.2,1.24,2.35),
  feature('纸箱堆','box','break','slide',1.37,1.75,.71)],
 towers:[
  feature('通风机组','fan','deck','still',1.35,1.08,1.65),
  feature('外墙吊篮','cage','duck','lift',1.86,2.25,.54),
  feature('伸缩检修梯','stairs','side','extend',1.22,2.41,1.03),
  feature('玻璃天窗','glass','spring','crack',1.61,.18,2.04,{impulse:8.5})],
 market:[
  feature('翻倒果篮','fruit','jump','roll',.86,.74,.56),
  feature('灯会招牌','sign','duck','swing',1.78,2.02,.16),
  feature('外卖车','bike','side','incoming',.56,1.72,1.23),
  feature('易碎瓦罐','jar','break','roll',.76,1.18,.73)],
 rain:[
  feature('排水井盖','lid','jump','pop',1.17,.58,.73),
  feature('积水管道','pipe','duck','pulse',1.84,1.79,.31),
  feature('横穿的伞客','walker','side','avoid',.65,1.96,.54),
  feature('深水洼','puddle','slow','still',1.95,.05,3.54,{drag:6.4})],
 flyover:[
  feature('散落轮胎','tire','jump','roll',.61,1.09,.56),
  feature('路牌背架','gantry','duck','drop',2.27,1.75,.24),
  feature('变道厢车','van','deck','drift',1.09,1.66,2.52),
  feature('运车板','wedge','ramp','lower',1.28,1.17,3.6,{impulse:6.8})],
 site:[
  feature('钢筋束','rods','jump','swing',1.33,.79,.44),
  feature('起重钢梁','beam','duck','lift',1.93,1.76,.45),
  feature('施工升降台','lift','deck','rise',1.56,1.35,2.36),
  feature('活动围挡','fence','ramp','tip',1.7,1.07,2.82,{impulse:6.4})],
 mill:[
  feature('热力管线','pipe','jump','pulse',1.77,.68,.44),
  feature('液压冲床','press','duck','slam',1.75,2.39,.82),
  feature('工业风扇','fan','side','pivot',1.21,2.75,.39),
  feature('运料传送带','belt','boost','pulse',1.32,.05,3.62,{force:8})],
 rail:[
  feature('轨枕','ties','jump','rise',1.82,.59,.88),
  feature('信号臂','arm','duck','fold',1.71,1.59,.25),
  feature('对向机车','train','deck','incoming',1.49,2.1,4.65),
  feature('货运平车','wagon','deck','drive',1.42,.79,3.78)],
 metro:[
  feature('检修小车','trolley','jump','drive',1.14,.89,.87),
  feature('自动卷帘门','shutter','duck','slam',1.96,2.56,.21),
  feature('地铁车头','metro','deck','drive',1.47,1.92,4.28),
  feature('站台闸片','glass','break','extend',1.15,1.54,.34)],
 dam:[
  feature('闸口栅格','grate','jump','lift',1.63,.77,.16),
  feature('泄压活塞','press','duck','pulse',1.38,2.49,.74),
  feature('水压墙','spray','side','sweep',1.45,2.47,.73),
  feature('泄洪急流','spray','boost','gust',1.4,.07,4.13,{force:10})],
 beach:[
  feature('横滑冲浪板','surf','jump','drift',1.54,.48,.45),
  feature('遮阳伞','parasol','duck','flutter',1.39,1.71,.87),
  feature('沙滩清洁车','sweeper','deck','sweep',1.09,1.29,1.84),
  feature('沙丘','dune','ramp','still',1.83,1.17,3.39,{impulse:6.7})],
 port:[
  feature('滚落油桶','barrel','jump','roll',.84,1.04,.55),
  feature('悬吊货柜','container','duck','swing',1.54,2.79,.87),
  feature('运输货车','truck','deck','drive',1.32,1.78,3.58),
  feature('折叠托盘','pallet','break','tip',1.36,1.45,.45)],
 span:[
  feature('伸缩桥缝','grate','jump','extend',1.85,.64,.39),
  feature('坠落拉索','cable','duck','drop',2.28,1.46,.15),
  feature('横向强风','vane','wind','sweep',1.46,.038,4.24,{push:6.3}),
  feature('断裂桥面','slab','ramp','crack',1.55,1.53,3.45,{impulse:8.1})],
 reef:[
  feature('舱底阀门','valve','jump','pivot',1.06,.8,.45),
  feature('气密舱门','shutter','duck','slide',1.61,2.27,.36),
  feature('巡检潜航器','sub','side','swing',1.12,1.75,1.97),
  feature('气泡推进器','tube','boost','rise',1.28,.05,2.94,{force:13})],
 fair:[
  feature('旋转木马','horse','jump','bounce',1.21,1.12,.59),
  feature('钟摆座舱','cage','duck','swing',1.34,2.16,.63),
  feature('碰碰车','bumper','deck','bounce',1.07,1.15,1.48),
  feature('蹦床','tube','spring','pulse',1.57,.34,2.33,{impulse:10.1})]
}
export const tourFeatures=Object.freeze(Object.fromEntries(tourRegions.map(r=>[r.id,Object.freeze(tourBook[r.id])])))
export const tourNotice=(v,closing=0)=>Math.max(46,(v+Math.max(0,closing))*1.52+10)
export function tourFeaturePose(o,t,z){
 const {spec,phase}=o,k=spec.motion
 const wave=Math.sin(phase+t*1.44),fast=Math.sin(phase+t*2.43)
 const f=smoothTour((o.homeZ-z-11)/32)
 // Approach-driven transformations settle before contact. Moving decks use
 // real time and brake at the ends of a short, reserved section of track.
 let x=o.baseX,s=o.homeZ,height=spec.h,bottom=o.kind==='duck'?1.19:0,spin=0
 const shift=Math.sign(o.baseX)||1
 switch(k){
 case 'swing':x+=.78*wave;bottom+=bottom?.13*Math.abs(wave):0;break
 case 'roll':x+=1.24*wave;spin=wave*2.2;break
 case 'drift':x+=.85*Math.sin(phase+t*.91);s+=2.8*wave;break
 case 'slide':x+=.93*fast;break
 case 'sweep':x+=1.21*Math.sin(t*1.9+phase);break
 case 'avoid':x+=(o.yieldSide||shift)*1.55*(1-f);break
 case 'door':x+=shift*.96*(1-f);break
 case 'drive':s+=5*(2*smoothTour((t-(o.armed??t))/2.8)-1);break
 case 'incoming':s+=5.8*(1-2*smoothTour((t-(o.armed??t))/2.3));break
 case 'pulse':height+=.11*fast;if(bottom)bottom+=.1*fast;break
 case 'bounce':x+=.83*wave;height+=.29*Math.abs(fast);break
 case 'lift':height+=.14*wave;if(bottom)bottom+=.14*wave;break
 case 'slam':bottom+=.66*Math.max(0,wave);height+=bottom-1.19;break
 case 'flutter':bottom+=.086*fast;height+=.08*wave;break
 case 'extend':x-=shift*.69*(1-f);break
 case 'fold':case 'drop':case 'lower':
  if(bottom){height+=1.5*f;bottom+=1.5*f}
  else height+=f*(o.kind==='ramp'?.42:2.3)
  break
 case 'pop':case 'rise':height*=1-.83*f;break
 case 'pivot':x+=.46*fast;spin=t*3;break
 case 'gust':x+=.53*wave;break
 case 'crack':height*=1-.48*f;break
 case 'tip':height*=1+.38*f;break
 }
 if(['slow','wind','ice','boost'].includes(o.kind))height=spec.h
 // Large-scale scenery converges on the playable obstacle at least 32 m
 // before interception. The artwork is transformed from this same pose.
 if(o.cue){
  const open=smoothTour((o.homeZ-z-32)/40)
  if(o.cue==='lower'||o.cue==='tumble'){
   const above=(o.cue==='lower'?5.8:4.2)*open*open
   bottom+=above;height+=above
   if(o.cue==='tumble')spin+=open*4
  }else if(o.cue==='sweep'||o.cue==='rollIn')x*=1-open*.88
  else height*=1-.84*open
 }
 return {x,z:s,h:height,bottom,spin}
}
export function makeTourObstacle(spec,z,x,seed,id,region){
 const o={id,spec,region,homeZ:z,baseX:x,w:spec.w,depth:spec.depth,kind:spec.kind,coast:false,
  name:tourKinds[spec.kind]+' · '+spec.label,phase:(seed%628)/100,hit:false,resolved:false}
 return Object.assign(o,tourFeaturePose(o,0,z-120))
}

const lateralTravel={swing:.78,roll:1.24,drift:.85,slide:.93,sweep:1.21,avoid:1.55,door:.96,bounce:.83,extend:.69,pivot:.46,gust:.53}
const stationTravel={drive:5,incoming:5.8,drift:2.8}
export function tourBounds(o){
 const side=o.w+(lateralTravel[o.spec.motion]||0)+(o.kind==='duck'?.085:0)
 const reach=o.depth+(stationTravel[o.spec.motion]||0)
 const sweep=o.cue==='sweep'||o.cue==='rollIn'
 return {left:(sweep?Math.min(0,o.baseX):o.baseX)-side,right:(sweep?Math.max(0,o.baseX):o.baseX)+side,
  from:o.homeZ-reach,to:o.homeZ+reach}
}
// The two continuous 0.95 m corridors at ±3.73 m separate the fast line
// from the optional elevated lines. Check the entire sweep, not a pose.
export function validTourBlock(gates,profile){
 if(gates.length>profile.maxObstacles)return false
 let previous=null,previousZ=-Infinity
 for(const gate of gates){
  const b=tourBounds(gate)
  if(!Object.values(b).every(Number.isFinite)||b.left< -3.24||b.right>3.24||
   gate.homeZ-previousZ<profile.spacing||previous&&b.from-previous.to<21)return false
  if(gate.kind==='duck'&&gate.spec.h<=1.2)return false
  previous=b;previousZ=gate.homeZ
 }
 return true
}
export function makeTourBlock(route,n,profile,level=0){
 const start=n*160,area=route.regionAt(start),seed=mixSeed(route.seed,n+10473)
 const cycle=mixSeed(route.seed,Math.floor(n/4)+11668)
 const order=n<4?n:(cycle+n)%4,step=cycle&4?1:3
 // Recovery, build-up, burst, set piece. No surprise objects appear inside
 // the active block if the player slows down, pauses, or misses a trick.
 const target=[2,2,3,2][n%4]+(level>=1?1:0)-(level<0?1:0)
 const count=clamp(target,n%4===2?2:1,profile.maxObstacles)
 const library=tourFeatures[area.id]
 const slots={1:[88],2:[58,119],3:[38,80,122],4:[29,63,97,131]}
 function create(size,centered=false){
  return slots[size].map((at,i)=>{
   const h=mixSeed(seed,i+37)
   const spec=library[(order+(n%4===2&&size===2?1:step)*i)%4]
   const z=start+at+(h%5)-2
   const limit=Math.max(0,3.11-spec.w-(lateralTravel[spec.motion]||0))
   const x=centered||n===0&&i===0?0:((h&256)?1:-1)*Math.min(limit,.16+(h>>>15)%136/100)
   return makeTourObstacle(spec,z,x,h,n*4+i,area.id)
  })
 }
 for(let size=count;size>=1;size--){
  const plan=create(size)
  if(validTourBlock(plan,profile))return plan
 }
 // A single centred, pre-validated fixture is the last fallback.
 const safe=create(1,true)
 return validTourBlock(safe,profile)?safe:[]
}
