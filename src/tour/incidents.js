import {clamp,mixSeed,smoothTour} from '../math.js'
import {tourFeatures,makeTourObstacle,tourBounds,validTourBlock,tourFeaturePose} from './obstacles.js'

// Each district has two directed set pieces. A second lap always selects the
// other one. "0" .. "3" index that district's own props. The third beat is
// optional and is capped by the player's selected rules and recent recovery.
// Fields describe the actual physics of the changing section between beats.
const incidentBook={
 summit:[
  ['雪线崩落','snow','powder','2 3 0','滚石后有薄冰，可破墙'],
  ['冰脊开裂','ice','heave','0 1 3','越过木栅，压低穿冰门']],
 resort:[
  ['缆车紧急制动','cable','frost','1 2 0','吊椅下蹲，借力上车'],
  ['白桦雪浪','snow','drift','3 forest2 1','借雪垫跳过横木']],
 ridge:[
  ['风机过载','wind','gust','2 0 1','避开叶片，再跳缆索'],
  ['逆风突围','kites','draft','3 1 0','顺风加速，低头穿翼']],
 forest:[
  ['巨杉倒伏','tree','rumble','1 2 0','先低头，再跃滚木'],
  ['林道木材散落','timber','brake','3 0 2','破板后留意树根']],
 falls:[
  ['山洪漫桥','flood','torrent','0 2 1','桥板抬起，借泉水弹跳'],
  ['峡谷缆桥松脱','cable','tilt','1 0 3','低头过索，跳断板']],
 mesa:[
  ['砂岩坍落','rocks','heave','2 1 3','绕岩柱，压身穿石洞'],
  ['峡谷沙暴','dust','powder','0 3 2','避开流沙，留出外线']],
 pass:[
  ['急弯错车','convoy','brake','2 0 1','对向巴士，可登顶或外切'],
  ['落石封道','rocks','rumble','3 summit2 0','利用土堆飞越滚石']],
 blossom:[
  ['花市开道','petals','drift','1 3 0','穿暖帘后冲破灯笼'],
  ['樱坂车队','riders','draft','2 0 1','礼让单车，跳过花坛']],
 arches:[
  ['钟楼断摆','clock','tilt','1 2 0','低姿过钟摆，避让手推车'],
  ['广场搭台','awning','spring','3 0 1','借棚弹起，落向石凳']],
 park:[
  ['碗池翻面','ramps','heave','3 0 2','起跳后对准升降台'],
  ['街头接力','riders','draft','1 2 3','低姿穿板，避开跳箱']],
 avenue:[
  ['车门突开','convoy','drift','2 3 1','登顶或让行，撞开纸箱'],
  ['路边看台收起','awning','brake','1 0 2','低头过棚，跳弹球']],
 towers:[
  ['玻璃幕墙脱落','glass','frost','1 metro3 3','降身躲吊篮，冲开玻璃'],
  ['天台吊篮失衡','hoist','tilt','2 1 0','避检修梯，穿吊篮']],
 market:[
  ['夜市巡游','lanterns','drift','1 3 0','低头过招牌，撞碎瓦罐'],
  ['摊车倾覆','timber','brake','0 2 3','跳果篮，避开来车']],
 rain:[
  ['雷暴停电','storm','dark','0 1 3','看反光标记，先跳后蹲'],
  ['积水倒灌','flood','slip','3 2 0','外线避水，留意伞客']],
 flyover:[
  ['匝道折起','ramps','tilt','3 2 0','借坡起跳，对准厢车'],
  ['轮胎散落','convoy','gust','0 1 2','先跃轮胎，再过龙门架']],
 site:[
  ['吊装失控','hoist','rumble','1 2 0','压身过梁，登升降台'],
  ['临时便桥升起','ramps','spring','3 0 1','借围挡弹射，避钢筋']],
 mill:[
  ['高炉喷发','embers','thermal','0 1 2','跃过热管，再躲冲床'],
  ['传送带暴走','sparks','draft','3 2 1','顺势提速，绕风扇']],
 rail:[
  ['快车抢道','train','rumble','2 1 0','迎车起跳，注意信号臂'],
  ['货列脱钩','cargo','draft','3 0 2','登平车，跃过轨枕']],
 metro:[
  ['站台封闭','blackout','dark','1 3 2','低头穿闸，再破门'],
  ['双车交错','train','gust','2 rail2 1','连续车顶，保留侧线']],
 dam:[
  ['水闸泄洪','flood','torrent','2 3 0','避开水墙，乘急流加速'],
  ['泄压反冲','steam','spring','1 0 3','低头过活塞，弹上栅格']],
 beach:[
  ['涌浪上岸','surf','torrent','0 3 2','跳过冲浪板，借沙丘起飞'],
  ['海滩旋风','kites','gust','1 2 0','压身过伞，注意横移车']],
 port:[
  ['吊柜滑脱','cargo','tilt','1 3 0','穿过吊柜，冲破托盘'],
  ['货车急刹','convoy','rumble','2 0 1','借尾门登车，再跳油桶']],
 span:[
  ['海桥断索','cable','gust','1 3 0','伏身过索，借裂面飞跃'],
  ['桥面起伏','surf','heave','0 2 3','跳过桥缝，迎风修正']],
 reef:[
  ['观鲸窗破裂','glass','torrent','metro3 2 0','撞开舷窗，避开潜航器'],
  ['深海断电','blackout','dark','1 3 2','低姿过舱门，借气泡加速']],
 fair:[
  ['摩天轮灯阵','sparks','spring','3 2 1','弹床起跳，落向碰碰车'],
  ['钟摆加速','lanterns','drift','1 0 3','低头躲座舱，飞过木马']]
}
export const tourIncidents=Object.freeze(Object.fromEntries(Object.entries(incidentBook).map(([area,list])=>
 [area,list.map(([name,scene,field,keys,hint],index)=>{
  const beats=keys.split(' ').map(k=>tourFeatures[k.slice(0,-1)||area][Number(k.at(-1))])
  return Object.freeze({area,index,name,scene,field,beats,hint})
 })])))
const incidentRewards=['guard','energy','wind','prism','score','cooldown']
export function tourIncidentAt(route,n){
 const s=n*160,a=route.regionAt(s),lap=Math.floor(s/16000)
 const index=(mixSeed(route.seed,a.index+6221)+lap)&1
 return tourIncidents[a.id][index]
}
// Stage tilts and water are clipped *before* the two shoulders. On a deck or
// in flight wheels have no ground friction, and no event steers a player for free.
export function incidentBand(e,s,x){
 const u=(s-e.middle)/e.radius
 return Math.abs(u)>=1?0:(1-u*u)**2*smoothTour((3.16-Math.abs(x))/.95)
}
export function incidentHeight(e,s,x,t){
 const f=incidentBand(e,s,x)
 if(!f)return 0
 switch(e.spec.field){
 case 'heave':return f*(.68+.32*Math.sin(4*t))
 case 'tilt':return f*(.5+.14*x*e.side*Math.sin(t*2.6))
 case 'rumble':return f*(.17+.12*Math.sin(t*9+s*.41))
 case 'spring':return f*.31
 case 'thermal':return f*.13
 case 'torrent':case 'slip':return f*(.095+.054*Math.sin(t*6+s))
 default:return f*.044
 }
}
export function makeTourIncident(route,n,profile,level=0){
 const spec=tourIncidentAt(route,n),start=n*160,hash=mixSeed(route.seed,n+6225)
 const side=hash&1?1:-1
 const count=clamp(2+Math.sign(level),1,Math.min(3,profile.maxObstacles))
 const timing={1:[92],2:[42,118],3:[31,80,129]}
 function choreograph(size){
  return timing[size].map((offset,i)=>{
   const beat=spec.beats[i],h=mixSeed(hash,i+17)
   const sign=i%2?-side:side
   const o=makeTourObstacle(beat,start+offset,0,h,n*4+i,spec.area)
   const margin=Math.max(0,3.12-tourBounds(o).right)
   o.baseX=sign*Math.min(margin,.32+((h>>>12)%81)*.01)
   o.stage=spec.scene
   o.cue=beat.kind==='duck'?'lower':beat.kind==='jump'?'tumble':beat.kind==='side'?'sweep':
    beat.kind==='ramp'||beat.kind==='spring'?'unfold':beat.kind==='deck'?'rollIn':'flare'
   Object.assign(o,tourFeaturePose(o,0,start-120))
   return o
  })
 }
 for(let i=count;i>=1;i--){
  const gates=choreograph(i)
  if(!validTourBlock(gates,profile))continue
  const a=tourBounds(gates[0]),b=gates[1]?tourBounds(gates[1]):null
  const from=b?a.to+1:start+10,to=b?b.from-1:a.from-1
  const middle=(from+to)/2,radius=Math.min(32,(to-from)*.5)
  return {id:n,spec,gates,start,side,middle,radius,first:gates[0].homeZ,
   last:gates.at(-1).homeZ,end:start+154,reward:incidentRewards[(hash>>>6)%incidentRewards.length]}
 }
 return null
}

export class TourStage{
 constructor(){
  this.queue=[];this.active=null;this.outcome=null;this.completed=0;this.broken=0
  this.impact=0;this.dark=0;this.intensity=0;this.force=0;this.notice=0
 }
 enqueue(event){this.queue.push(event)}
 prepare(g,dt,session){
  if(this.outcome&&(this.outcome.left-=dt)<=0)this.outcome=null
  this.impact=Math.max(0,this.impact-dt)
  this.force=this.intensity=this.dark=0
  while(this.queue.length&&this.queue[0].end+26<g.z)this.queue.shift()
  const next=this.queue[0]
  if(!next||g.z<next.start-52){this.active=null;return}
  if(this.active!==next){
   this.active=next;next.timer=0;next.phase=0;next.clear=0;next.failed=false;next.bounced=false
   next.since=g.z;this.notice++
   if(g.pursuit)g.challenge=null
  }
  const e=this.active,u=g.z-e.start
  e.timer+=dt
  this.intensity=smoothTour((u+52)/38)*smoothTour((180-u)/38)
  const k=e.spec.field
  if(k==='dark'||e.spec.scene==='storm')this.dark=this.intensity*(.85+.11*Math.sin(e.timer*16))
  const phase=g.z<e.first-52?0:g.z<e.first-20?1:g.z<e.end?2:3
  if(e.phase!==phase){e.phase=phase;if(phase===1||phase===2)this.impact=.34}
  const f=incidentBand(e,g.z,g.x)
  if(!f||g.air||g.grind||session.boarded)return
  switch(k){
  case 'gust':this.force=4.8*e.side*f;break
  case 'drift':this.force=Math.sin(g.time*2.2)*4*f;break
  case 'torrent':this.force=e.side*3.4*f;session.grip*=1-f*.47;session.drag-=3*f;break
  case 'slip':session.grip*=1-f*.55;session.drag+=4.5*f;break
  case 'powder':session.drag+=6.7*f;session.grip*=1-f*.32;break
  case 'brake':session.drag+=4.8*f;break
  case 'frost':session.grip*=1-f*.66;session.drag-=1.2*f;break
  case 'draft':session.drag-=9*f;session.boost=.28;break
  case 'tilt':this.force=-Math.sin(g.time*2.6)*4.1*e.side*f;break
  case 'rumble':this.force=Math.sin(g.z*1.54)*2*f;session.drag+=1.15*f;break
  case 'thermal':session.drag-=4.2*f;break
  }
 }
 support(g,dt,session){
  const e=this.active
  if(!e||g.grind)return 0
  const h=incidentHeight(e,g.z,g.x,g.time)
  if(!h)return 0
  session.pitch=(incidentHeight(e,g.z+.1,g.x,g.time)-incidentHeight(e,g.z-.1,g.x,g.time))*5
  session.lines.bank=(incidentHeight(e,g.z,g.x+.1,g.time)-incidentHeight(e,g.z,g.x-.1,g.time))*5
  if(!e.bounced&&!g.air&&g.v>5&&Math.abs(g.x)<2.52&&g.z>=e.middle&&g.z<e.middle+1.3&&
    (e.spec.field==='spring'||e.spec.field==='thermal')){
   e.bounced=true;g.y=h;g.launch('jump',e.spec.field==='thermal'?5.3:6.7);session.springs++
   g.award('借势腾空',320,'Clean',true)
  }
  return h
 }
 resolve(g){
  const e=this.active
  if(!e||e.settled)return
  e.clear=0
  for(const o of e.gates){
   if(o.hit&&o.kind!=='break')e.failed=true
   if(o.resolved&&(!o.hit||o.kind==='break'))e.clear++
  }
  if(e.clear<e.gates.length&&g.z<e.end)return
  e.settled=true
  const won=!e.failed&&e.clear===e.gates.length
  this.outcome={name:e.spec.name,won,left:2.6}
  if(won){
   this.completed++;g.crisisWins++
   const risk=e.gates.filter(o=>o.near||o.close||o.ridden||o.used).length
   const bonus=500+risk*180
   g.bank+=bonus
   if(g.pursuit)g.collectPickup({kind:e.reward,z:g.z,collected:false})
   else g.skill.energy=Math.min(100,g.skill.energy+12)
   g.say(e.spec.name+' · +'+bonus,'Perfect',1.35)
  }else this.broken++
 }
}
