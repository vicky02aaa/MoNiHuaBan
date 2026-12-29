import {tourLinePair,tourIsRail,tourLineX} from './lines.js'

import {clamp,mixSeed,smoothTour} from '../math.js'

// Metres measured along the road. Each region is eight 80 m streaming cells.
// The downhill grade returns to the same value and heading at each seam.
export const tourLength=640
export const tourRegions=[
 // slug, display name, theme, surface, drop (m), bend, skyline, track, edge, landmark
 ['summit','霜冠之巅','高山','snow',176,.72,0x8ba9c9,0x8ca8bf,0xff663a,'冰川拱门'],
 ['resort','白桦雪场','高山','ice',114,.58,0x91b4bd,0x81b7ce,0xe63b5a,'缆车总站'],
 ['ridge','风眼云脊','高山','stone',158,1,0x9ba7c5,0x646880,0xffac48,'山巅风电场'],
 ['forest','松林溪谷','高山','wood',96,.82,0x378677,0x916c55,0xffb35d,'树冠栈道'],
 ['falls','虹瀑峡谷','高山','wet',128,.74,0x457787,0x496077,0x64fbdc,'飞瀑吊桥'],
 ['mesa','赤岩风廊','峡湾','sand',84,.78,0xca7653,0xb88660,0xffca60,'石拱天窗'],
 ['pass','云岭九弯','峡湾','asphalt',136,1.05,0x637b95,0x495367,0xff7644,'山腰画廊'],
 ['blossom','樱坂春日','峡湾','stone',81,.56,0xe39ea5,0x826d78,0xe23751,'千樱鸟居'],
 ['arches','钟楼旧城','峡湾','stone',72,.61,0xc48d69,0x89746a,0x308fad,'钟楼石拱门'],
 ['park','回声碗池','峡湾','concrete',68,.43,0x46a8ac,0x788698,0x68f6bd,'涂鸦碗池'],
 ['avenue','金曜大道','都市','asphalt',68,.44,0x637d9e,0x54586a,0xffcb39,'空中连廊'],
 ['towers','天际飞廊','都市','glass',115,.6,0x648ad1,0x56699d,0x39e1ff,'双塔穹顶'],
 ['market','星灯夜市','都市','wood',64,.5,0x7b457e,0x654b6b,0xff627b,'花灯里'],
 ['rain','骤雨新城','都市','wet',72,.63,0x425a89,0x344566,0x4ebcff,'电波塔'],
 ['flyover','环线立交','都市','asphalt',91,.69,0x6a7997,0x55576a,0xffb444,'环形匝道'],
 ['site','高架工地','工业','metal',88,.5,0xc58145,0x636578,0xffac24,'塔吊阵列'],
 ['mill','熔炉腹地','工业','metal',72,.48,0x855457,0x584752,0xff6733,'高炉管网'],
 ['rail','西湾编组站','工业','metal',64,.31,0x607087,0x6c676b,0xf9d240,'跨线信号桥'],
 ['metro','深城快线','工业','concrete',58,.41,0x356878,0x515974,0x3bdadc,'星环站台'],
 ['dam','断云水坝','工业','concrete',176,.65,0x538b9c,0x798293,0xffaf40,'泄洪闸口'],
 ['beach','椰影海岸','海湾','asphalt',70,.72,0x6fc7c9,0x66697d,0x00c9ad,'岬角灯塔'],
 ['port','潮汐货港','海湾','metal',58,.44,0x547da0,0x59617b,0xff8034,'龙门吊'],
 ['span','长鲸跨海桥','海湾','asphalt',80,.41,0x577bb5,0x4a566e,0xff5360,'双索桥塔'],
 ['reef','鲸落隧道','海湾','glass',94,.52,0x14577d,0x355673,0x43ffdc,'海底观景舱'],
 ['fair','星轮乐园','海湾','wood',91,.84,0x694f99,0x665981,0xfe749d,'星轮摩天轮']
].map(([id,name,chapter,material,drop,bend,tint,paving,edge,landmark],index)=>
 Object.freeze({id,name,chapter,material,drop,bend,tint,paving,edge,landmark,index,start:index*tourLength}))
export const tourLap=tourLength*tourRegions.length
export const tourWidth=7.2
const tourHeights=[0]
for(const region of tourRegions)tourHeights.push(tourHeights.at(-1)-region.drop)

export function makeTourRoute(seed){
 const sector=z=>Math.floor(z/tourLength)
 const regionIndex=n=>(n%tourRegions.length+tourRegions.length)%tourRegions.length
 const regionAt=z=>tourRegions[regionIndex(sector(z))]
 // Two continuous splines share identical value and tangent at all joins.
 // Hashing the sector, not the number of frames, makes direct starts repeatable.
 const cache=new Map()
 function path(n){
  if(cache.has(n))return cache.get(n)
  const i=regionIndex(n),area=tourRegions[i],h=mixSeed(seed,n+2111)
  const top=Math.floor(n/tourRegions.length)*tourHeights.at(-1)+tourHeights[i]
  const path={n,start:n*tourLength,area,top,h,
   swing:(h&1?1:-1)*area.bend*(17+(h>>>4)%10),
   waves:area.id==='pass'?4:2+(h>>>12)%2,
   ripple:1.2+((h>>>16)%23)/10,
   crest:3+(h>>>24)%4}
  if(cache.size>=6)cache.delete(cache.keys().next().value)
  cache.set(n,path)
  return path
 }
 function linesAt(z){
  const p=path(sector(z))
  return p.lines??=tourLinePair(p.area,p.n,seed)
 }
 function section(n){
  const z=n*80
  const spots=linesAt(z).flatMap(l=>l.parts.filter(r=>tourIsRail(r)&&r.z>=z&&r.z<z+80))
  return {spots,cars:[],area:regionAt(z).index}
 }
 function road(z){
  const p=path(sector(z)),t=(z-p.start)/tourLength
  // Smooth steep drops, a recovery shelf, then another descent. Equal end
  // gradients also keep direct practice starts identical to a through run.
  const a=t*Math.PI*2
  const descent=t-Math.sin(a*2)/(4*Math.PI)
  const flare=p.area.id==='dam'||p.area.id==='summit'?11:3.4
  return p.top-64*t-(p.area.drop-64)*descent
   +flare*Math.sin(a*2)**2+p.ripple*Math.sin(p.crest*a*.5)**2
 }
 function axis(z){
  const p=path(sector(z)),a=(z-p.start)*Math.PI*2/tourLength
  // Out-and-back bends have no lateral drift even at 1,000 km.
  return (1-Math.exp(-12*Math.sin(a*.5)**2))*p.swing*(1-Math.cos(p.waves*a))*.64
   +p.swing*.36*Math.sin(a)*(1-Math.cos(2*a))
 }
 function heading(s){return Math.atan((axis(s+.25)-axis(s-.25))*2)}
 function curvature(s){return heading(s+.5)-heading(s-.5)}
 function map(s,x=0){
  const angle=heading(s)
  return {x:axis(s)+x*Math.cos(angle),z:-s+x*Math.sin(angle),angle}
 }
 function light(z){
  const p=path(sector(z)),t=(z-p.start)/tourLength
  const hour=i=>[0,0,.14,0,.25,.45,.22,0,.4,.18,.35,.65,1,.94,.65,.38,.82,.42,.9,.32,0,.38,.7,.92,1][regionIndex(i)]
  const value=hour(p.n)+(hour(p.n+1)-hour(p.n))*smoothTour((t-.54)/.46)
  return {dusk:smoothTour(value*1.75),night:smoothTour((value-.55)/.45)}
 }
 function weather(z){
  const p=path(sector(z)),u=z-p.start,blend=smoothTour(Math.min(u,640-u)/70)
  const tunnel=['metro','reef'].includes(p.area.id)&&u>18&&u<618
  return {rain:(p.area.id==='rain'?1:p.area.id==='falls'?.48:0)*blend,tunnel,snow:p.area.material==='snow'||p.area.material==='ice'?blend:0}
 }
 const zero=()=>0,empty=()=>[],pavement=Object.freeze({main:tourWidth,gap:0,branch:0,joined:false,rise:0})
 return {tour:true,seed,path,regionAt,expansion:regionAt,map,height:road,road,floor:road,curvature,light,weather,
  metric:(z,x)=>1/Math.cos(heading(z))-x*curvature(z),
  label:z=>regionAt(z).name,landmark:z=>weather(z).tunnel?'tunnel':regionAt(z).landmark,
  center:zero,fork:zero,park:zero,roof:zero,wallLinks:empty,street:empty,pavement:()=>pavement,
  linesAt,section,railX:tourLineX}
}
