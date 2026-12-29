import {tourLineHeight} from './tour/lines.js'
import {TourSession} from './tour/session.js'
import {makeTourRoute,tourRegions} from './tour/route.js'
import {clamp,mixSeed} from './math.js'
export {clamp,mixSeed}
export const blockSize=80
export const metroRoof=3.05
// Car mesh is 3.33 m wide including handles; the moving consist has a
// continuous longitudinal envelope. The rider radius includes arms and board.
export const metro=Object.freeze({x:3,half:1.68,length:34.1,spacing:11.35,first:5.67,sideRadius:.94,boardRadius:.43,frontRadius:.82})
export const localTrain=Object.freeze({...metro,x:-4.6,length:22.75,cars:2,offset:3})
export function localTravel(t){const v=13,b=2,straight=(64-v*b*.5)/v,c=clamp(t,0,straight),d=clamp(t-straight,0,b);return {distance:v*c+v*d-v*d*d/(2*b),speed:t<0?0:v*(1-d/b)}}
export const metroSide= y=>metro.x-metro.half-(metro.boardRadius+(metro.sideRadius-metro.boardRadius)*clamp((metroRoof-y-.18)/.92,0,1))
export const metroLaunchZones=Object.freeze([[898,906],[918,926]])
export function metroLaunchAt(z,x){return x>=-.24&&x<=.86&&metroLaunchZones.some(([a,b])=>z%1280>=a&&z%1280<b)}
// Brake into the station over the final 7.75 m, rather than stopping in one frame.
export function metroTravel(t){
 const v=6.2,brakeTime=2.5,straight=(45-v*brakeTime*.5)/v
 const coast=clamp(t,0,straight),brake=clamp(t-straight,0,brakeTime)
 return {distance:v*coast+v*brake-v*brake*brake/(2*brakeTime),speed:t<0?0:v*(1-brake/brakeTime)}
}
export function metroFrame(tail,z){
 const i=clamp(Math.floor((z-tail)/metro.spacing),0,2)
 return {i,relative:z-tail-metro.first-i*metro.spacing}
}
// Separate board rotation from the legs' full jump envelope.
export function flipProgress(t){
 const u=clamp((t-.115)/.715,0,1)
 return u*u*(3-2*u)
}
export function absorb(left,duration){
 if(!left||!duration)return 0
 const u=1-left/duration
 return Math.sin(Math.PI*Math.pow(clamp(u,0,1),.65))*duration
}
export const spots=[
 [13,0,'坡顶飞跃',' ','drop',1400],
 [65,1.2,'海风压弯','k','slide',2000],
 [111,-1,'水手抓板',' k','grab',3100],
 [159,2.45,'白浪扶栏','g','rail',5400,23],
 [221,0,'坡顶翻板',' j','flip',4600],
 [269,-3.65,'贴墙滑行','g','wall',25e2,24],
 [338,.4,'弯前飞跃','jk','spin',13800,0,13],
 [402,-3.6,'山道长台','g','ledge',5300,26],
 [470,0,'霞光转体','jk','spin',7500,0,11],
 [526,3.6,'岬角滑杆','g','rail',6100,28],
 [599,.2,'潮汐大翻板',' j','flip',6800]
].map(([z,x,name,key,type,base,len=0,min=0])=>({z,x,name,key,type,base,len,min}))
export const cars=[[87,-3.25],[136,-3.45],[200,-3.65],[248,3.65],[315,3.62],[378,-3.65],[449,3.4],[502,-3.6],[572,3.5],[614,-3.25]].map(([z,x])=>({z,x}))
const styles=['海滨公路','住宅坡道','潮风商店街','电车沿线']
const pool=[1,2,3,4,5,6,7]
// Integrate world-space headings at half-metre intervals. Station continues
// increasing through a reversal even when the world Z direction changes sign.
const period=1280
function bearing(s){
 if(s>=176&&s<316)return .98*Math.sin((s-176)*Math.PI/70)
 return Math.PI*(clamp((s-336)/100,0,1)-clamp((s-506)/100,0,1))
}
const spineX=[0],spineZ=[0]
for(let i=0;i<period*2;i++){
 const a=bearing(i*.5+.25)
 spineX.push(spineX[i]+.5*Math.sin(a))
 spineZ.push(spineZ[i]-.5*Math.cos(a))
}
function projectRoad(s,x=0){
 if(s<=176)return {x,z:-s,angle:0}
 const lap=Math.floor(s/period),d=s-lap*period,i=Math.floor(d*2),f=d*2-i,angle=bearing(d)
 return {x:lap*spineX[period*2]+spineX[i]*(1-f)+spineX[i+1]*f+x*Math.cos(angle),
  z:lap*spineZ[period*2]+spineZ[i]*(1-f)+spineZ[i+1]*f+x*Math.sin(angle),angle}
}
function curvature(s){
 const d=s%period
 return (bearing(d+.5)-bearing(d-.5))
}
const switchback=z=>z%period>=320&&z%period<640
export const expansionSpecs=Object.freeze({
 lantern:Object.freeze({id:'lantern',name:'星灯高街',color:0xff629a}),
 mountain:Object.freeze({id:'mountain',name:'云岭盘山道',color:0xffcf72}),
 construction:Object.freeze({id:'construction',name:'高架施工区',color:0xffa257}),
 roof:Object.freeze({id:'roof',name:'天台捷径',color:0xff83c9}),
 maintenance:Object.freeze({id:'maintenance',name:'地铁检修区',color:0x76f9e8})
})
const lanternBlock=z=>z>=0&&z%2560>=160&&z%2560<320
export function expansionAt(z,coast=false){
 if(coast&&lanternBlock(z))return expansionSpecs.lantern
 if(z<0||Math.floor(z/period)%2!==1)return null
 const u=z%period
 if(u>=160&&u<480)return expansionSpecs.mountain
 if(u>=640&&u<800)return coast?expansionSpecs.roof:expansionSpecs.construction
 if(coast&&u>=960&&u<1120)return expansionSpecs.maintenance
 return null
}
export function makeRoute(seed){
 function profile(z,vertical){
  const n=Math.floor(z/160),u=z/160-n,h=mixSeed(seed,n)
  const original=vertical?1.35*Math.cos(z*.043):8*Math.sin(z*.021)+4*Math.sin(z*.039)-1.5*Math.sin(z*.061)
  if(n<4)return original
  const amp=vertical?1.2+(h%18)*.12:((h>>>9)%5===0?0:6+((h>>>16)%8))
  const sign=h&(vertical?128:256)?-1:1
  const wave=Math.sin(Math.PI*u)**2
  const value=amp*sign*wave*(!vertical&&h%3===0?Math.sin(2*Math.PI*u):1)
  if(n>4)return value
  const fade=u*u*(3-2*u)
  return original*(1-fade)+value*fade
 }
 const center=z=>{
  const d=z%period
  const weight=ease(Math.max((168-d)/32,(d-612)/40))
  return (1-.96*ease((d-800)/45)*ease((1280-d)/50))*weight*(profile(z,false)+5.7*Math.sin(z*.036)+2.8*Math.sin(z*.062))
 }
 // Integrated grade bands. Smooth transitions prevent a step at each crest.
 const bands=[[0,.165],[112,.257],[192,.132],[272,.046],[304,-.043],[320,.165]]
 function elevation(z){
  let h=-Math.floor(z/320)*50.38400000000001,u=((z%320)+320)%320
  for(let i=0;i<5;i++){
   const [start,a]=bands[i],[end,b]=bands[i+1],span=end-start
   const t=clamp(u-start,0,span),d=Math.max(0,t-span+8)
   h-=a*t+(b-a)*d*d/16
  }
  return h
 }
 // The start crest, vehicle surface and camera use the same continuous descent.
 const road=z=>elevation(z)+.21*profile(z,true)+2.8*ease((31-z)/22)
  +(expansionAt(z)?.id==='mountain'?1.8*Math.sin(Math.PI*(z%period-160)/320)**2:0)
 const floor=road
 const district=n=>{
  const zone=Math.floor(n/2)
  if(zone<4)return [0,1,2,3][Math.max(0,zone)]
  const part=(zone-4)%4,cycle=Math.floor((zone-4)/4)
  const order=mixSeed(seed,cycle+202)
  return part===0?0:1+((part-1+order%3)*(order&8?1:2))%3
 }
 function section(n){
  const start=n*blockSize,end=start+blockSize,area=district(n),label=styles[area]
  const h=mixSeed(seed,n+13)
  if(n<8)return {spots:spots.filter(s=>s.z>=start&&s.z<end),cars:cars.filter(c=>c.z>=start&&c.z<end),area,label}
  const zone=expansionAt(start+2)
  if(zone?.id==='mountain'&&n%16===2){
   const rails=[{z:start+24,x:-3.45,name:'山脊长杆',type:'rail',key:'g',base:1100,len:28,h:.69}]
   // Later laps can offer a second, offset rail; the centre remains open.
   if(n>=50&&h%2===0)rails.push({z:start+56,x:-2.85,name:'山脊接力滑杆',type:'rail',key:'g',base:850,len:17,h:.69})
   return {spots:rails,cars:[{z:start+65,x:3.6}],area,label:zone.name}
  }
  if(zone?.id==='construction'){
   const second=n%16===9
   return {spots:[{z:start+(second?52:18),x:-3.45,name:second?'钢架滑杆':'施工滑台',type:second?'rail':'ledge',key:'g',base:850,len:second?16:18}],cars:[{z:start+74,x:3.65}],area,label:zone.name}
  }
  const order=mixSeed(seed,Math.floor(n/7)+53)
  const tmpl=spots[pool[(n%7*(1+order%6)+(order>>>12))%7]]
  const z=start+18+h%17
  let x=tmpl.x
  if(tmpl.type!=='wall'&&h&256)x=-x
  if(tmpl.type==='flip'||tmpl.type==='grab')x=((h>>>13)%25-12)/10
  const trick={...tmpl,x,z,len:tmpl.len?18+((h>>>18)%10):0}
  const car={z:start+59+((h>>>24)%9),x:(x>0?-1:1)*(3.08+((h>>>11)%5)*.12)}
  return {spots:[trick],cars:[car],area,label}
 }
 function wallLinks(n){
  const sectionData=section(n),links=[]
  for(const wall of sectionData.spots.filter(s=>s.type==='wall')){
   const start=wall.z+wall.len+3
   const end=Math.min((n+1)*blockSize-3,...sectionData.cars.filter(c=>c.z>start).map(c=>c.z-6))
   if(end-start>=8)links.push({...wall,z:start,len:Math.min(15,end-start),linked:true,name:'接续墙面',base:1200})
  }
  return links
 }
 function landmark(z){
  const n=Math.floor(z/blockSize),area=district(n)
  if(n<1)return ''
  if(switchback(z))return z%period<480?'cliff':'cape'
  if(z%period>=160&&z%period<320)return 'slalom'
  if(area===0)return 'bridge'
  if(area===1)return n%2?'tunnel':'mountain'
  if(area===3)return 'crossing'
  return ''
 }
 const names={slalom:'山樱连弯',cliff:'日落回头弯',cape:'灯塔岬',bridge:'晴海大桥',mountain:'山樱坡道',tunnel:'白石隧道',crossing:'电车道口'}
 // Each pair of links shares two nodes. Stations are in metres along the downhill axis.
 const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)}
 const market=z=>z>=0&&(z%2560<160||Math.floor(z/160)%16===12)
 const lanternSeed=z=>mixSeed(seed,Math.floor(z/2560)+917)
 function fork(z){
  if(lanternBlock(z))return (14+lanternSeed(z)%3)*ease((Math.min(z%160,160-z%160)-6)/21)
  const u=z%period
  if(u>=800)return 27*ease(Math.min(u-804,1280-u)/56)
  const d=z%160
  if(switchback(z))return (z%period<480?12:15)*ease((Math.min(d,160-d)-6)/48)
  if(market(z))return 15*ease((Math.min(d-20,156-d))/55)
  if(z<640||district(Math.floor(z/blockSize))!==0)return 0
  return 14*Math.sin(Math.PI*clamp((Math.min(d,160-d)-6)/112,0,.5))**2
 }
 const rise=z=>lanternBlock(z)?(4+(lanternSeed(z)%3)*.65)*ease((Math.min(z%160,160-z%160)-40)/26):z%period>=800?-6*ease((z%period-836)/44)*ease((1140-z%period)/62):switchback(z)?(z%period<480?-2.4:3.1)*ease((Math.min(z%160,160-z%160)-40)/22):market(z)?3.65*ease((Math.min(z%160-20,156-z%160)-33)/25):0
 const height=(z,branch)=>road(z)+(branch?rise(z):0)
 const pavement=z=>{
  const gap=fork(z),shop=market(z),roofZone=expansionAt(z,true)?.id==='roof',branch=roofZone?5.1:z%period>=840&&z%period<960?5.1+3.8*ease((z%period-840)/14)*ease((960-z%period)/6):switchback(z)?3.6:shop?3.25:5.1
  return {gap,main:4.8,branch,joined:gap>0&&gap<4.8+branch-.3,rise:rise(z),shop,bend:switchback(z)}
 }
 function network(z){
  const base=Math.floor(z/160)*160,shop=market(base)
  const sea=z%period>=800,from=sea?z-z%period+804:base+(shop?20:6),to=sea?from+476:base+(shop?156:154)
  const link=(id,branch)=>({id,from,to,
   point:s=>({x:center(s)+(branch?fork(s):0),y:height(s,branch),z:-s}),
   world:s=>({...projectRoad(s,center(s)+(branch?fork(s):0)),y:height(s,branch)}),
   width:branch?pavement(base+80).branch:4.8})
  const links=[link('main',false)]
  if(shop||fork(base+80)>0)links.push(link(lanternBlock(z)?'lantern':sea?'marine':switchback(z)?(z%period<480?'inside':'panorama'):shop?'market':'lake',true))
  return {from,to,links}
 }
 const stairs=z=>{
  if(!market(z)||expansionAt(z,true)?.id==='roof')return []
  const base=Math.floor(z/160)*160
  return [{z:base+79,len:28,x:-.85,name:'阶梯滑杆',type:'rail',base:360,stair:true},
          {z:base+97,len:32,x:.85,name:'下层滑杆',type:'rail',base:420,stair:true}]
 }
 // The same local centreline drives contact, post clearance and street meshes.
 const railX=(r,z)=>r.x+(r.arc||0)*Math.sin(Math.PI*clamp((z-r.z)/r.len,0,1))**2
 // Port roofs, towpath and handrails use the same station coordinates as their meshes.
 const portStages=[
  [1126,1136,'装卸斜坡',t=>2.9*ease(t)],
  [1136,1144,'货车车厢',()=>2.9],
  [1144,1156,'巴士车顶',()=>2.9],
  [1156,1172,'扶梯',t=>2.9+1.45*t],
  [1198,1208,'空调外机',()=>3.4],
  [1208,1218,'商店雨棚',()=>3.05],
  [1222,1246,'渡轮甲板',t=>2.45*(1-ease((t-.6)/.4))]
 ]
 function port(z,x){
  const u=z%period
  if(u<1126||u>=1246||Math.abs(x-2.55)>1.37)return null
  const s=portStages.find(([a,b])=>u>=a&&u<b)
  return s?{name:s[2],h:s[3]((u-s[0])/(s[1]-s[0]))}:null
 }
 const lineHeight=(z)=>{const u=z%period
  return u<1172?3.68+1.45*clamp((u-1156)/16,0,1):5.13-1.22*Math.sin(Math.PI*clamp((u-1172)/26,0,1))}
 // Local surface above the outside line. The centre remains a rolling bypass.
 function park(z,x){
  const u=z%period,w=clamp(Math.abs(x)/3.6,0,1)
  if(u>=880&&u<946)return 2.16*ease((u-884)/14)*ease((946-u)/18)*ease((x+8.85)/.4)*ease((-x-7.05)/.6)
  if(u>=1122&&u<=1198){
   const dx=clamp((x+2.75)/2.08,-1,1)
   return 1.88*(1-Math.sqrt(1-.95*dx*dx))*ease((-x-.38)/.5)*ease((u-1122)/9)*ease((1198-u)/9)
  }
  if(u>=960&&u<1120)return ease((u-960)/20)*ease((1120-u)/20)*(1.42*ease((x-.3)/2.15)+1.28*(Math.abs(x)/5.1)**4)
  if(u<517||u>=599)return 0
  if(u<587){
   // One continuous rim. Blend the transverse profiles, never carve a slot down the centre.
   const blend=ease((u-533)/22)
   const bowl=1.85*w*w*(.64+.36*w)
   const pipe=2.05*w**2.35
   return (bowl+(pipe-bowl)*blend)*ease((u-517)/10)*ease((587-u)/6)
  }
  return 1.12*((u-587)/12)**2*ease((1.35-Math.abs(x-1.45))/.72)
 }
 function street(z){
  if(lanternBlock(z)){
   const side=lanternSeed(z)&1?1:-1
   return [0,1].map(i=>({z:z-z%160+56+i*22,len:19,x:side*(1.85+i*.27),name:i?'星灯续杆':'星灯长杆',type:'rail',h:.78,stair:true,base:640}))
  }
  const u=z%period
  if(u>=800)return [[866,19,-1.55,'站台扶手'],[984,26,-1.55,'蓝潮滑杆'],[1016,28,-1.55,'深海接杆'],[1050,44,2.8,'穹顶高杆']].map(([s,len,x,name])=>({z:z-u+s,len,x,name,type:'rail',h:.78+park(s,x),stair:true,base:540}))
  if(u>=590&&u<630)return [{z:z-u+605,len:16,x:1.45,name:'出弯滑杆',type:'rail',h:.78,stair:true,base:680}]
  if(!market(z)||expansionAt(z,true)?.id==='roof')return []
  const b=Math.floor(z/160)*160
  return [...stairs(z),...[
   [55,14,-1.92,'木椅滑台',.5,320],
   [55,16,1.92,'花坛滑台',.57,370],
   [77,18,1.92,'弧形杆',.78,520,.52],
   [101,24,1.92,'断杆续接',.78,560]
  ].map(([start,len,x,name,h,base,arc])=>({z:b+start,len,x,name,h,base,arc,type:h<.7?'ledge':'rail',stair:true}))]
 }
 // Bounds are in branch coordinates. Geometry and physics share the same spans.
 const spans=[
  {id:'ramp',start:675,end:701,left:-1.84,right:5,h:t=>5.6*ease(t)},
  {id:'garage',start:701,end:713,left:-5,right:5,h:()=>5.6},
  {id:'walk',start:713,end:733,left:-5,right:-1.25,h:t=>5.6-2.1*ease(t)},
  {id:'terrace',start:733,end:753,left:-5,right:5,h:()=>3.5},
  {id:'awning',start:759,end:777,left:-.95,right:4.9,h:()=>2.85}
 ]
 const roofLink={id:'roofLink',start:753,end:759,left:1.35,right:4.9,h:t=>3.5-.65*ease(t)}
 const span=z=>expansionAt(z,true)?.id==='roof'&&z%period>=roofLink.start&&z%period<roofLink.end?roofLink:spans.find(s=>z%1280>=s.start&&z%1280<s.end)
 function roof(z,x=0){
  const s=span(z)
  return !s||x<s.left||x>s.right?0:s.h((z%1280-s.start)/(s.end-s.start))
 }
 function light(z){
  const u=z%1600
  const dusk=ease((u-320)/190)*(1-ease((u-1350)/250))
  const night=ease((u-580)/190)*(1-ease((u-1250)/200))
  return {dusk,night}
 }
 // A full turn returns to the same street station one storey lower.
 function spiral(z,t,lane=0){
  const anchor=z-z%period+708,a=2*Math.PI*t,r=9-lane,s=anchor+r*Math.sin(a)
  const x=center(anchor)+fork(anchor)+13-r*Math.cos(a)
  const y=height(anchor,true)+5.6*(1-t)
  return {s,x,y,a}
 }
 return {expansion:expansionAt,spiral,port,lineHeight,park,roof,span,light,stairs,street,wallLinks,railX,seed,map:projectRoad,curvature,network,height,center,road,floor,fork,pavement,section,landmark,label:z=>expansionAt(z)?.name||names[landmark(z)]||styles[district(Math.floor(z/blockSize))]}
}
// Deterministic visual weather; never changes friction or collision.
export function visualWeather(route,z,coast){
 if(route.weather)return route.weather(z)
 const u=z%2560,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
 const wet=Math.max(smooth((u-350)/60)*smooth((620-u)/65),smooth((u-1880)/50)*smooth((2240-u)/60))
 const covered=coast&&z%1280>=836&&z%1280<1120||route.landmark(z)==='tunnel'
 return {rain:covered?0:wet,tunnel:covered}
}
// Shared motion envelopes: fixed bounds, no velocity injection or input buffering.
export function transferEnvelope(speed,enhanced=false,transfer=false){
 const fast=transfer?clamp((speed-18)/12,0,1):0
 return {reach:(enhanced?1.48:1.12)+.18*fast,high:(enhanced?.72:.5)+.08*fast,settle:transfer?8+2*fast:8}
}
export function wallExitAngle(speed){return Math.min(.36,Math.asin(clamp(6.5/Math.max(1,speed),0,1)))}
// Distinct successfully completed action families, independent of score locks.
export function lineCategory(name){
 if(/墙|跨壁/.test(name))return 'wall'
 if(/滑杆|滑线|扶手|花坛|双桥|前桥|换杆/.test(name))return 'rail'
 if(/翻板|转板|转体|抓板|豚跳/.test(name))return 'air'
 if(/平衡|横滑|回切|折返/.test(name))return 'balance'
 if(/跨层|雨棚|列车|车厢|螺旋速降|渡轮/.test(name))return 'terrain'
 return null
}
export function lineLandingLoss(loss,count){return loss*(count>=4?.8:count>=2?.9:1)}
export function landingDynamics(turn,verticalSpeed,speed){
 const slip=Math.sin(turn),hard=Math.max(0,-verticalSpeed-8.5)
 const loss=clamp(.28*slip*slip+hard*.005,0,.1)
 return {retention:1-loss,loss,impact:clamp(.12-verticalSpeed*.019,.17,.32),recovery:clamp(.16+hard*.008+Math.abs(slip)*.12+clamp((speed-18)/14,0,1)*.045,.16,.36)}
}
export function cameraCorridor(route,z,x,coast,grind,back,desired,speed=0){
 const rear=z-back,mid=route.center(rear)+(coast?route.fork(rear):0)
 const p=route.pavement(rear),width=coast?p.branch:p.main
 const edge=clamp((Math.abs(x)-2.05)/1.5,0,1)
 const inward=grind?Math.max(.55,edge):edge*.72
 const fast=clamp((speed-18)/14,0,1),margin=.65+.16*fast
 const lane=desired-mid
 const safe=clamp(lane*(1-inward*(.68+.11*fast)),-width+margin,width-margin)
 return {x:mid+safe,lane:safe,back,clearance:width-Math.abs(safe)}
}
const onRamp=(s,x)=>Math.abs(s.x-x)<1.65
function ramp(z,x,nearby){
 const s=nearby.find(s=>s.type==='spin'&&onRamp(s,x)&&z>=s.z-4&&z<s.z)
 return s?(z-s.z+4)*.18:0
}
const railNames={board:'板腹滑杆',fifty:'双桥滑杆',nose:'前桥滑杆'}
const free={shove:'水平转板',varial:'转板翻',double:'双重翻板',tre:'360 翻板',flip:'翻板',heel:'跟翻',grab:'抓板',spin:'转体 180°',slide:'横滑',jump:'豚跳'}
// Shared canonical obstacle volumes: generation, swept collision, AI and meshes.
export const obstacleForms=Object.freeze({
 hurdle:{kind:'jump',name:'跨越矮栏',h:.46,depth:.20},
 pipe:{kind:'jump',name:'跃过管线',h:.48,depth:.25},
 crate:{kind:'jump',name:'跃过货箱',h:.53,depth:.28},
 curb:{kind:'jump',name:'跨越路台',h:.38,depth:.29},
 canopy:{kind:'duck',name:'低姿穿过雨棚',bottom:1.14,h:1.49,depth:.21},
 gantry:{kind:'duck',name:'下蹲穿越门架',bottom:1.12,h:1.43,depth:.22},
 sign:{kind:'duck',name:'避开悬挂牌',bottom:1.13,h:1.51,depth:.18},
 lift:{kind:'duck',name:'下蹲穿越升降梁',bottom:1.26,h:1.56,depth:.22,lift:.10,postTop:1.72},
 trolley:{kind:'side',name:'避让巡检车',h:1.12,depth:.52,w:1.12,motion:.68},
 container:{kind:'side',name:'避让横移货箱',h:1.48,depth:.72,w:1.32,motion:.64},
 shuttle:{kind:'side',name:'避让穿行车辆',h:1.62,depth:.76,w:1.36,motion:.59,variant:'van'},
 tram:{kind:'side',name:'避让横穿电车',h:1.83,depth:.82,w:1.62,motion:.48,variant:'tram'}
})
export function obstacleParts(o){
 const x=o.x,w=o.w,top=o.postTop??o.h
 if(o.kind==='duck')return [{x,w,h:o.h,bottom:o.bottom},{x:x-w,w:.085,h:top,bottom:0},{x:x+w,w:.085,h:top,bottom:0}]
 return [{x,w,h:o.h,bottom:0}]
}
export function obstacleOverlap(o,x,y,height,r=.32){
 return obstacleParts(o).some(b=>Math.abs(x-b.x)<b.w+r&&y<b.h+.025&&y+height>b.bottom-.025)
}
export function obstacleHeight(duck){return 1.78-.79*clamp(duck,0,1)}
export function obstacleState(o,time){
 const x=o.kind==='side'?o.baseX+(o.motion??.65)*Math.sin(time*(o.variant==='tram'?1.05:1.75)+o.phase):o.baseX
 const dy=o.lift?o.lift*Math.sin(time*1.6+o.phase):0
 return {x,bottom:o.baseBottom==null?o.bottom:o.baseBottom+dy,h:o.baseH==null?o.h:o.baseH+dy}
}
// Each generated matrix preserves a continuous outer bypass.
export function validateObstacleMatrix(route,items){
 if(!items.length)return true
 for(let i=0;i<items.length;i++){
  const o=items[i],surface=route.pavement(o.z)
  if(surface.joined||Math.abs(route.curvature(o.z))>.045)return false
  if(o.kind==='jump'&&(o.h>.55||o.depth>.3))return false
  if(o.kind==='duck'&&(o.bottom-(o.lift||0)<1.10||o.bottom+(o.lift||0)>=1.5))return false
  if(i&&o.z-items[i-1].z<28+o.depth+items[i-1].depth)return false
 }
 return [-3.65,3.65].some(x=>items.every(o=>{
  const probe={...o,x:o.baseX,w:o.w+(o.kind==='side'?(o.motion??.65):0)}
  return Math.abs(x)+.42<route.pavement(o.z).main&&!obstacleOverlap(probe,x,0,1.78,.42)
 }))
}
// Standard retains the verified v8.3 handling. Difficulty only changes the
// escape challenge, never steering sensitivity, board physics, or snap controls.
export const difficultyProfiles=Object.freeze({
 relaxed:Object.freeze({name:'休闲',speed:11,cap:21,pursuer:13.5,warning:5,maxObstacles:2,spacing:46,offset:22,description:'稀疏障碍 · 轻松追逐',rules:'常规路段最多2个障碍，连续设施间隔至少46米，普通巡航上限76 km/h。第一次失误后5秒内再次失误才被抓。'}),
 standard:Object.freeze({name:'进阶',speed:13.5,cap:24,pursuer:16.05,warning:8,maxObstacles:3,spacing:30,offset:22,description:'均衡节奏 · 原版手感',rules:'常规路段最多3个障碍，连续设施间隔至少30米，普通巡航上限86 km/h。第一次失误后8秒内再次失误才被抓。'}),
 extreme:Object.freeze({name:'极限',speed:16,cap:27,pursuer:19,warning:12,maxObstacles:4,spacing:30,offset:16,description:'高速连障 · 紧张追逐',rules:'常规路段最多4个障碍，普通巡航上限97 km/h，追兵更快。第一次失误后12秒内再次失误才被抓。'})
})
export function normalizeDifficulty(id){return Object.hasOwn(difficultyProfiles,id)?id:'standard'}
export function makeObstacles(route,block,difficulty='standard'){
 const id=normalizeDifficulty(difficulty),profile=difficultyProfiles[id]
 const base=block*160,seed=mixSeed(route.seed,block+318)
 const shape=(kind,z,i,sign)=>({id:block*4+i,kind,z,baseX:kind==='side'?sign*1.65:0,x:kind==='side'?sign*1.65:0,w:kind==='side'?1.08:kind==='duck'?2.44:2.16,h:kind==='side'?1.12:kind==='duck'?1.42:.45,bottom:kind==='duck'?1.12:0,depth:kind==='side'?.65:.18,phase:(seed%31)*.21,hit:false,resolved:false,near:false})
 if(block===0)return [shape('jump',33,0,1),shape('duck',54,1,1),shape('side',75,2,1)]
 // Relaxed runs have regular breathing sections; keep the fixed marine
 // sequences and opening tutorial intact for every difficulty.
 if(expansionAt(base+80)?.id==='construction'){
  const entries=id==='relaxed'?[[54,'crate'],[106,'gantry']]:id==='extreme'?[[54,'crate'],[86,'gantry'],[118,'trolley']]:[[54,'crate'],[86,'gantry']]
  const items=entries.map(([offset,form],i)=>({...shape(obstacleForms[form].kind,base+offset,i,1),...obstacleForms[form],form,matrix:block,order:i+1,matrixSize:entries.length,event:'work',zoneId:'construction'}))
  if(validateObstacleMatrix(route,items))return items
 }
 if(id==='relaxed'&&block%3===2)return []
 const orders=[['jump','duck','side'],['duck','jump','duck'],['side','jump','duck'],['jump','jump','duck'],['duck','side','jump'],['side','duck','side']]
 const forms={jump:['hurdle','pipe','crate','curb'],duck:['canopy','gantry','sign','lift'],side:['trolley','container','shuttle','tram']}
 const order=orders[seed%orders.length],out=[],sign=seed&8?1:-1
 const sections=[block*2-1,block*2,block*2+1,block*2+2].filter(n=>n>=0).map(n=>route.section(n))
 const features=sections.flatMap(s=>s.spots),parked=sections.flatMap(s=>s.cars)
 for(let z=base+profile.offset+seed%7;z<base+144&&out.length<profile.maxObstacles;z+=4){
  if(out.length&&z-out.at(-1).z<profile.spacing||features.some(s=>z>s.z-8&&z<s.z+(s.len||0)+(s.type==='wall'?21:9))||parked.some(c=>Math.abs(c.z-z)<8))continue
  if([-2,0,2].some(d=>Math.abs(route.curvature(z+d))>.045||route.pavement(z+d).joined))continue
  const i=out.length,kind=order[i%order.length],choices=forms[kind],form=choices[mixSeed(seed,i+23)%choices.length]
  const o={...shape(kind,z,i,sign),...obstacleForms[form],form,matrix:block,order:i+1,event:'work'}
  if(o.lift){o.baseBottom=o.bottom;o.baseH=o.h}
  if(!validateObstacleMatrix(route,[...out,o]))continue
  out.push(o)
 }
 return out.map(o=>({...o,matrixSize:out.length}))
}
// A crisis uses an existing validated obstacle matrix, never stacks extra geometry.
export function crisisPlan(route,block,difficulty='standard',gates=makeObstacles(route,block,difficulty)){
 if(block<2||gates.length<2||gates.some(o=>o.coast)||!validateObstacleMatrix(route,gates))return null
 const id=normalizeDifficulty(difficulty),seed=mixSeed(route.seed,block+8713)
 if(block===0||seed%({relaxed:5,standard:3,extreme:2}[id])!==0)return null
 const region=expansionAt(gates[0].z,false)?.id
 const kind=lanternBlock(gates[0].z)?'parade':region==='construction'?'work':region==='mountain'?'ridge':gates.some(o=>o.variant)?'crossing':block>=16&&seed%4===0?'festival':block>=16&&seed%4===1?'detour':'street'
 const spec={parade:['灯会临时分流','wind'],work:['施工应急通道','guard'],ridge:['山道急转避险','wind'],crossing:['穿行车辆警报','cooldown'],street:['街区突发封路','prism'],festival:['商街节庆疏导','score'],detour:['临时道路绕行','magnet']}[kind]
 const first=gates[0].z,last=gates.at(-1).z
 return {id:block,kind,name:spec[0],reward:spec[1],first,last,count:gates.length,duration:Math.ceil((last-first+52)/difficultyProfiles[id].speed)+({relaxed:6,standard:4,extreme:2}[id])}
}
// Pickup stations are generated independently of frame rate. Visuals and the swept
// collection test use this same route-local centre, height and radius.
export const pickupSpecs=Object.freeze({
 energy:{name:'海晶能量',color:0x51f5d6,duration:0,desc:'+24 能量'},
 cooldown:{name:'时砂',color:0xffbc65,duration:0,desc:'冷却 -4 秒'},
 magnet:{name:'潮汐磁力',color:0xe39aff,duration:7,desc:'扩大普通拾取范围'},
 wind:{name:'风驰',color:0x7ec9ff,duration:5,desc:'渐进加速'},
 score:{name:'金色节拍',color:0xffe078,duration:8,desc:'成功特技分 ×2'},
 prism:{name:'高空琉璃',color:0xff83ae,duration:0,desc:'+40 能量 / +700 分'},
 spring:{name:'跃障辅助',color:0x8df6a4,duration:14,desc:'自动上跳一次'},
 duck:{name:'低姿辅助',color:0xffbb73,duration:14,desc:'自动下蹲一次'},
 guard:{name:'缓冲芯片',color:0x93baff,duration:14,desc:'抵消一次路障擦碰'}
})
const pickupKinds=['energy','cooldown','magnet','wind','score','spring','duck','guard']
export function makePickups(route,block,difficulty='standard'){
 const base=160*block,seed=mixSeed(route.seed,block+817),out=[]
 const make=(kind,z,x,y=.92,coast=false,risk=false)=>({id:block*12+out.length,kind,z,x,y,coast,risk,collected:false})
 const clear=(z,x,coast=false)=>{
  const s=route.pavement(z),u=z%period
  if(coast){
   if(s.gap<10||s.joined||u>=517&&u<630||u>=665&&u<800||u>=840&&u<1280)return false
   if(Math.abs(x)>s.branch-.8||route.roof(z,x)>.03||route.park(z,x)>.12||route.port(z,x))return false
   if(route.street(z).some(r=>z>=r.z-4&&z<=r.z+r.len+4&&Math.abs(route.railX(r,z)-x)<1.35))return false
  }else{
   if(Math.abs(x)>3.25||s.joined&&x>1.4)return false
   const n=Math.floor(z/blockSize)
   if([n-1,n,n+1].flatMap(k=>route.section(Math.max(0,k)).cars).some(c=>Math.abs(c.z-z)<6&&Math.abs(c.x-x)<1.65))return false
   if([n-1,n,n+1].flatMap(k=>route.section(Math.max(0,k)).spots).some(r=>r.len&&z>r.z-5&&z<r.z+r.len+5&&Math.abs(r.x-x)<1.3))return false
   if(makeObstacles(route,block,difficulty).some(o=>Math.abs(o.z-z)<4.5))return false
  }
  return true
 }
 if(block===0){
  out.push(make('energy',17,0))
  out.push(make('prism',39,0,2.22,false,true))
  out.push(make('magnet',65,-2.65))
  out.push(make('cooldown',109,-1.15))
  out.push(make('wind',127,.45))
  out.push(make('score',147,2.35))
  return out
 }
 // Ordinary items alternate between road lines; the optional high route is
 // on the outside of a bend or a separated, unobstructed side street.
 for(let i=0;i<4;i++){
  const h=mixSeed(seed,i+37),kind=pickupKinds[(block+i+(h%3))%pickupKinds.length]
  const start=base+14+i*32+(h>>>12)%7
  for(let dz=0;dz<=12;dz+=3){
   const z=start+dz
   if(z>=base+150||out.some(p=>Math.abs(p.z-z)<10))continue
   const x=[0,-1.15,1.15,-2.45,2.45][h%5]
   if(clear(z,x)){out.push(make(kind,z,x));break}
   if(clear(z,0)){out.push(make(kind,z,0));break}
  }
 }
 const sign=seed&16?-1:1
 for(let dz=0;dz<90;dz+=4){
  const z=base+30+dz
  if(out.some(p=>Math.abs(p.z-z)<9))continue
  const branch=clear(z,-2.2,true)
  const x=branch?-2.2:sign*2.8
  if(clear(z,x,branch)){
   out.push(make('prism',z,x,2.25,branch,true))
   for(let gap=22;gap<=30;gap+=4){
    const next=z+gap
    if(next>=base+150||!clear(next,x,branch)||out.some(p=>Math.abs(p.z-next)<9))continue
    out.push(make('prism',next,x,2.25,branch,true));break
   }
   break
  }
 }
 return out.sort((a,b)=>a.z-b.z)
}
// Ground strips share a route station and footprint with the visual mesh.
export function makeBoostPads(route,block,difficulty='standard'){
 const start=block*160,h=mixSeed(route.seed,block+7123),out=[]
 const obstacles=[block-1,block,block+1].filter(b=>b>=0).flatMap(b=>makeObstacles(route,b,difficulty))
 const features=[block*2-1,block*2,block*2+1,block*2+2].filter(n=>n>=0).flatMap(n=>{const s=route.section(n);return [...s.spots,...s.cars.map(c=>({...c,parked:true}))]})
 const clear=(z,x,len)=>{
  if(obstacles.some(o=>o.z>=z-7&&o.z<=z+len+17))return false
  if(features.some(s=>Math.abs(s.x-x)<(s.parked?2.35:2.05)&&z<s.z+(s.len||0)+5&&z+len>s.z-5))return false
  if(out.some(p=>Math.abs(p.z-z)<18))return false
  for(let d=0;d<=len;d+=1){
   const s=route.pavement(z+d)
   if(Math.abs(route.curvature(z+d))>.034||s.joined&&x>1.1)return false
  }
  return true
 }
 const add=(z,x)=>{const len=5.6;if(clear(z,x,len)){out.push({id:block*4+out.length,z,x,len,w:1.07,used:false});return true}return false}
 const targets=block===0?[85,116,138]:[start+10+h%10,start+60+(h>>>5)%12,start+108+(h>>>10)%12]
 for(const target of targets){
  for(let shift=0;shift<=15;shift+=3){
   const z=target+shift;if(z+6>start+153)break
   const x=block===0?(target===85?-1.15:target===116?-1:2.35):[0,-.65,.65][(h+out.length)%3]
   if(add(z,x)||add(z,0)||add(z,-.65))break
  }
 }
 return out.sort((a,b)=>a.z-b.z)
}
// Fixed marine action sequences repeat with the route, independently of the main road.
export function marineCourse(block){
 const base=block*160,lap=Math.floor(base/1280)*1280,u=base%1280
 const o=(kind,z,i)=>({id:1000000000+block*8+i,kind,z:lap+z,coast:true,x:0,baseX:0,w:1.15,h:kind==='duck'?1.42:.45,bottom:kind==='duck'?1.12:0,depth:.18,phase:0,hit:false,resolved:false,near:false})
 const p=(kind,z,i,x=0)=>({id:1000000000+block*8+i,kind,z:lap+z,x,y:.92,coast:true,risk:false,collected:false})
 const b=(z,i,x=0)=>({id:1000000000+block*8+i,z:lap+z,x,len:5.6,w:1.07,coast:true,used:false})
 return u===800?{gates:[{...o('jump',886,0),x:7.2,baseX:7.2,w:.66,optional:true},{...o('jump',928,1),x:7.2,baseX:7.2,w:.66,optional:true}],items:[p('guard',942,0,-.5)],pads:[b(892,0,-.85),b(945,1,-.85)]}:u===960?{
 gates:[o('jump',974,0),o('duck',1004,1),o('jump',1046,2),o('duck',1106,3)],
 items:[p('spring',964,0),p('duck',989,1),p('energy',1028,2),p('spring',1037,3),p('duck',1094,4)],
 pads:[b(981,0,0),b(1014,1,0),b(1060,2,0),b(1080,3,0)]
 }:{gates:[],items:[],pads:[]}
}
// Optional specialist lanes; they never replace the forgiving central route.
export function extremeCourse(block){
 const u=block*160%1280,base=block*160-u,make=(z,i,kind,x,w,h,bottom=0,motion=0)=>({id:2000000000+block*16+i,z:base+z,x,baseX:x,w,h,bottom,kind,coast:true,optional:true,event:u===800?'station':'pressure',floor:true,depth:kind==='side'?.42:.18,phase:(block%7)*.64,motion,hit:false,resolved:false,near:false})
 if(u===800)return [make(909,0,'side',7.15,.50,1.05,0,.36)]
 if(u!==960)return []
 return [make(989,0,'jump',-3.55,.83,.46),make(1010,1,'duck',-3.55,.86,1.42,1.12),make(1032,2,'jump',-3.55,.83,.46)].map((o,i)=>({...o,extreme:i,zone:block}))
  .concat(make(1074,3,'side',-3.55,.55,1.05,0,.36))
  .concat(expansionAt(base+1068,true)?.id==='maintenance'?[{...make(1068,4,'duck',1.25,.62,1.56,1.26),...obstacleForms.lift,form:'lift',baseBottom:1.26,baseH:1.56,zoneId:'maintenance'}]:[])
}
export const challengeSpecs=Object.freeze({
 boost:{name:'疾驰接力',goal:2,duration:10,reward:450},
 dodge:{name:'极限闪避',goal:2,duration:12,reward:500},
 chase:{name:'拉开追兵',goal:1,duration:9,reward:400},
 stunt:{name:'高速特技连段',goal:3,duration:16,reward:850}
})
export const skillSpecs=Object.freeze({dash:Object.freeze({cost:50,duration:4,cooldown:12}),shield:Object.freeze({cost:40,duration:5,cooldown:10})})
export class Ride{
 constructor(seed=(Math.random()*4294967296)>>>0,mode='free',difficulty='standard',departure=null){
  this.difficulty=mode==='escape'?normalizeDifficulty(difficulty):'standard';this.difficultyProfile=difficultyProfiles[this.difficulty]
  this.departure=departure
  this.route=departure?makeTourRoute(seed):makeRoute(seed)
  this.metroBoostLap=-1;this.metroBoostUsed=new Set();this.metroContacts=0;this.metroContactTime=0;this.lastPortAward=-1;this.loop=this.carJump=this.portName=this.departed=this.onCarriage=null
  this.charge=0;this.pump=0;this.pumpWork=0;this.compression=0;this.pumpLock=0;this.landingLoss=0;this.recovery=0;this.recoveryDuration=0;this.expressAt=null;this.arrival=null;this.snapAssist='standard';this.fromRail=null;this.fromWall=false;this.practiceNoCapture=false;this.crossWall=0;this.pivotTime=0;this.roof=0;this.distance=0;this.coast=false;this.manualLine=false;this.chain=0;this.pending=[];this.mult=1;this.lastMove="";this.skid=0;this.side=1;this.driftSide=1;this.lastSlide=-10
  this.noseBalance=false;this.wallKick=0;this.balanceTime=0;this.stroke=0;this.strokes=0;this.impulse=0;this.manual=0;this.lean=0;this.brake=0;this.kick=0;this.scrape=0;this.pop=0;this.turn=0
  this.spots=spots.slice()
  this.cars=cars.slice()
  this.traffic=[]
  this.nextVehicle=0
  this.spawnAt=38
  this.nextBlock=8
  Object.assign(this,{keys:new Set,z:0,x:0,v:0,vx:0,y:0,vy:0,time:0,started:false,paused:false,
   bank:0,combo:0,count:0,hit:0,falls:0,idx:0,lift:0,protected:0,msg:'',ttl:0,flash:0,
   action:null,air:false,grind:null,slide:0,land:0,bestChain:0})
  this.mode=mode
  this.skill={energy:0,active:null,left:0,cooldown:{dash:0,shield:0},dodgeChain:0,chainTime:0,earned:0,uses:{dash:0,shield:0},blocks:0,last:Object.create(null),fx:0,fxType:null}
  this.boostPads=[];this.boostBlock=0;this.roadBoost={left:0,hits:0,chain:0,chainTime:0,fx:0};this.challenge=null;this.challengeBlock=-1;this.challengeWins=0;this.challengeResult=null;this.rushTricks=0;this.rushLast=-100;
  this.pickups=[];this.pickupBlock=0;this.items={count:0,byKind:Object.create(null),buff:{magnet:0,wind:0,score:0},fx:0,last:null,riskChain:0,riskTime:0,riskBlock:-1,riskBonus:0};
  this.crises=[];this.crisis=null;this.crisisResult=null;this.crisisWins=0;this.obstacles=[];this.obstacleBlock=0;this.duck=0;this.avoided=0;this.obstacleHits=0;this.matrixChain={id:-1,count:0,best:0};this.matrixFx=0;this.comboFX=0;this.comboTier=0;this.fxChain=0;this.comboWindow=0;this.regionId=null;this.regionFx=0;this.extreme={zone:-1,chain:0,wins:0,last:0}
  this.line={count:0,best:0,tier:0,left:0,last:null,pulse:0};this.journeyTricks=0
  if(departure){
   const region=tourRegions.find(a=>a.id===departure)
   if(!region)throw new RangeError('Unknown tour start '+departure)
   this.distance=this.z=region.start
   this.manualLine=true
   this.spots=[];this.cars=[];this.nextBlock=Math.floor(this.z/blockSize)
   this.stream()
  }
  if(mode==='escape')this.obstacleStream()
  this.pursuit=mode==='escape'?{time:0,strikes:0,warning:0,hitGuard:0,z:-3.4,x:-1.25,v:10,coast:false,gap:3.4,nearest:3.4,wings:[],maxTeam:1,deployments:0,grace:4,evade:0,respite:0,lead:0,escapes:0,caught:false,pending:0}:null
  if(this.pursuit){this.pursuit.z=this.z-3.4;this.started=true;this.v=this.difficultyProfile.speed;this.pickupStream();this.boostStream()}
  this.tour=departure?new TourSession(this):null
 }
 gainSkill(name,n,grade,big=false,source='trick'){
  const s=this.skill
  if(grade==='Sketchy'||!this.started||this.pursuit?.caught)return
  let gain
  if(source==='dodge'){
   s.dodgeChain=s.chainTime>0?s.dodgeChain+1:1;s.chainTime=5
   gain=16+4*Math.min(3,s.dodgeChain-1)
  }else if(source==='bypass'){
   gain=5
  }else{
   if(this.time-(s.last[name]??-100)<1.5)return
   s.last[name]=this.time
   gain=big?16:n>=340?12:n>=160?8:4
   if(grade==='Perfect')gain+=4
  }
  s.earned+=gain;s.energy=Math.min(100,s.energy+gain)
 }
 useSkill(kind){
  const s=this.skill,spec=skillSpecs[kind]
  if(!spec||!this.started||this.paused||this.pursuit?.caught||s.active||s.cooldown[kind]>1e-6||s.energy<spec.cost)return false
  if(kind==='dash'&&(this.grind||this.loop!=null))return false
  s.energy-=spec.cost;s.active=kind;s.left=spec.duration;s.cooldown[kind]=spec.duration+spec.cooldown;s.uses[kind]++;s.fx=.32;s.fxType=kind
  if(kind==='dash'){this.say('琉光冲刺','BOOST',.85)}else{this.say('潮晶护盾','GUARD',.85)}
  return true
 }
 endSkill(){
  const s=this.skill
  if(s.active)s.cooldown[s.active]=skillSpecs[s.active].cooldown
  s.active=null;s.left=0
 }
 skillStep(dt){
  const s=this.skill
  for(const k of Object.keys(s.cooldown))s.cooldown[k]=Math.max(0,s.cooldown[k]-dt)
  s.chainTime=Math.max(0,s.chainTime-dt);if(!s.chainTime)s.dodgeChain=0
  s.fx=Math.max(0,s.fx-dt)
  if(s.active){s.left=Math.max(0,s.left-dt);if(s.left<1e-6)this.endSkill()}
 }
 absorbShield(reason){
  const s=this.skill
  s.dodgeChain=0;s.chainTime=0
  if(s.active!=='shield')return false
  this.endSkill();s.blocks++;s.fx=.62;s.fxType='block'
  this.say('护盾吸收 · '+reason,'GUARD',.95)
  if(this.pursuit){this.pursuit.pending=0;this.pursuit.evade=Math.max(this.pursuit.evade,.45)}
  return true
 }
 pickupStream(){
  if(this.departure)return
  if(this.mode!=='escape')return
  this.pickupBlock=Math.max(this.pickupBlock,Math.max(0,Math.floor((this.z-35)/160)))
  while(this.pickupBlock*160<=this.z+165){const block=this.pickupBlock++;this.pickups.push(...makePickups(this.route,block,this.difficulty),...marineCourse(block).items)}
  this.pickups=this.pickups.filter(p=>p.z>=this.z-35)
 }
 pickupOccluded(p){
  if(p.coast)return false
  return this.traffic.some(c=>Math.abs(p.z-c.z)<c.len+.42&&Math.abs(p.x-c.x)<c.width+.42&&p.y-.34<(({bus:2.89,van:2.18,bike:1.94})[c.kind]||1.61))
 }
 itemStep(dt,before){
  const items=this.items
  for(const k of Object.keys(items.buff))items.buff[k]=Math.max(0,items.buff[k]-dt)
  items.fx=Math.max(0,items.fx-dt);items.riskTime=Math.max(0,items.riskTime-dt);if(!items.riskTime)items.riskChain=0
  if(this.mode!=='escape')return
  this.pickupStream()
  if(this.loop!=null||before.loop!=null||this.coast!==before.coast)return
  for(const p of this.pickups){
   if(p.collected||p.coast!==this.coast||this.pickupOccluded(p))continue
   const magnet=items.buff.magnet>0&&!p.risk,half=magnet?1.1:.72,radius=magnet?1.65:.7
   if(this.z<p.z-half||before.z>p.z+half)continue
   const span=this.z-before.z
   const a=span>1e-8?clamp((p.z-half-before.z)/span,0,1):0,b=span>1e-8?clamp((p.z+half-before.z)/span,0,1):1
   for(let i=0;i<=4;i++){
    const t=a+(b-a)*i/4,x=before.x+(this.x-before.x)*t,y=before.y+(this.y-before.y)*t,duck=before.duck+(this.duck-before.duck)*t
    if(Math.abs(p.x-x)>radius||p.y-.32>y+obstacleHeight(duck)||p.y+.32<y||(p.risk&&y<.65))continue
    this.collectPickup(p);break
   }
  }
 }
 collectPickup(p){
  if(p.collected||!pickupSpecs[p.kind])return false
  p.collected=true
  const s=this.skill,it=this.items,k=p.kind,spec=pickupSpecs[k]
  it.count++;it.byKind[k]=(it.byKind[k]||0)+1;it.last=k;it.fx=.8
  const energy=n=>{s.earned+=n;s.energy=Math.min(100,s.energy+n)}
  if(k==='energy')energy(24)
  if(k==='prism'){
   energy(40);this.bank+=700
   const block=Math.floor(p.z/160)
   if(it.riskTime>0&&it.riskBlock===block&&it.riskChain===1){it.riskChain=2;this.bank+=350;it.riskBonus++}
   else it.riskChain=1
   it.riskBlock=block;it.riskTime=4
  }
  if(k==='cooldown'){
   let changed=false
   for(const key of Object.keys(s.cooldown))if(s.active!==key&&s.cooldown[key]>0){s.cooldown[key]=Math.max(0,s.cooldown[key]-4);changed=true}
   if(!changed)energy(12)
  }
  if(spec.duration)it.buff[k]=Math.max(it.buff[k]||0,spec.duration)
  this.say(k==='prism'&&it.riskChain===2?'琉璃双连 · +350':spec.name,'PICKUP',.8);return true
 }
 boostStream(){
  if(this.departure)return
  if(this.mode!=='escape')return
  this.boostBlock=Math.max(this.boostBlock,Math.max(0,Math.floor((this.z-35)/160)))
  while(this.boostBlock*160<=this.z+140){const block=this.boostBlock++;this.boostPads.push(...makeBoostPads(this.route,block,this.difficulty),...marineCourse(block).pads)}
  this.boostPads=this.boostPads.filter(p=>p.z+p.len>=this.z-35)
 }
 activateBoost(p){
  if(p.used)return false
  p.used=true;const b=this.roadBoost
  b.hits++;b.chain=b.chainTime>0?Math.min(3,b.chain+1):1;b.chainTime=5.5;b.left=Math.max(b.left,2.8);b.fx=.85
  if(b.chain>1)this.bank+=150*(b.chain-1)
  this.say(b.chain>1?'疾驰接力 ×'+b.chain:'踏入疾驰带','BOOST',.8)
  return true
 }
 boostStep(dt,before){
  const b=this.roadBoost
  b.left=Math.max(0,b.left-dt);b.fx=Math.max(0,b.fx-dt);b.chainTime=Math.max(0,b.chainTime-dt);if(!b.chainTime)b.chain=0
  if(this.mode!=='escape')return
  this.boostStream()
  if(this.keys.has('s')||this.coast!==before.coast||this.air||before.air||this.grind||before.grind||this.loop!=null||before.loop!=null)return
  const lap=Math.floor(this.z/period)
  if(this.metroBoostLap!==lap){this.metroBoostLap=lap;this.metroBoostUsed.clear()}
  if(this.coast&&this.onCarriage!=null&&before.carriage!=null){
   const c=this.trainConsists().find(t=>this.onCarriage>=t.offset&&this.onCarriage<t.offset+t.cars),prior=before.trains?.find(t=>t.id===c?.id)
   if(c&&prior){const i=this.onCarriage-c.offset,relative=this.z-c.tail-c.first-i*c.spacing,prev=before.z-prior.tail-c.first-i*c.spacing
    if(!this.metroBoostUsed.has(this.onCarriage)&&Math.min(prev,relative)<=1.7&&Math.max(prev,relative)>=-1.7&&Math.abs(this.x-c.x)<.82){
     this.metroBoostUsed.add(this.onCarriage);this.activateBoost({used:false});this.say('车顶加速 · 疾驰','BOOST',.8)
    }
   }
  }
  if(this.y>.22||before.y>.22)return
  for(const p of this.boostPads){
   if(p.used||!!p.coast!==this.coast||this.z<p.z||before.z>p.z+p.len)continue
   const span=this.z-before.z,a=span>1e-8?clamp((p.z-before.z)/span,0,1):0,c=span>1e-8?clamp((p.z+p.len-before.z)/span,0,1):1
   const from=before.x+(this.x-before.x)*a,to=before.x+(this.x-before.x)*c
   if(Math.min(from,to)<=p.x+p.w&&Math.max(from,to)>=p.x-p.w)this.activateBoost(p)
  }
 }
 challengeStep(dt){
  if(this.mode!=='escape')return
  if(this.challengeResult){this.challengeResult.left-=dt;if(this.challengeResult.left<=0)this.challengeResult=null}
  if(this.crisis||this.tour?.stage.active)return
  const block=Math.floor(this.z/160),u=this.z%160
  if(!this.challenge&&block!==this.challengeBlock&&u>=9&&u<=35){
   this.challengeBlock=block
   const seed=mixSeed(this.route.seed,block+951),pads=this.boostPads.filter(p=>p.z>this.z&&p.z<this.z+130&&!p.used),gates=this.obstacles.filter(o=>o.z>this.z+5&&o.z<this.z+150&&!o.resolved)
   if(block===0||seed%3!==0){
    const kind=pads.length&&seed%4===1?'stunt':block===0&&pads.length>=2?'boost':seed%3===1&&pads.length>=2?'boost':gates.length>=2?'dodge':'chase',s=challengeSpecs[kind]
    this.challenge={kind,left:s.duration,goal:s.goal,startBoost:this.roadBoost.hits,startDodge:this.avoided,startRush:this.rushTricks,lead:0}
   }
  }
  const c=this.challenge;if(!c)return
  const s=challengeSpecs[c.kind];c.left-=dt
  if(c.kind==='chase')c.lead=this.pursuit.nearest>18||this.pursuit.respite>0?c.lead+dt:0
  c.progress=c.kind==='boost'?this.roadBoost.hits-c.startBoost:c.kind==='dodge'?this.avoided-c.startDodge:c.kind==='stunt'?Math.min(1,this.roadBoost.hits-c.startBoost)+Math.min(2,this.rushTricks-c.startRush):Math.min(1,c.lead/1.2)
  if(c.progress>=c.goal){
   this.bank+=s.reward;this.skill.energy=Math.min(100,this.skill.energy+16);this.challengeWins++
   this.challengeResult={name:s.name,won:true,left:2.4};this.challenge=null
  }else if(c.left<=0){this.challengeResult={name:s.name,won:false,left:1.8};this.challenge=null}
 }
 crisisStep(dt){
  if(this.mode!=='escape')return
  if(this.crisisResult){this.crisisResult.left-=dt;if(this.crisisResult.left<=0)this.crisisResult=null}
  if(!this.crisis&&!this.coast){
   const p=this.crises.find(e=>!e.done&&e.first>=this.z&&e.first-this.z<=50)
   if(p){p.done=true;this.crisis={...p,left:p.duration,progress:0};this.challenge=null;this.challengeBlock=p.id}
  }
  const c=this.crisis;if(!c)return
  c.left-=dt
  const gates=this.obstacles.filter(o=>o.crisis===c.id)
  c.progress=gates.filter(o=>o.crisisClean&&!o.hit).length
  const failed=this.coast||gates.some(o=>o.hit||o.resolved&&!o.crisisClean)||c.left<=0
  if(failed||c.progress===c.count){
   this.crisisResult={name:c.name,won:!failed,left:2.8,reward:c.reward};this.crisis=null
   if(!failed){this.crisisWins++;this.bank+=500;this.collectPickup({kind:c.reward,z:this.z,collected:false});this.say(c.name+' · +500 / '+pickupSpecs[c.reward].name,'Perfect',1.6)}
  }
 }
 speedCeiling(){return this.skill.active==='dash'?32:Math.max(this.roadBoost.left>0?30:this.items.buff.wind>0?27:this.difficultyProfile.cap,this.v)}
 obstacleStream(){
  if(this.departure)return
  if(!this.pursuit&&this.mode!=='escape')return
  while(this.obstacleBlock*160<=this.z+195){
   const block=this.obstacleBlock++,gates=makeObstacles(this.route,block,this.difficulty),plan=crisisPlan(this.route,block,this.difficulty,gates);if(plan){this.crises.push(plan);for(const o of gates)o.crisis=plan.id}this.obstacles.push(...gates,...marineCourse(block).gates,...extremeCourse(block));this.obstacles.sort((a,b)=>a.z-b.z)
  }
  this.obstacles=this.obstacles.filter(o=>o.z>=this.z-35||this.crisis?.id===o.crisis&&o.crisis!=null);this.crises=this.crises.filter(c=>c.last>=this.z-45||this.crisis?.id===c.id)
 }
 nextObstacle(range=41){
  if(this.tour)return this.tour.nextObstacle(this,range)
  return this.mode==='escape'?this.obstacles.find(o=>!!o.coast===this.coast&&(!o.optional||Math.abs(this.x-o.x)<o.w+.65)&&!(this.coast&&this.z%1280>=979&&this.z%1280<1085&&this.x<-2.55&&!o.optional)&&!o.hit&&!o.resolved&&o.z+o.depth+.38>=this.z&&o.z-this.z<range):null
 }
 obstacleStep(dt,before){
  if(this.mode!=='escape')return
  this.obstacleStream()
  for(const o of this.obstacles){
   const oldX=o.x,oldBottom=o.bottom,oldH=o.h
   if(o.kind==='side'||o.lift)Object.assign(o,obstacleState(o,this.time))
   if(o.hit||o.resolved)continue
   if(this.loop!=null){if(this.z>o.z+o.depth+.38)o.resolved=true;continue}
   if(o.coast&&(!before.coast||!this.coast)){if(this.z>o.z+o.depth+.39)o.resolved=true;continue}
   const oldSide=before.x+(!o.coast&&before.coast?this.route.fork(before.z):0),side=this.x+(!o.coast&&this.coast?this.route.fork(this.z):0)
   const baseY=o.floor?this.route.park(o.z,o.x):0
   const oldY=before.y-baseY+this.route.height(before.z,before.coast)-this.route.height(before.z,!!o.coast),newY=this.y-baseY+this.route.height(this.z,this.coast)-this.route.height(this.z,!!o.coast)
   const near=o.z-o.depth-.39,far=o.z+o.depth+.39
   if(this.z>=near&&before.z<=far){
    const span=this.z-before.z
    const begin=span>1e-8?clamp((near-before.z)/span,0,1):0
    const end=span>1e-8?clamp((far-before.z)/span,0,1):1
    for(let i=0;i<=4;i++){
     const t=begin+(end-begin)*i/4,x=oldSide+(side-oldSide)*t,y=oldY+(newY-oldY)*t
     const duck=before.duck+(this.duck-before.duck)*t
     const probe={...o,x:oldX+(o.x-oldX)*t,bottom:(oldBottom??0)+((o.bottom??0)-(oldBottom??0))*t,h:oldH+(o.h-oldH)*t}
     if(Math.abs(x-probe.x)<o.w+.5)o.near=true
     if(Math.abs(x-probe.x)<o.w-.12)o.preciseNear=true
     if(obstacleOverlap(probe,x,y,obstacleHeight(duck))){
      o.hit=o.resolved=true
      if(o.extreme!=null)this.extreme.chain=0
      if(o.matrix!=null)this.matrixChain={id:o.matrix,count:0,best:this.matrixChain.best}
      if(this.items.buff.guard>0){this.items.buff.guard=0;this.say('缓冲芯片 · 抵消碰撞','PICKUP',.8);this.protected=Math.max(this.protected,.45)}
      else if(this.absorbShield('路障')){this.scrape=.12;this.protected=Math.max(this.protected,.45)}
      else{
       this.obstacleHits++;this.v*=.62;this.scrape=.46;this.protected=Math.max(this.protected,.45)
       this.mistake('路障',true)
       if(this.pursuit?.caught)return
       this.say(o.variant?'封路擦碰 · 速度下降':'碰到软质路障 · 速度下降','BRAKE',.85)
      }
      break
     }
    }
   }
   if(!o.resolved&&this.z>far){
    o.resolved=true
    if(o.crisis!=null)o.crisisClean=!this.coast&&!before.coast&&(o.kind==='side'||!!o.preciseNear)
    if(o.extreme!=null){
     const e=this.extreme
     if(o.extreme===0){e.zone=o.zone;e.chain=o.preciseNear?1:0}
     else if(e.zone===o.zone&&e.chain===o.extreme&&o.preciseNear){
      e.chain++
      if(e.chain===3){e.wins++;e.last=this.time;this.bank+=1200;this.skill.energy=Math.min(100,this.skill.energy+30);this.activateBoost({used:false});this.say('极限捷径 · +1200','Perfect',1.5)}
     }else e.chain=0
    }
    if(o.optional&&!o.near||!o.coast&&before.coast&&this.coast&&!o.near||o.coast&&!o.optional&&!o.near&&this.x<-2.55&&this.z%1280>=979&&this.z%1280<1085)continue
    this.avoided++
    if(o.matrix!=null){
     const m=this.matrixChain
     if(m.id!==o.matrix){m.id=o.matrix;m.count=0}
     if(o.order===m.count+1&&(o.near||o.kind==='side')){m.count++;m.best=Math.max(m.best,m.count);this.matrixFx=.38}
     else m.count=0
    }
    this.award(o.kind==='jump'&&o.near?'跃过围挡':o.kind==='duck'&&o.near?'低姿穿越':o.variant==='tram'?'电车穿越':o.variant==='van'?'封路突破':'侧向闪避',o.variant?320:220,'Clean',false,o.near||o.kind==='side'?'dodge':'bypass')
    if(o.extreme===2&&this.extreme.chain===3)this.say('极限捷径 · +1200','Perfect',1.5)
    if(this.pursuit)this.pursuit.evade=Math.max(this.pursuit.evade,.32)
   }
  }
 }
 trafficStep(dt){
  if(this.departure)return
  while(this.spawnAt<this.z+175){
   const id=this.nextVehicle++,dir=id%2?-1:1
   const kind=['taxi','sedan','van','bus','bike','sedan'][id%6]
   const speed=kind==='bike'?5:kind==='bus'?9:dir===1?10:12
   if(this.spawnAt>this.z+8&&!this.obstacles.some(o=>!o.coast&&Math.abs(o.z-this.spawnAt)<8)&&!this.cars.some(c=>c.x*dir>0&&Math.abs(c.z-this.spawnAt)<9))this.traffic.push({id,dir,kind,z:this.spawnAt,x:dir*2.27,speed,v:speed,len:kind==='bus'?3.25:kind==='bike'?.88:1.91,width:kind==='bike'?.34:.88})
   this.spawnAt+=43+mixSeed(this.route.seed,id)%31
  }
  for(let i=this.traffic.length-1;i>=0;i--){
   const c=this.traffic[i],dist=c.z-this.z
   if(dist< -28||dist>230){this.traffic.splice(i,1);continue}
   c.v??=c.speed??0
   let limit=c.speed??c.v,lane=2.27
   for(const other of this.traffic){
    const ahead=(other.z-c.z)*c.dir
    if(other.dir===c.dir&&ahead>0)limit=Math.min(limit,Math.max(0,(ahead-c.len-other.len-3)*.66))
   }
   const onPass=c.z%period>=160&&c.z%period<640
   let room=3.3
   for(const parked of this.cars)if(parked.x*c.dir>0){
    const gap=Math.abs(parked.z-c.z)
    lane=Math.min(lane,1.13+clamp((gap-5)/13,0,1)*1.14)
    if(gap<10)room=Math.min(room,Math.abs(parked.x)-1.09-c.width)
   }
   for(const s of this.spots)if(s.len&&s.x*c.dir>0&&c.z>s.z-16&&c.z<s.z+s.len+16){
    lane=Math.min(lane,.96)
    if(c.z>s.z-6&&c.z<s.z+s.len+6)room=Math.min(room,Math.abs(s.x)-.75-c.width)
   }
   if(!this.coast&&dist>0&&dist<24&&this.x*c.dir>1.1){
    if(c.dir<0)limit=Math.min(limit,Math.max(0,dist-9))
    lane=this.x*c.dir>2.55?1.02:Math.min(lane+.86,3.35)
   }
   // Leave a continuous centre corridor between opposing lanes in the pass.
   lane=Math.min(room,onPass?Math.max(lane,2.28):lane)
   c.x+=(lane*c.dir-c.x)*(1-Math.exp(-4*dt))
   // Steering lag must not carry the mirrors through a rail or parked car.
   if(room>0&&c.x*c.dir>room)c.x=room*c.dir
   for(const o of this.obstacles){
    if(o.hit)continue
    const gap=(o.z-c.z)*c.dir-c.len-o.depth
    if(gap> -1&&gap<23&&obstacleOverlap(o.kind==='side'?{...o,x:o.baseX,w:o.w+(o.motion??.65)}:o,c.x,0,3,c.width+.12))limit=Math.min(limit,Math.max(0,(gap-1.1)*.65))
   }
   c.v+=clamp(limit-c.v,-10*dt,3*dt)
   const previousCarZ=c.z
   c.z+=c.dir*c.v*dt
   // Prevent a moving construction cart from crossing the vehicle volume.
   for(const o of this.obstacles){
    if(o.hit||!obstacleOverlap(o.kind==='side'?{...o,x:o.baseX,w:o.w+(o.motion??.65)}:o,c.x,0,3,c.width+.12))continue
    const stop=o.z-c.dir*(c.len+o.depth+.22)
    if((stop-previousCarZ)*c.dir>=0&&(c.z-stop)*c.dir>0){c.z=stop;c.v=0}
    else if(Math.abs(c.z-o.z)<c.len+o.depth&&obstacleOverlap(o,c.x,0,3,c.width)){
     c.z=o.z+((previousCarZ-o.z)*c.dir>0?c.dir:-c.dir)*(c.len+o.depth+.22);c.v=0
    }
   }
   const dx=Math.abs(c.x-this.x)
   const height=({bus:2.89,van:2.18,bike:1.94})[c.kind]||1.61
   if(this.coast||this.grind||this.y>=height)continue
   // Expand from the bumper over the last quarter second of approach.
   const gap=c.z-this.z-c.len-.38
   if(gap< -2*c.len-.76)continue
   const u=clamp(1-gap/Math.max(3,(this.v-c.dir*c.v)*.27),0,1)
   const radius=(c.width+(c.kind==='bike'?.38:.52))*u*u*(3-2*u)
   if(dx>=radius)continue
   let away=Math.sign(this.x-c.x)||-c.dir
   const full=c.width+.52
   if(Math.abs(c.x+away*full)>4.56||this.cars.some(p=>Math.abs(p.z-this.z)<4&&Math.abs(c.x+away*full-p.x)<1.4))away=-c.dir
   this.x=c.x+away*radius
   if(this.turn*away<0&&gap<=0){this.vx=0;this.turn=0}
   if(!this.air&&!this.protected&&gap<=0&&dx<c.width+.43){
    if(this.absorbShield('车辆')){this.scrape=.12;this.protected=.7}
    else{this.v=onPass?this.v*(.75+.15*clamp(dx/(c.width+.26),0,1)):Math.min(this.v*.78,Math.max(4,c.v))
     this.scrape=.32;this.protected=.7;if(dx<c.width+.18&&Math.abs(this.v-c.dir*c.v)>5)this.mistake('车辆');if(!this.pursuit?.caught)this.say('车辆擦碰','BRAKE',.6)}

   }
  }
 }
 stream(){
  while(this.nextBlock*blockSize<=this.z+160){
   const block=this.route.section(this.nextBlock++)
   this.spots.push(...block.spots)
   this.cars.push(...block.cars)
  }
  while(this.idx>0&&this.spots[0].z<this.z-160){this.spots.shift();this.idx--}
  while(this.cars.length&&this.cars[0].z<this.z-160)this.cars.shift()
 }
 get total(){return this.bank+this.combo}
 prompt(){
  if(!this.started||this.coast||this.tour)return null
  let q=this.grind?{...this.grind,z:this.grind.z+this.grind.len,name:this.grind.type==='wall'?'离墙起跳':'离杆起跳',key:' ',exit:true}:this.spots[this.idx]
  if(!q||this.v<q.min||Math.abs(q.x-this.x)>2.35||(this.air&&!(this.lift&&this.action?.type==='jump'&&this.action.t<.1&&q.key.startsWith(' '))))return null
  if(q.type==='spin'&&!onRamp(q,this.x))return null
  let delta=(q.z-this.z)/Math.max(5,this.v)
  return delta<1.46&&delta>=-.17?{...q,delta}:null
 }
 say(msg,grade='',ttl=1.18){Object.assign(this,{msg,grade,ttl})}
 resetLine(){Object.assign(this.line,{count:0,tier:0,left:0,last:null,pulse:0})}
 recordLine(name,grade,source){
  if(source!=='trick')return
  if(grade==='Sketchy'){this.resetLine();return}
  if(grade!=='Clean'&&grade!=='Perfect')return
  const kind=lineCategory(name),l=this.line
  if(!kind||kind===l.last)return
  l.count=Math.min(99,l.count+1);l.best=Math.max(l.best,l.count);l.last=kind;l.left=5
  l.tier=l.count>=4?3:l.count>=3?2:l.count>=2?1:0;l.pulse=.55
 }
 award(name,n,grade,big=false,source='trick'){
  this.recordLine(name,grade,source)
  if(source==='trick'&&(grade==='Clean'||grade==='Perfect'))this.journeyTricks++
  this.gainSkill(name,n,grade,big,source)
  if(this.regionId&&grade!=='Sketchy'&&(big||source==='dodge'))this.regionFx=Math.max(this.regionFx,.65)
  const challenge=this.challenge
  if(challenge?.kind==='stunt'&&this.roadBoost.hits>challenge.startBoost&&this.v>=19&&grade!=='Sketchy'&&source==='trick'&&n>=75&&this.time-this.rushLast>.8&&(big||this.action&&!this.air||name.includes('滑杆')||name.includes('滑台'))){
   this.rushTricks++;this.rushLast=this.time
  }
  this.mult=this.count&&name!==this.lastMove?Math.min(2.2,this.mult+.2):1
  this.lastMove=name
  this.combo+=Math.round(n*this.mult*(grade==='Perfect'?1.25:grade==='Sketchy'?.6:1)*(this.items.buff.score>0&&source==='trick'&&grade!=='Sketchy'?2:1))
  this.count++;this.chain++
  if(grade!=='Sketchy'){this.fxChain++;this.comboWindow=4;this.comboTier=this.fxChain>=8?3:this.fxChain>=4?2:1;this.comboFX=.55}else{this.fxChain=0;this.comboWindow=0}
  if(big)this.hit++
  if(this.pursuit&&grade!=='Sketchy'&&!this.pursuit.caught&&big){this.pursuit.evade=Math.max(this.pursuit.evade,1.25)}
  this.bestChain=Math.max(this.bestChain,this.chain)
  let safe=this.count>=4
  if(safe)this.lock()
  this.say(name+(safe?' · 已锁分':''),grade)
  this.flash=.24
 }
 lock(){this.bank+=this.combo;this.combo=this.count=0}
 enterRail(info){
  // Absorb a descending catch through the legs, with the deck supported by the bar.
  if(info.entry!=null&&this.air&&this.vy<0){
   this.impact=this.land=clamp(.09-this.vy*.015,.11,.22)
   if(info.z%period===605)info.sideCatch=info.sideCatch||this.y<.74
  }
  this.crossWall=0;this.grind=info
  if(this.regionId)this.regionFx=.8
  if(info.type!=='wall')Object.assign(info,{style:'board',held:0,done:new Set()})
  this.stroke=this.impulse=this.balanceTime=0
 }
 endManual(){
  if(this.balanceTime>=.45)this.award(this.noseBalance?'前轮平衡':'后轮平衡',Math.round(85+Math.min(3,this.balanceTime)*85),'Clean')
  this.balanceTime=0
 }
 train(){
  if(this.departure)return null
  const u=this.z%period
  if(u<800||u>=1000)return null
  return this.z-u+881+metroTravel(this.time-(this.arrival??this.time)).distance
 }
 trainSpeed(){return this.train()==null||this.arrival==null?0:metroTravel(this.time-this.arrival).speed}
 trainConsists(){
  const tail=this.train();if(tail==null)return []
  const u=this.z%period,t=this.time-(this.arrival??this.time),l=localTravel(t)
  return [{...metro,id:'metro',tail,speed:this.trainSpeed(),cars:3,offset:0},{...localTrain,id:'local',tail:this.z-u+868+l.distance,speed:this.arrival==null?0:l.speed}]
 }
 platformSpeed(){return this.trainConsists().find(c=>this.onCarriage>=c.offset&&this.onCarriage<c.offset+c.cars)?.speed??0}
 canStroke(){return !this.keys.has("c")&&this.balanceTime<.15&&!this.air&&!this.grind&&!this.slide&&!this.lift&&!this.keys.has('s')}
 beginStroke(){
  if(!this.stroke&&this.canStroke()){
   this.stroke=.00001;this.strokes++;this.kick=0
  }
 }
 pause(){this.pumpWork=this.charge=this.compression=0;this.stroke=this.impulse=0;this.keys.clear();this.lift=0;this.paused=true}
 press(k){
  if(k==='backspace'||k==='m'){Object.assign(this,new Ride(undefined,k==='m'?(this.mode==='escape'?'free':'escape'):this.mode,this.difficulty,this.departure));return}
  if(this.pursuit?.caught)return
  if(k==='escape'){if(this.paused)this.paused=false;else if(this.started)this.pause();return}
  if(this.paused||this.keys.has(k))return
  this.keys.add(k)
  if(k==='f'||k==='r'){this.useSkill(k==='f'?'dash':'shield');return}
  if(k==='a'||k==='d')this.manualLine=true
  if(k==='w'||k==='shift')this.started=true
  if(k==='shift'){this.beginStroke();return}
  if(!this.started)return
  if(this.loop!=null)return
  if(k==='j'&&this.grind?.style){
   const r=this.grind
   r.style={board:'fifty',fifty:'nose',nose:'board'}[r.style]
   r.held=0
   this.say(railNames[r.style],'',.5)
   return
  }
  if(!this.air&&!this.grind&&(k==='e'||k==='j')){
   if(this.noseBalance!==(k==='e'))this.endManual()
   this.noseBalance=k==='e'
  }
  if(k===' '||k==='k'||k==='g')this.endManual()
  if(this.slide&&k===' '&&!this.air)this.slide=0
  if(this.grind&&k===' '){
   const g=this.grind
   this.grind=null
   const meters=clamp((this.z-g.z)/g.len,0,1)
   if(g.stair){
    this.pending.push([g.name,g.base*(.48+.52*clamp((this.z-g.entry)/12,0,1))])
    this.launch('jump',5.65);this.fromRail=g.z
    return
   }
   if(g.type==='wall'){
    if(this.tour)this.tour.lines.kick=-g.side
    this.wallKick=.54;this.turn=wallExitAngle(this.v)*(this.tour?.lines.kick??1)
    if(this.z-(g.entry??g.z)>2)this.pending.push(['蹬墙反跳',320])
   }
   this.launch('jump',this.tour?.lines.transferPower(this,g)||5.65,{...g,base:g.base*(.36+.64*meters),grade:meters>.92?'Perfect':'Clean'});this.fromRail=g.z;this.fromWall=g.type==='wall'
   return
  }
  if(k==='g'&&this.coast&&!this.grind&&Math.abs(this.x-2.55)<.92){
   const u=this.z%period,h=this.route.lineHeight(this.z),a=this.action
   if(u>=1156&&u<1197&&this.fromRail!==this.z-u+1156&&this.y>=h-.89&&this.y<=h+1.1&&(!this.air||a.type==='jump'||a.type==='grab'||a.t>=a.duration*.8)){
    if(this.air)this.storeMove()
    this.enterRail({type:'rail',port:true,stair:true,z:this.z-u+1156,x:2.55,len:42,entry:this.z,h,base:750,name:u<1172?'自动扶梯扶手':'海港滑线'})
    this.air=false;this.action=null;this.vy=this.lift=this.turn=this.vx=this.slide=0
    this.say(this.grind.name,'ON LINE',.55);return
   }
  }
  if(k==='g'&&this.coast&&this.air&&this.v>4&&this.vy<=0){
   const swap=this.fromRail!=null
   const gap=r=>Math.abs(this.x-this.route.railX(r,this.z))
   const rail=this.route.street(this.z).filter(r=>r.z!==this.fromRail&&this.z>=r.z&&this.z<r.z+r.len-1&&gap(r)<(swap?.46:.86)).sort((a,b)=>gap(a)-gap(b))[0]
   const a=this.action
   const clearance=this.y-((rail?.h??.78)-.78)
   if(rail&&clearance> (swap?.53:.25)&&clearance<(swap?1.48:1.6)&&(a.type==='jump'||a.type==='grab'||a.t>=a.duration*.8)){
    this.storeMove()
    this.enterRail({...rail,name:swap&&!rail.h?'空中换杆':rail.name,entry:this.z,base:rail.base+(swap?260:0)})
    this.air=false;this.action=null;this.vy=this.turn=this.vx=0
    this.say(this.grind.name,swap?'TRANSFER':'ON LINE',.6);return
   }
  }
  if(k==='g'&&this.tour){this.tour.lines.catch(this,true);return}
  if(k==='g'&&!this.coast&&this.v>4&&!this.grind){
   const rail=this.spots.find(q=>q.len&&q.z!==this.fromRail&&this.z>=q.z&&this.z<q.z+q.len-1&&Math.abs(q.x-this.x)<.88)
   if(rail&&(!this.air||((this.vy<=0||rail.type==='wall')&&this.y<1.55&&!(rail.type==='wall'&&this.wallKick)))){
    if(this.air&&this.action.type!=='grab'&&this.action.type!=='jump'&&this.action.t<this.action.duration*.8)return
    this.storeMove()
    if(this.spots[this.idx]===rail)this.idx++
    this.enterRail({...rail,grade:'Clean',entry:this.z})
    this.air=false;this.slide=this.lift=this.vy=0;this.action=null
    this.say(rail.name,'ON LINE',.6);return
   }
  }
  const u=this.z%period
  const wall=this.coast&&u>518&&u<581&&this.roof>.51&&Math.abs(this.x)>1.94&&this.v>6
  if(wall&&!this.air&&!this.grind&&!(k===' '&&this.charge>.1)){
   const side=Math.sign(this.x)
   if(k===' '){
    this.launch('jump',5.63)
    this.crossWall=side;this.pivotTime=0;this.turn=-side*.31
    this.say('跨壁腾空','AIR',.48);return
   }
   if(k==='k'&&!this.pivotTime&&!this.slide){
    this.pivotTime=.46;this.slide=.38;this.side=this.driftSide=-side
    this.turn=-side*.27;this.v=Math.min(this.speedCeiling(),this.v+1.6)
    this.award(u<549?'碗池回切':'半管折返',u<549?310:390,'Clean')
    return
   }
  }
  let q=this.prompt()
  if(q&&q.delta<=.315&&(!q.len||q.z!==this.fromRail)&&(!q.len||Math.abs(q.x-this.x)<1.08)&&[...q.key].includes(k)&&[...q.key].every(c=>this.keys.has(c))){
   const grade=Math.abs(q.delta)<.087?'Perfect':Math.abs(q.delta)<.2?'Clean':'Sketchy'
   this.lift=0
   this.idx++
   if(q.len){this.enterRail({...q,grade,...(q.type==='wall'?{entry:this.z}:{})});this.slide=0;this.say(q.name,'ON LINE',.6)}
   else if(q.type==='slide'){this.slide=.88;this.award(q.name,q.base,grade,true)}
   else this.launch(q.type,q.type==='spin'?8:5.8,{...q,grade})
   return
  }
  if(k==='g'||this.grind)return
  if(k===' '&&this.tour&&!this.air){
   const power=this.tour.lines.transferPower(this,this.tour.lines.ride)
   if(power){this.launch('jump',power);return}
   if(this.tour.tailPop(this))return
  }
  if(k===' '&&!this.air&&!this.coast&&this.v>8){
   const car=this.cars.find(c=>c.z-this.z>=Math.max(5,2.1+this.v*.23)&&c.z-this.z<10&&Math.abs(c.x-this.x)<1)
   if(car){
    this.carJump=car;this.launch('jump',Math.max(7.3,1.68*this.v/(car.z-this.z-2.1)+7*(car.z-this.z-2.1)/this.v));this.say('车尾借力','POP',.46);return
   }
  }
  if(k===' '&&!this.air&&this.coast&&this.onCarriage==null&&metroLaunchAt(this.z,this.x)){
   const tail=this.train()
   if(tail!=null&&this.z>=tail-12&&this.z<tail+30&&u<950){
    this.launch('jump',10.15);this.say('弹跳板 · 登车','POP',.6);return
   }
  }
  if(k===' '&&!this.air){const load=this.charge;this.launch('jump',4.65+2.83*load);this.lift=.175*(1-.6*load)}
  if(this.air&&[' ','j','k','q','e'].includes(k)){
   const a=this.action
   const both=(k==='j'||k==='k')&&this.keys.has('j')&&this.keys.has('k')
   const chord=both&&['flip','double','heel','grab'].includes(a.type)&&a.t<.105
   const ready=a.t>=a.duration*.8||a.type==='grab'&&a.t>=.18
   if(k===' '){
    if(!free[a.type]||a.type==='jump')return
    if(ready)this.storeMove()
    this.action={type:'jump',t:0,duration:.24,caught:true,q:a.q?.len?a.q:null}
    this.say('收板','',.34);return
   }
   if(a.caught&&a.t<.105)return
   if(a.type!=='jump'&&!chord){
    if(!ready)return
    this.storeMove()
   }
   const direction=this.crossWall||Number(this.keys.has('d'))-Number(this.keys.has('a'))
   const type=k==='q'?'shove':k==='e'?'varial':both?(this.keys.has('shift')?'tre':'spin'):k==='j'?(this.keys.has('shift')?'double':this.keys.has('w')?'heel':'flip'):'grab'
   this.action={type,t:0,q:a.q?.len||chord||a.type==='jump'?a.q:null,turns:both&&type==='spin'?direction||.5:undefined,direction,duration:type==='shove'?.36:type==='varial'?.46:type==='double'?.56:this.crossWall&&!both?(type==='grab'?.63:.51):type==='tre'?.54:both?(direction?.57:.44):type==='grab'?.34:.39}

  }
  if(!this.air&&k==='k'&&!this.keys.has('j')&&this.v>4&&!this.slide){
   this.slide=.68;if(this.time-this.lastSlide>1.1)this.award(free.slide,110,'Clean');this.lastSlide=this.time
  }
 }
 storeMove(){
  const a=this.action
  if(a&&a.type!=='jump'&&(a.t>=a.duration*.8||a.type==='grab')){
   const name=a.type==='spin'&&Math.abs(a.turns)===1?'转体 360°':a.type==='grab'&&a.direction?'侧抓板':free[a.type]
   this.pending.push([name,a.type==='tre'?560:a.type==='spin'?380:230])
  }
 }
 settle(){for(const [name,n] of this.pending)this.award(name,n,'Clean');this.pending=[]}
 release(k){
  if(k===(this.noseBalance?'e':'j')){
   this.endManual()
   this.noseBalance=k==='j'&&this.keys.has('e')
  }
  if(k==='k'&&this.slide>.68)this.slide=.68
  this.keys.delete(k)
  if(k===' ')this.lift=0
 }
 launch(type,vy,q){
  this.tour?.leaveDeck(this)
  if(this.tour?.lines.off!=null){if(vy>0)vy+=this.tour.lines.off;this.tour.lines.off=null}
  this.departed=this.onCarriage
  this.leap=this.coast&&this.roof>=5&&vy>0
  this.toAwning=this.coast&&this.roof===3.5&&vy>0
  this.charge=this.compression=0;this.fromRail=null;this.fromWall=false
  this.balanceTime=0;this.land=0;this.recovery=0;this.stroke=this.impulse=0;this.pop=.14;this.air=true;this.vy=vy;this.slide=0;this.lift=0
  this.skid=0;this.action={type,t:0,q,duration:q?(type==='spin'?.94:.64):.42}
 }
 tryAssistSnap(){
  if(!this.keys.has('g')||this.snapAssist==='off'||!this.air||this.grind||!this.action||this.v<=4||this.loop!=null||this.onCarriage!=null)return false
  if(this.tour)return this.tour.lines.catch(this)
  const a=this.action,enhanced=this.snapAssist==='enhanced'
  if(a.type!=='jump'&&a.type!=='grab'&&a.t<a.duration*.8)return false
  const u=this.z%period
  const candidates=this.coast?this.route.street(this.z):[...this.spots.filter(r=>r.len),...this.route.wallLinks(Math.floor(this.z/blockSize))]
  if(this.coast&&u>=1156&&u<1197)candidates.push({type:'rail',port:true,stair:true,z:this.z-u+1156,x:2.55,len:42,h:this.route.lineHeight(this.z),base:750,name:u<1172?'自动扶梯扶手':'海港滑线'})
  const envelope=transferEnvelope(this.v,enhanced,this.fromRail!=null),limit=envelope.reach
  const direction=Number(this.keys.has('d'))-Number(this.keys.has('a'))
  const eligible=r=>{
   if(r.z===this.fromRail||this.z<r.z||this.z>r.z+r.len-Math.max(1,this.v*.12))return false
   const x=this.route.railX(r,this.z),dx=x-this.x,wall=r.type==='wall',h=wall?1.38:r.h??.78
   if(Math.abs(dx)>limit||direction*dx<-.28)return false
   if(wall)return (!this.wallKick||this.fromWall&&r.linked&&this.wallKick<.32)&&this.x>=x-.15&&this.y>=.52&&this.y<=h+.95
   if(this.vy>0||this.y<h-.29||this.y>h+envelope.high)return false
    // At high speed a transfer must have enough physical rail ahead to align.
    if(this.fromRail!=null&&this.v>18&&r.z+r.len-this.z<Math.max(1,this.v*(Math.abs(dx)/envelope.settle+.07)))return false
   if(this.y<h-.025&&Math.abs(dx)<(r.type==='ledge'?.74:.49))return false
   // A nearby rail is eligible only on the current surface and within clear reach.
   if(this.coast){for(let t=0;t<=1;t+=.25){const at=this.x+dx*t;if(Math.max(this.route.park(this.z,at),this.route.roof(this.z,at))>h+.05)return false}}
   return true
  }
  let r=null,nearest=Infinity
  for(const candidate of candidates){
   if(!eligible(candidate))continue
   const gap=Math.abs(this.route.railX(candidate,this.z)-this.x)
   if(gap<nearest){nearest=gap;r=candidate}
  }
  if(!r)return false
  const swap=this.fromRail!=null,wall=r.type==='wall'
  this.storeMove()
  if(this.spots[this.idx]===r)this.idx++
  this.enterRail({...r,h:r.h??.78,entry:this.z,assisted:true,settleRate:envelope.settle,sideCatch:!wall&&this.y<(r.h??.78)-.025,grade:'Clean',name:wall?(swap&&this.fromWall?'空中换墙':'贴墙滑行'):swap&&r.name.includes('阶梯')?'空中换杆':r.name,base:r.base+(swap&&!wall?260:0)})
  this.air=false;this.action=null;this.wallKick=0;this.vy=this.lift=this.turn=this.vx=this.slide=0
  this.say(this.grind.name,'辅助吸附',.65)
  return true
 }
 step(dt){
  if(this.paused||!this.started||this.pursuit?.caught)return
  this.skillStep(dt)
  const before={z:this.z,x:this.x,y:this.y,coast:this.coast,duck:this.duck,loop:this.loop,air:this.air,grind:this.grind,carriage:this.onCarriage,train:this.train(),trains:this.trainConsists()}
  this.tour?.prepare(this,dt)
  this.advance(dt)
  if(this.pursuit?.caught)return
  if(this.tour)this.tour.resolve(this,dt,before)
  else this.obstacleStep(dt,before)
  if(this.pursuit?.caught)return
  this.itemStep(dt,before)
  this.boostStep(dt,before)
  if(this.pursuit)this.chase(dt)
  this.crisisStep(dt)
  this.challengeStep(dt)
 }
 chase(dt){
  const p=this.pursuit
  p.time+=dt;p.hitGuard=Math.max(0,p.hitGuard-dt)
  p.warning=Math.max(0,p.warning-dt);if(!p.warning)p.strikes=0
  p.grace=Math.max(0,p.grace-dt);p.evade=Math.max(0,p.evade-dt)
  if(p.respite>0){
   p.respite=Math.max(0,p.respite-dt)
   if(p.respite===0){
    p.z=this.z-18;p.x=-2;p.coast=this.coast;p.v=Math.max(12,this.v-1);p.gap=p.nearest=18;p.grace=2;p.wings=[]
    // Return on a collision-free road position, including moving vehicles and trains.
    const width=p.coast?Math.max(1.3,this.route.pavement(Math.max(0,p.z)).branch-.65):3.5
    const lanes=[clamp(-2,-width,width),clamp(2,-width,width),-width,width,0]
    let found=false
    for(let back=0;back<=36&&!found;back+=.5){
     const z=this.z-18-back
     for(const x of lanes)if(this.patrolClear(p,z,x)){p.z=z;p.x=x;found=true;break}
    }
    // If no location is clear yet, stay out of view until the next retry.
    if(!found){p.respite=.5;return}
    p.gap=p.nearest=this.z-p.z
   }
   return
  }
  p.pending=Math.max(0,p.pending-dt)
  const bend=Math.min(1,Math.abs(this.route.curvature(Math.max(0,p.z)))*12)
  const target=this.difficultyProfile.pursuer+.06*this.v+3.2*(p.strikes>0)-2*bend-4.5*(p.evade>0)+1.4*(p.pending>0)
  p.v+=(target-p.v)*(1-Math.exp(-2.2*dt))
  if(p.grace>0)p.v=Math.min(p.v,Math.max(0,this.v-.15))
  if(this.loop!=null)p.v=Math.min(p.v,this.v*.8)
  const previousZ=p.z,previousX=p.x,nextZ=Math.min(this.z-1.15,p.z+Math.max(0,p.v)*dt)
  if(p.z>=0&&this.route.fork(p.z)<.45)p.coast=this.coast
  const width=p.coast?Math.max(1.3,this.route.pavement(Math.max(0,p.z)).branch-.65):3.5
  let targetX=clamp(this.x-1.35,-width,width)
  if(p.coast&&this.trainConsists().some(c=>Math.abs(targetX-c.x)<c.half+.65&&nextZ>c.tail-10&&nextZ<c.tail+c.length+2))targetX=-.8
  const obstacle=this.obstacles.find(o=>!!o.coast===p.coast&&!o.hit&&o.z>p.z-.9&&o.z-p.z<17&&(!p.coast||Math.abs(targetX-o.x)<o.w+.8))
  if(obstacle)targetX=p.coast?(obstacle.optional?-.8:(p.x<0?-2.25:2.25)):obstacle.kind==='side'?-Math.sign(obstacle.baseX)*3.25:(p.x>0?3.45:-3.45)
  const movingCar=!p.coast&&this.traffic.find(c=>Math.abs(c.z-p.z)<c.len+9&&Math.abs(c.x-p.x)<c.width+1.2)
  if(movingCar&&!obstacle)targetX=clamp(movingCar.x-movingCar.dir*1.85,-width,width)
  p.x+=(targetX-p.x)*(1-Math.exp(-(obstacle?5:2.5)*dt))
  p.z=nextZ
  if(obstacle&&p.z>obstacle.z-obstacle.depth-.93&&p.z<obstacle.z+obstacle.depth+.93&&obstacleOverlap(obstacle,p.x,0,1.9,.48)){
   p.z=obstacle.z-obstacle.depth-.94;p.v=Math.min(p.v,3)
  }
  if(!this.patrolClear(p,p.z,p.x)){
   if(this.patrolClear(p,previousZ,p.x))p.z=previousZ
   else if(this.patrolClear(p,previousZ,previousX)){p.z=previousZ;p.x=previousX}
   else{p.z=previousZ;for(let k=0;k<24&&!this.patrolClear(p,p.z,p.x);k++)p.z-=.35}
   p.v=Math.min(p.v,2)
  }
  p.gap=this.z-p.z
  const units=[p,...p.wings]
  p.nearest=Math.min(...units.map(u=>this.z-u.z+(u.coast!==this.coast&&this.route.fork(Math.max(0,u.z))>8?12:0)))
  p.lead=!p.strikes&&p.nearest>32?p.lead+dt:0
  if(p.lead>=2){p.respite=5;p.lead=0;p.escapes++;p.wings=[];this.say('成功拉开追兵','ESCAPED',1.8);return}
  // Distance is feedback only; safe riding and braking never cause an automatic loss.
 }
 mistake(kind,distinct=false){
  this.resetLine()
  if(this.practiceNoCapture)return false
  const p=this.pursuit
  if(!p||p.caught||p.hitGuard>0&&!distinct)return false
  if(this.items.buff.guard>0){this.items.buff.guard=0;p.hitGuard=.65;return false}
  if(this.absorbShield(kind)){p.hitGuard=.65;return false}
  p.hitGuard=.85;p.pending=1.25
  if(p.strikes){
   p.strikes=2;p.caught=true;this.keys.clear();this.lock();this.say('连续失误 · 被抓捕','CAUGHT',2)
  }else{
   p.strikes=1;p.warning=this.difficultyProfile.warning;p.respite=0;p.lead=0;p.gap=p.nearest=this.z-p.z
   this.say('追兵逼近 · '+this.difficultyProfile.warning+'秒内再失误将被抓','BRAKE',1.3)
  }
  return true
 }

 patrolClear(u,z,x){
  if(u.coast)return !this.trainConsists().some(c=>z>c.tail-.94&&z<c.tail+c.length+.94&&Math.abs(x-c.x)<c.half+.55)&&!this.obstacles.some(o=>o.coast&&!o.hit&&Math.abs(o.z-z)<o.depth+.94&&obstacleOverlap(o,x,0,1.9,.48))
  if(this.obstacles.some(o=>!o.coast&&!o.hit&&Math.abs(o.z-z)<o.depth+.94&&obstacleOverlap(o,x,0,1.9,.48)))return false
  if(this.cars.some(c=>Math.abs(c.z-z)<2.86&&Math.abs(c.x-x)<1.45))return false
  return !this.traffic.some(c=>Math.abs(c.z-z)<c.len+.94&&Math.abs(c.x-x)<c.width+.49)
 }
 advance(dt){
  this.matrixFx=Math.max(0,this.matrixFx-dt)
  if(this.paused||!this.started)return
  const region=this.route.expansion(this.z,this.coast)
  this.regionFx=Math.max(0,this.regionFx-dt)
  if((region?.id??null)!==this.regionId){this.regionId=region?.id??null;this.regionFx=region?.id ? .9:0}
  this.time+=dt;this.recovery=Math.max(0,this.recovery-dt);this.ttl-=dt;this.flash=Math.max(0,this.flash-dt);this.land=Math.max(0,this.land-dt);this.comboFX=Math.max(0,this.comboFX-dt);this.comboWindow=Math.max(0,this.comboWindow-dt);if(!this.comboWindow)this.fxChain=0
  this.line.left=Math.max(0,this.line.left-dt);this.line.pulse=Math.max(0,this.line.pulse-dt);if(!this.line.left&&this.line.count)this.resetLine()
  const input=k=>+this.keys.has(k),dir=input('d')-input('a')
  this.protected=Math.max(0,this.protected-dt)
  this.pivotTime=Math.max(0,this.pivotTime-dt)
  this.slide=Math.max(0,this.slide-dt)
  if(this.slide&&input('k')&&this.v>3)this.slide=Math.max(.24,this.slide)
  if(this.slide){
   if(!this.pivotTime&&this.skid<.08)this.driftSide=this.side=dir||Math.sign(this.turn)||Math.sign(this.route.curvature(this.z))||1
   if(dir)this.side=dir
   this.driftSide+=(this.side-this.driftSide)*(1-Math.exp(-(17-.27*this.v)*dt))
  }
  this.skid+=(Number(!!this.slide)-this.skid)*(1-Math.exp(-dt*(this.slide?14:8)))
  if(this.lift>0){
   this.vy+=11.5*Math.min(dt,this.lift)
   this.lift=Math.max(0,this.lift-dt)
  }
  const old=this.z,oldDistance=this.distance
  const smooth=(a,b,rate)=>a+(b-a)*(1-Math.exp(-rate*dt))
  const grade=(this.route.height(old-1,this.coast)-this.route.height(old+1,this.coast)+(this.coast&&!this.air&&old%1280>=880&&old%1280<946&&this.onCarriage==null?this.route.park(old-1,this.x)-this.route.park(old+1,this.x):0))*.5
  // C compresses the legs. A downward transition can do work only during compression.
  const freeRoll=!this.air&&!this.grind&&!input('s')&&!this.slide
  const actionGate=this.nextObstacle(Math.max(10,this.v*.48+1.4)),buff=this.items.buff
  if(this.autoDuckId!=null&&(!actionGate||actionGate.id!==this.autoDuckId||!freeRoll))this.autoDuckId=null
  if(freeRoll&&actionGate&&Math.abs(this.x-actionGate.x)<actionGate.w+.15&&actionGate.z>this.z){
   if(actionGate.kind==='jump'&&buff.spring>0&&!input('c')&&actionGate.z-this.z<this.v*.38+1.2){
    buff.spring=0;this.launch('jump',5.8);this.say('跃障辅助 · 已用','PICKUP',.55)
   }else if(actionGate.kind==='duck'&&buff.duck>0&&!input('c')&&actionGate.z-this.z<Math.max(8,this.v*.44)){
    buff.duck=0;this.autoDuckId=actionGate.id;this.say('低姿辅助 · 已用','PICKUP',.55)
   }
  }
  const pressing=freeRoll&&(input('c')||this.autoDuckId!=null)
  this.duck=smooth(this.duck,(this.mode==='escape'||this.departure)&&pressing?1:0,pressing?17:20)
  this.charge=pressing?Math.min(1,this.charge+dt/.46):0
  const previousLoad=this.compression
  this.compression=smooth(previousLoad,pressing?1:0,pressing?8:12)
  this.pump=Math.max(0,this.pump-dt)
  this.pumpLock=Math.max(0,this.pumpLock-dt)
  this.scrape=Math.max(0,this.scrape-dt);this.pop=Math.max(0,this.pop-dt)
  this.manual=dir?1.08:Math.max(0,this.manual-dt)
  this.brake=smooth(this.brake,input('s'),13)
  if(!input('j')||!input('e'))this.noseBalance=input('e')
  const balancing=(input('j')||input('e'))&&!input('k')&&!input('s')&&!this.air&&!this.grind&&!this.slide&&this.v>3
  this.balanceTime=balancing?this.balanceTime+dt:0
  if(!this.canStroke()||this.duck>.1)this.stroke=0
  else if(input('shift'))this.beginStroke()
  if(this.stroke){
   this.stroke+=dt*(1.52+this.v*.012)
   if(this.stroke>=1)this.stroke=0
  }
  const contact=clamp((this.stroke-.24)/.38,0,1)
  this.impulse=Math.sin(contact*Math.PI)**2
  const boost=this.impulse*34*clamp(1-(this.v/26)**2,.1,1)
  const push=!pressing&&this.balanceTime<.15&&input('w')&&!input('s')&&!this.air&&!this.grind&&!this.slide
  this.kick=push?(this.kick+dt*(1.54+this.v*.022))%1:0
  const thrust=push?(4.4+5.7*Math.max(0,Math.cos((this.kick-.21)*6.283)))*clamp(1.39-this.v*.038,.28,1):0
  const drag=(this.tour?.drag??0)+.24+.0122*(1-.32*this.compression)*this.v*this.v+Math.abs(this.turn)*.9
  const bend=this.route.curvature(old),station=this.departure?-1:old%period
  const carving=this.slide&&(station>=174&&station<317||Math.abs(bend)>.003)
  const sideways=Math.abs(Math.sin(this.turn))
  const scrub=this.slide?(carving?.78:2.9)+sideways*this.v*.34:0
  const surge=this.skill.active==='dash'&&!input('s')&&!this.grind&&this.loop==null?30*clamp((33-this.v)/8,0,1):0
  const wind=this.items.buff.wind>0&&this.roadBoost.left<=0&&this.skill.active!=='dash'&&!input('s')&&!this.grind&&this.loop==null?6*clamp((28-this.v)/6,0,1):0
  const roadForce=this.roadBoost.left>0&&!input('s')&&!this.grind&&this.loop==null&&this.skill.active!=='dash'?17*clamp((31-this.v)/7,0,1):0
  const grindPump=this.tour&&this.grind&&input('w')&&!input('s')?clamp(15-this.v,0,5):0
  const force=grindPump+surge+wind+roadForce+9.81*grade/Math.hypot(1,grade)+thrust+boost-drag-this.brake*14-scrub
   +(carving&&input('w')?clamp((24-this.v)*.84,1.8,5.5):0)
  this.v=clamp(this.v+(this.air?0:force)*dt,0,this.speedCeiling())
  if(input("s")&&!this.air&&this.v<.04)this.v=0
  // On a moving roof, braking brings relative wheel speed to zero, not world speed.
  if(this.coast&&this.onCarriage!=null&&!this.air)this.v=Math.max(this.v,this.platformSpeed())
  const offsetX=this.x+(this.coast?this.route.fork(old):0)
  const spread=this.coast?(this.route.fork(old+.5)-this.route.fork(old-.5)):0
  const scale=this.departure?this.route.metric(old,offsetX):Math.hypot(1-offsetX*bend,spread)
  if(this.loop!=null){
   this.loop+=dt*Math.max(4,this.v)/(Math.PI*18)
   this.x=clamp(this.x+dir*dt*2.8,3.1,4.83)
   this.y=this.roof=5.6*Math.max(0,1-this.loop)
   this.lean=smooth(this.lean,.47+dir*.28,10)
   this.turn=this.vx=this.slide=this.skid=0
   if(this.loop>=1){
    this.loop=null;this.award('停车楼螺旋速降',1100,'Perfect',true)
    this.x=Math.min(this.x,4.55)
   }
   return
  }
  this.z+=this.v*Math.cos(this.turn)*dt/Math.max(.52,scale)
  if(this.coast&&station<708&&this.z%period>=708&&this.x>=3.1&&this.y>5.4&&!this.air){
   this.z=old-station+708;this.loop=0;this.say('停车楼螺旋速降','PARKING',.65)
  }
  this.distance=Math.max(this.distance,this.z)
  this.stream()
  const surface=this.route.pavement(this.z)
  if(!surface.gap)this.coast=false
  let q=this.spots[this.idx]
  if(q&&this.z>q.z+Math.max(1,this.v*.17)&&!this.grind){this.idx++;}
  const target=this.grind?this.route.railX(this.grind,this.z):(q?q.x*clamp(1-(q.z-this.z-12)/35,0,1):0)
  const assist=this.manualLine||this.manual||this.air?0:clamp((target-this.x)*2.25,-4.9,4.9)
  // Progressive steering. A short tap changes the line, a sustained input deepens the carve.
  this.steerTime=dir&&dir===this.prevDir?this.steerTime+dt:0
  this.prevDir=dir
  const slip=clamp(bend*this.v*.265,-.149,.149)
  const angle=carving?dir*.154-slip:dir*(.58-.009*this.v+clamp((this.steerTime-.16)*.56,0,.32))*(this.slide?1.32:1)
  if(this.wallKick)this.wallKick=this.air?Math.max(0,this.wallKick-dt):0
  const carry=this.wallKick?(this.tour?.lines.kick??1)*wallExitAngle(this.v)*clamp(this.wallKick/.27,0,1):this.crossWall&&this.air?-this.crossWall*clamp(5.65/this.v,.22,.46):this.pivotTime?this.side*.345*clamp(this.pivotTime/.105,0,1):0
  const desired=this.grind?0:this.wallKick>.39?carry:dir?angle:carry||Math.asin(clamp(assist/Math.max(9,this.v),-.54,.54))
  const pull=this.coast&&!this.air&&!dir&&station>517&&station<587?this.route.park(old,this.x+.1)-this.route.park(old,this.x-.1):0
  // In a slide the deck yaws before the direction of travel catches up.
  const grip=this.slide?(dir*this.turn<0?17:dir?10.6:6.1-.09*this.v):dir?(dir*this.turn<0?15.8:13.8):9.2
  this.turn=smooth(this.turn,desired-.78*pull,this.air?9.8:grip*(this.tour?.grip??1))
  if(this.tour?.stage.force)this.turn=clamp(this.turn+this.tour.stage.force*dt/Math.max(3,this.v*.36),-.72,.72)
  this.vx=this.v*Math.sin(this.turn)
  const previousX=this.x,previousRoof=this.roof
  this.x+=this.vx*dt
  if(this.grind){
   const r=this.grind
   // A low catch first lifts clear of the rail, then moves across the cap.
   if(!r.sideCatch||this.y>=(r.h??.78)-.04)
    {const eased=smooth(this.x+target-this.route.railX(r,old),target,r.sideCatch?21:19);this.x=r.assisted?this.x+clamp(eased-this.x,-(r.settleRate??8)*dt,(r.settleRate??8)*dt):eased}
  }
  // Keep the board on the street side even during an early dismount.
  if(!this.tour&&!this.coast&&[...this.spots,...this.route.wallLinks(Math.floor(this.z/blockSize))].some(s=>s.type==='wall'&&this.z>=s.z-1&&this.z<=s.z+s.len+1)){
   if(this.x< -3.8){this.x=-3.8;this.vx=Math.max(0,this.vx);this.turn=Math.max(0,this.turn)}
  }
  if(surface.joined&&!this.grind&&this.manualLine&&this.y<.15){
   const worldX=this.x+(this.coast?surface.gap:0)
   const opening=this.route.fork(this.z+.05)>surface.gap
   const chooseRight=!this.coast&&(opening||worldX>4.65)&&worldX>Math.min(4.64,Math.max(1.6,surface.gap*.5+.24))
   const chooseLeft=this.coast&&worldX<Math.min(4.64,surface.gap*.5-.18)&&this.x<-.35&&dir<0
   if(chooseRight||chooseLeft){
    this.coast=chooseRight;this.x=worldX-(chooseRight?surface.gap:0)
    this.say(chooseRight&&lanternBlock(this.z)?'星灯高街':chooseRight&&station>=800?'海底都市':chooseRight?(surface.bend?(this.z%period<480?'内环近道':'潮汐滑板公园'):surface.shop?'潮见横丁':'湖上支线'):'回到主路','LINE',.75)
   }
  }
  this.trafficStep(dt)
  this.lean=smooth(this.lean,clamp(this.turn*2.4,-1,1),11)
  this.tryAssistSnap()
  // Missed stair entry: slide past the posts without triggering a grind.
  if(this.coast&&!this.grind&&(this.y<.78||station>960)){
   for(const r of this.route.street(this.z)){
    if(this.z<r.z-3||this.z>r.z+r.len||this.y>=(r.h??.78)-.04||this.air&&this.vy>0&&this.z<r.z)continue
    const center=this.route.railX(r,this.z)
    const margin=(r.type==='ledge'?.72:.46)*clamp((this.z-r.z+3)/2.8,0,1)
    const dx=this.x-center
    if(Math.abs(dx)>=margin)continue
    const side=Math.sign(dx)||-Math.sign(r.x)
    this.x=center+side*margin
    if(this.turn*side<0)this.turn=this.vx=0
   }
  }
  if(!this.tour&&!this.coast&&!this.grind&&!this.air){
   for(const s of this.spots)if(s.len&&this.z>=s.z&&this.z<s.z+s.len){
    const margin=s.type==='ledge'?.79:.5
    if(Math.abs(this.x-s.x)<margin)this.x=s.x-Math.sign(s.x)*margin
   }
  }
  const span=this.coast&&this.route.span(this.z)
  const stationZ=this.departure?-1:this.z%1280
  // Keep airborne height relative to the moving ramp, just as on downhill roads.
  if(span?.id==='ramp'){
   const top=span.h((stationZ-span.start)/(span.end-span.start))
   if(previousX>=span.left&&this.x>=span.left&&this.air){
    this.y+=top-this.route.roof(old,previousX)
   }else if(previousX<span.left&&this.y+.12<top){
    this.x=Math.min(this.x,span.left-.34)
    if(this.turn>0)this.turn=this.vx=0
   }
  }
  const deck=span?this.route.roof(this.z,this.x):0
  const bank=this.coast?this.route.park(this.z,this.x):0
  if(!this.air&&!this.grind&&this.coast&&this.v>2){
   const delta=previousRoof-bank
   const banked=station>=517&&station<587||station>=960&&station<1120
   // Exchange kinetic and potential energy across the bank, excluding deck steps.
   if(banked&&Math.abs(delta)<.55)this.v=Math.min(this.speedCeiling(),Math.sqrt(Math.max(0,this.v*this.v+19.62*delta)))
  }
  if(pressing&&this.v>5&&this.charge<.34&&!this.pumpLock){
   const descent=this.coast&&bank>0?(previousRoof-bank)/dt:0
   const flatten=(this.route.height(old-4,this.coast)+this.route.height(old+4,this.coast)-2*this.route.height(old,this.coast))
   const work=clamp(Math.max(descent/5,flatten/.18),0,1)
   if(work>.3){
    this.pumpWork=56*work
    this.pump=.48;this.pumpLock=.86
   }
  }
  if(this.air||this.grind||input('s')||this.scrape)this.pumpWork=0
  if(this.pumpWork>0){
   const portion=this.pumpWork*Math.min(1,dt/Math.max(dt,this.pump-.30))
   this.v=Math.min(this.speedCeiling(),Math.sqrt(this.v*this.v+portion))
   this.pumpWork-=portion
  }
  if(stationZ<1100||stationZ>=1250)this.expressAt=null
  else this.expressAt??=this.time
  if(stationZ<860||stationZ>=980)this.arrival=null
  else this.arrival??=this.time
  const predY=this.air?this.y+(this.vy-14*dt)*dt:this.y
  this.metroContactTime=Math.max(0,this.metroContactTime-dt)
  let riding=false,carriage=null,rideTrain=null
  for(const train of this.trainConsists()){
  const tail=train.tail
  let alongside=this.coast&&tail!=null&&this.z>=tail-train.frontRadius&&old<=tail+train.length+train.frontRadius&&stationZ<963
  const left=train.x-metro.x+metroSide(Math.min(this.y,predY)),right=train.x+train.half+(train.x-train.half-left)
  const above=this.y>=metroRoof-.02,atRoof=above&&this.x>=train.x-train.half+.12&&this.x<=train.x+train.half-.12
  if(alongside&&!atRoof&&Math.min(this.y,predY)<metroRoof-.02&&this.x>left&&this.x<right){
   // Test which surface was crossed, not a universal x teleport.
   const velocity=train.speed
   const wasBehind=old<=tail-train.frontRadius+velocity*dt+.02
   const wasAhead=old>=tail+train.length+train.frontRadius-velocity*dt-.02
   const sideEntry=previousX<=left+.06||previousX>=right-.06
   if(wasBehind&&!sideEntry){
    this.z=Math.max(old,tail-train.frontRadius);this.v=Math.min(this.v,velocity)
    if(Math.abs(dir)>.1)this.x=clamp(previousX+dir*1.8*dt,left,right)
    this.turn=this.vx=0
   }else if(wasAhead&&!sideEntry){
    // Moving train nose approaches a slower rider; preserve the forward direction.
    this.z=Math.max(this.z,tail+train.length+train.frontRadius)
    this.v=Math.max(this.v,velocity)
   }else{
    const fromRight=previousX>=right-.06||previousX>train.x
    this.x=fromRight?right:left
    const normal=Math.abs(this.vx)
    this.v*=Math.max(.68,Math.cos(this.turn));this.vx=0;this.turn=0
    if(normal>2)this.scrape=Math.max(this.scrape,.24)
   }
   if(!this.metroContactTime){this.metroContacts++;this.mistake('列车碰撞',true);this.say('列车接触 · 减速','BRAKE',.5)}
   this.metroContactTime=.4
   alongside=this.coast&&this.z>=tail-train.frontRadius&&this.z<=tail+train.length+train.frontRadius
   this.distance=Math.max(oldDistance,this.z)
  }
  // Descending board can land only on the actual roof, not against the side.
  const onRoof=alongside&&this.z>=tail+.12&&this.z<=tail+train.length-.12&&this.x>=train.x-train.half+.12&&this.x<=train.x+train.half-.12&&above
  if(onRoof){riding=true;rideTrain=train;carriage=train.offset+clamp(Math.floor((this.z-tail)/train.spacing),0,train.cars-1)}
  }
  this.onCarriage=!this.air?carriage:null
  if(this.coast&&stationZ>1194&&stationZ<1234){
   const limit=4.87-1.35*clamp((stationZ-1194)/4,0,1)
   if(this.x>limit){this.x=limit;this.vx=Math.min(0,this.vx);this.turn=Math.min(0,this.turn)}
  }
  if(this.coast&&stationZ>1193&&stationZ<1222&&!this.air&&!this.grind&&this.y<1){
   const avoid=clamp((stationZ-1193)/5,0,1)*1.39
   if(this.x>2.55-avoid)this.x=2.55-avoid
  }
  const fixture=this.coast&&this.route.port(this.z,this.x)
  // A rising deck can meet the wheels between two physics steps.
  const rampCatch=fixture?.name==='装卸斜坡'&&this.air&&this.y>=
   (this.route.port(old,previousX)?.h??Infinity)-.012&&this.y<=fixture.h
  if(rampCatch)this.vy=Math.min(0,this.vy)
  const supported=fixture&&(rampCatch||this.y>=fixture.h-(this.air?.012:.13))
  if(fixture&&!supported&&!this.grind&&this.x>1.18&&this.x<3.92){
   this.x=this.x<2.55||stationZ>=1198?1.16:3.94;this.turn=this.vx=0
  }
  const surfaceY=this.tour?this.tour.support(this,dt,old,previousX):supported?fixture.h:riding?metroRoof:bank||(deck<=this.y+(!this.air?.12:.001)?deck:0)
  if(!this.air&&!this.grind&&supported&&this.portName!==fixture.name){
   if((fixture.name==='巴士车顶'||fixture.name==='货车车厢')&&this.z-this.lastPortAward>2){
    this.lastPortAward=this.z;this.award(fixture.name,340,'Clean')
   }
   if(fixture.name==='商店雨棚'){this.launch('jump',clamp(126/Math.max(this.v,1)-1.1,4.8,7.6));this.award('雨棚弹跳',460,'Clean')}
  }
  this.portName=supported?fixture.name:null
  if(this.carJump&&this.z>this.carJump.z+2.12){
   if(Math.abs(this.x-this.carJump.x)<1.25&&this.y>=1.61)this.pending.push(['飞越汽车',440])
   this.carJump=null
  }
  if(this.coast&&!this.air&&old%period<599&&stationZ>=599&&this.y>.35&&this.v>6)
   this.launch('jump',this.v*.155*this.y/1.12)
  if(bank&&this.air&&this.y<bank&&(stationZ<960||this.vy<=0)){this.y=bank;this.vy=Math.min(0,this.vy)}
  // Reserve headroom on the approach to a covered lane, not alongside it.
  if(this.coast&&stationZ>726&&stationZ<777&&this.air&&this.y<1.35&&this.vy>0){
   const clearance=stationZ<753?1.32:this.x>=-.95?.79:Infinity
   if(this.y>=clearance){this.vy=0;this.lift=0}
  }
  this.roof=surfaceY
  if(this.grind){
   const g=this.grind,f=clamp((this.z-g.z+2)/6,0,1)
   if(g.style&&this.z>=g.z&&this.z<=g.z+g.len){
    g.held+=dt
    if(g.held>=.2&&!g.done.has(g.style)){
     g.done.add(g.style)
     this.pending.push([railNames[g.style],g.style==='nose'?320:g.style==='fifty'?200:160])
     this.say(railNames[g.style],'',.42)
    }
   }
   if(g.port){
    g.h=this.route.lineHeight(this.z)
    if(stationZ>=1172&&g.name==='自动扶梯扶手'){
     this.pending.push([g.name,420]);g.name='海港滑线';this.say(g.name,'TRANSFER',.65)
    }
   }
   if(this.tour&&g.code==='E')g.h=tourLineHeight(this.tour.lines.lastPart,this.z)
   if(g.entry!=null){
    const goal=g.type==='wall'?1.38:g.h??.78
    const dy=smooth(this.y,goal,22)-this.y
    this.y+=g.port?clamp(goal-this.y,-10*dt,10*dt):(g.sideCatch||g.type==='wall')?clamp(dy,-7*dt,7*dt):dy
   }
   else this.y=g.type==='wall'?f*1.38:.78*clamp((this.z-g.z+2)/2,0,1)
   if(this.z>g.z+g.len+(g.stair||this.tour?0:this.v*.17)){
    this.grind=null;this.settle();this.award(g.name,g.base*.65,'Sketchy',true);this.launch('jump',g.port?-2.6:1);this.fromRail=g.z;this.fromWall=g.type==='wall'
   }
  }else if(!this.air){
   let h=this.coast||this.tour?surfaceY:ramp(this.z,this.x,this.spots)
   if(!bank&&this.y>h+.15)this.launch('jump',this.coast||this.tour?0:this.y>h+.15?3:0)
   else this.y=h
  }
  if(this.air){
   const a=this.action;a.t+=dt
   this.vy-=14*dt;this.y+=this.vy*dt
   if(this.y<=surfaceY&&this.vy<=0){
    const transfer=surfaceY===3.5&&this.leap
    const awning=surfaceY===2.85&&this.toAwning
    this.toAwning=false
    this.leap=false
    const landing=landingDynamics(this.turn,this.vy,this.v)
    this.impact=this.land=landing.impact
    this.recovery=this.recoveryDuration=landing.recovery
    this.landingLoss=lineLandingLoss(landing.loss,this.line.count)*(this.tour?.bite??1);this.v*=1-this.landingLoss
    this.y=surfaceY;this.vy=0;this.air=false
    const crossed=this.crossWall*this.x<-.4
    this.crossWall=0
    const partial=a.type!=='jump'&&a.type!=='grab'&&a.t<a.duration*.8
    this.settle()
    if(partial)this.say('平稳落地','',.46)
    else if(crossed&&['grab','flip','heel','jump'].includes(a.type)){
     this.award(a.type==='grab'?'跨壁抓板':a.type==='jump'?'跨壁飞跃':'跨壁翻板',a.type==='jump'?340:590,'Perfect',true)
    }
    else if(a.q){
     this.award(a.q.name,a.q.base,a.q.grade,true)
     if(a.q.len&&a.type!=='jump')this.award(free[a.type],a.type==='tre'?560:230,'Clean')
    }
    else if(!a.caught&&this.v>=3)this.award(a.type==='spin'&&Math.abs(a.turns)===1?'转体 360°':a.type==='grab'&&a.direction?'侧抓板':free[a.type],a.type==='jump'?75:a.type==='tre'?560:a.type==='spin'?380:230,a.t<a.duration?'Sketchy':'Clean')
    if(riding){this.onCarriage=carriage;this.v=Math.max(this.v,rideTrain.speed);this.award(this.departed!=null&&(this.departed<3)!==(carriage<3)?'跨列车飞跃':this.departed!=null&&carriage!==this.departed?'跨车厢飞跃':'列车冲浪',900,'Perfect',true)}
    if(supported)this.award(fixture.name,580,'Clean')
    this.departed=null
    if(awning)this.award('雨棚落板',690,'Perfect',true)
    if(transfer){this.award('跨层飞跃',820,'Perfect',true);this.v=Math.min(this.speedCeiling(),this.v+2.6)}
    this.action=null
   }
  }
  if(this.onCarriage!=null&&this.air)this.onCarriage=null
  if(!this.grind){
   const offset=this.coast?surface.gap:0
   const side=this.coast?surface.branch:surface.main
   const clearance=.15+.24*this.skid
   const lo=(surface.joined?-surface.main-offset:-side)+clearance
   const hi=(surface.joined?Math.max(surface.main,surface.gap+surface.branch)-offset:side)-clearance
   if(this.x<lo||this.x>hi){
    const away=this.x<lo?1:-1
    // Remove only the incoming normal component. No spring impulse back into traffic.
    this.x=clamp(this.x,lo+.001,hi-.001)
    const fresh=!this.scrape,hard=Math.abs(this.vx)>4.2
    const guarded=fresh&&hard&&this.absorbShield('路肩')
    if(fresh&&!guarded){this.v*=hard?Math.max(.72,.96*Math.cos(this.turn)):.985;if(hard)this.mistake('路肩')}
    if(away*this.turn<0){this.turn=0;this.vx=0}
    this.scrape=guarded?.12:.32
   }
   if(!this.coast)for(const c of this.cars){
    if(this.carJump===c&&this.air&&this.vy>0)continue
    const ahead=c.z-this.z
    // Widen the clearance envelope over the approach, instead of a lateral jump at the bumper.
    if(ahead>2.12&&ahead<9&&this.y<1.61&&this.v>0){
     const u=(9-ahead)/6.88
     const clearance=1.37*u*u*(3-2*u)
     const away=Math.sign(this.x-c.x)||-Math.sign(c.x)
     const pass=c.x+away*1.37
     const side=pass<lo+.1||pass>hi-.1?-away:away
     if(Math.abs(this.x-c.x)<clearance)this.x=c.x+side*clearance
    }
    const dx=Math.abs(c.x-this.x)
    if(Math.abs(c.z-this.z)<2.12&&dx<1.37&&this.y<1.61){
     // Prefer the nearer gap if it leaves enough room beside the curb.
     let side=Math.sign(this.x-c.x)||-Math.sign(c.x)
     const pass=c.x+side*1.37
     if(pass<lo+.1||pass>hi-.1)side=-side
     this.x=clamp(c.x+side*1.37,lo+.05,hi-.05)
     if(side*this.turn<0){this.turn=0;this.vx=0}
     const guarded=!this.scrape&&this.absorbShield('车辆')
     if(!this.scrape&&!guarded){this.v*=.86;if(dx<1.17)this.mistake('车辆')}
     this.scrape=guarded?.12:.38
    }
    if(old<c.z&&this.z>=c.z&&dx>=1.37&&dx<1.72&&this.y<1)this.award('贴身掠过',160,'Clean')
   }
  }
 }
}
