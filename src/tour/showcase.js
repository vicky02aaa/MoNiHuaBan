import {tourSlalomTarget} from './slalom.js'

// The spectator file uses the same press/release actions and 120 Hz loop as
// the player. It has no write access to rider motion, scores or level state.
export function tourDemoStep(g){
 if(g.paused||g.pursuit?.caught||!g.tour)return
 const hold=(key,on)=>{if(on&&!g.keys.has(key))g.press(key);else if(!on&&g.keys.has(key))g.release(key)}
 const tap=key=>{g.press(key);g.release(key)}
 hold('w',true);hold('g',true)
 const {z,tour:s}=g,[first,last]=g.route.linesAt(z)
 const line=z<first.end?first:z>=last.start-84&&z<last.end?last:null
 const race=s.slalom.race
 const crossing=race&&!race.done&&race.id===Math.floor(z/640)*4+1
 const ice=s.material==='ice'
 const anticipation=ice?.153:.103
 const steer=x=>{
  const dx=x-g.x-g.vx*anticipation
  hold('a',dx<-.09);hold('d',dx>.09)
 }
 const p=s.lines.ride||g.grind
 if(p&&p.type!=='lip'&&p.code!=='U'&&p.z+p.len-z<1.6)tap(' ')
 if(g.air&&g.vy>2.9&&g.action?.type==='jump'&&g.action.t<.016&&g.v>9){
  const trick=['j','e','k','q'][Math.floor(z/32)%4]
  tap(trick)
 }
 let duck=false
 const complete=line&&s.lines.finished===line.id
 if(line&&!(crossing&&line===last)&&!complete){
  if(z<line.start)steer(line.x)
  else{hold('a',false);hold('d',false)}
 }else if(crossing){
  const step=g.v*anticipation/g.route.metric(z,g.x)
  steer(tourSlalomTarget(race,z+step*1.6))
 }else if(z<last.start){
  steer(last.x)
 }else{
  const incident=s.stage.active
  const o=incident?.gates.find(gate=>!gate.hit&&!gate.resolved)
  const gap=o?o.z-z:Infinity
  if(o&&gap<89){
   const shortExit=o===incident.gates[0]&&o.homeZ-last.end<30
   const bounce=o===incident.gates[1]&&['thermal','spring'].includes(incident.spec.field)
   const slalomVehicle=o.kind==='deck'&&o.spec.motion==='sweep'
   const avoid=shortExit||bounce||slalomVehicle||['side','wind','slow','ice'].includes(o.kind)
   const x=avoid?last.side*3.73:o.x
   steer(x)
   const d=gap*g.route.metric(z,g.x)/Math.max(5,g.v)
   duck=!avoid&&(o.kind==='duck'&&d<.84||o.kind==='jump'&&d<1.21&&!g.air)
   if(!avoid&&!g.air&&((o.kind==='jump'&&d<=.46&&d>.31)||
     (o.kind==='deck'&&s.deckImpulse(g,o)>0)))tap(' ')
  }else if(z%640>590)steer(g.route.linesAt(z+64)[0].x)
  else steer(last.side*3.73)
 }
 hold('c',duck)
}
