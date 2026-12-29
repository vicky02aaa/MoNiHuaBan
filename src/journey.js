import {tourRegions} from './tour/route.js'
// Local-only career. Never writes legacy key bindings or score records.
export const journeyKey='shiomi.journey.v1'
export const journeyStyles=Object.freeze([
 {id:'classic',name:'樱海原色',level:1,deck:null,wheel:null,hue:null,swatch:'#e88db6'},
 {id:'mint',name:'潮汐薄荷',level:2,deck:0x38bda9,wheel:0x9af5dc,hue:.44,swatch:'#38bda9'},
 {id:'sunset',name:'落日琥珀',level:3,deck:0xf2a84c,wheel:0xffd899,hue:.09,swatch:'#f2a84c'},
 {id:'night',name:'暮夜星光',level:5,deck:0x7058d8,wheel:0xc9aaff,hue:.75,swatch:'#7058d8'}
])
const contracts={free:[['distance','旅途初章',100,100],['tricks','街头技艺',6,80],['branch','支路寻迹',180,90],['chain','极限连线',3,90],['distance','海风长旅',500,110]],escape:[['distance','逃亡初章',100,100],['avoid','灵活闪避',4,80],['time','疾驰生存',45,90],['event','危机挑战',1,100],['chain','极限连线',3,100]]}
const metrics=['distance','tricks','branch','avoid','time','event']
const bounded=(n,max=1e9)=>Number.isFinite(n)?Math.max(0,Math.min(max,n)):0
export const journeyLevel=xp=>1+Math.floor(bounded(xp)/100)
function cleanCareer(raw){
 const p={version:1,xp:bounded(raw?.xp),completed:Math.floor(bounded(raw?.completed,1e6)),stats:Object.fromEntries(metrics.map(k=>[k,bounded(raw?.stats?.[k])])),bestLine:Math.floor(bounded(raw?.bestLine,99)),tasks:{},style:'classic'}
 for(const mode of ['free','escape']){const index=Math.floor(bounded(raw?.tasks?.[mode]?.index,1e6)),spec=contracts[mode][index%contracts[mode].length];p.tasks[mode]={index,progress:bounded(raw?.tasks?.[mode]?.progress,spec[2])}}
 // One byte per district keeps exploration bounded even after many laps.
 // Bits: visit, two lines, slalom, two incidents. Earlier v1 saves start empty.
 p.atlas=tourRegions.map(({index})=>{
  const flags=raw?.atlas?.[index]
  return Number.isInteger(flags)&&flags>=0&&flags<64?flags:0
 })
 if(journeyStyles.some(s=>s.id===raw?.style&&s.level<=journeyLevel(p.xp)))p.style=raw.style
 return p
}
const snapshot=g=>({distance:bounded(g.distance),tricks:bounded(g.journeyTricks),avoid:bounded(g.avoided),time:bounded(g.time),event:bounded(g.challengeWins)+bounded(g.crisisWins),chain:bounded(g.line?.best,99)})
export function createJourney(storage){
 let raw;try{raw=JSON.parse(storage?.getItem(journeyKey)||'null')}catch{}
 const profile=cleanCareer(raw);let previous=null,dirty=false,toast=null
 const modeFor=g=>g.mode==='escape'?'escape':'free'
 function mission(mode){mode=mode==='escape'?'escape':'free';const t=profile.tasks[mode],spec=contracts[mode][t.index%contracts[mode].length];return {kind:spec[0],name:spec[1],goal:spec[2],reward:spec[3],progress:t.progress,index:t.index}}
 function begin(g){previous=snapshot(g);toast=null}
 function observe(g,eligible=true){
  const now=snapshot(g),old=previous;previous=now;if(!old||!eligible||!g.started||g.paused||g.menuOpen)return false
  if(now.distance<old.distance||now.time<old.time)return false
  const delta=Object.fromEntries(metrics.map(k=>[k,k==='branch'?g.coast||g.tour?.onLine?Math.max(0,now.distance-old.distance):0:Math.max(0,now[k]-old[k])]))
  if(g.tour){
   const {lines,stage,slalom}=g.tour
   const stamp=(index,mask)=>{
    const old=profile.atlas[index]
    if((old&mask)!==mask){profile.atlas[index]=old|mask;dirty=true}
   }
   if(g.z-g.tour.origin>1)stamp(g.route.regionAt(g.z).index,1)
   if(lines.finished>=0)stamp(Math.floor(lines.finished/2)%tourRegions.length,2<<(lines.finished%2))
   if(slalom.last>=0)stamp(Math.floor(slalom.last/4)%tourRegions.length,8)
   if(stage.active?.settled&&stage.outcome?.won)stamp(Math.floor(stage.active.id/4)%tourRegions.length,16<<stage.active.spec.index)
  }
  const before=profile.stats.distance;for(const k of metrics)profile.stats[k]=bounded(profile.stats[k]+delta[k]);profile.bestLine=Math.max(profile.bestLine,now.chain)
  profile.xp=bounded(profile.xp+5*(Math.floor(profile.stats.distance/100)-Math.floor(before/100)))
  const mode=modeFor(g),m=mission(mode),task=profile.tasks[mode]
  const gain=delta[m.kind]||0
  const next=Math.min(m.goal,m.kind==='chain'?Math.max(task.progress,bounded(g.line?.count,99)):task.progress+gain);if(next!==task.progress||Object.values(delta).some(v=>v>0)||now.chain>old.chain)dirty=true
  task.progress=next
  if(next>=m.goal){profile.completed++;profile.xp=bounded(profile.xp+m.reward);task.index++;task.progress=0;toast={name:m.name,reward:m.reward,time:g.time};dirty=true;return true}
  return false
 }
 function save(){if(!dirty)return true;try{if(!storage)return false;storage.setItem(journeyKey,JSON.stringify(profile));dirty=false;return true}catch{return false}}
 function select(id){const style=journeyStyles.find(s=>s.id===id);if(!style||style.level>journeyLevel(profile.xp))return false;profile.style=id;dirty=true;save();return true}
 function achievements(){return [{name:'初见樱海',goal:100,progress:profile.stats.distance},{name:'街头达人',goal:30,progress:profile.stats.tricks},{name:'无尽旅人',goal:5000,progress:profile.stats.distance},{name:'极限连线',goal:4,progress:profile.bestLine},{name:'危机猎手',goal:5,progress:profile.stats.event}]}
 return {profile,begin,observe,mission,save,select,achievements,get level(){return journeyLevel(profile.xp)},get style(){return journeyStyles.find(s=>s.id===profile.style)},get toast(){return toast}}
}
