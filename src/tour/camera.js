import {clamp,smoothTour} from '../math.js'

// Project the boom onto each rear road frame. Scale the longitudinal distance
// by the road metric, otherwise a tight bend silently zooms the character out.
export function tourCameraPose(g,aspect,spring){
 const {route:r,z,x,v,y,tour:s}=g
 const settings=g.display?.values
 const high=settings?.camera==='wide',low=settings?.camera==='close'
 const shake=settings?.shake==='off'?0:settings?.shake==='full'?1:.39
 const lens=settings?.fov??'natural'
 const speed=smoothTour(v/28)
 const dash=g.skill.active==='dash'?1:g.roadBoost.left>0?.72:s.boost>0?.55:0
 const gate=s.nextObstacle(g,65)
 const gap=gate?gate.z-z:99
 const threat=gate?smoothTour((61-gap)/32)*smoothTour((gap+gate.depth+5)/7):0
 const line=s.lines.current
 const nearing=line?smoothTour((z-line.start+39)/26)*smoothTour((line.end+19-z)/22)*smoothTour((1.95-Math.abs(line.x-x))/1.4):0
 const focus=Math.max(threat,nearing*.77,s.stage.intensity*.58)
 const bend=clamp((r.map(z+10+v*.44).angle-r.map(z).angle)*.63,-.215,.215)
 const takeoff=g.air?smoothTour((y-.15)/1.55):0
 const chase=g.pursuit&&!g.pursuit.respite?smoothTour((8-g.pursuit.nearest)/5):0
 const boom=spring('tourBoom',(high?5.48:low?3.95:4.85)-speed*.53+.47*dash+.44*focus+
  .39*takeoff+Math.max(0,1.56-aspect)*2.25+chase*1.52,12)
 const rear=z-boom/clamp(r.metric(z-2,x),.67,1.65)
 const sideBias=clamp((Math.abs(x)-3)/2.6,0,1)*Math.sign(x)
 const offset=g.grind?.type==='wall'?.76*sideBias:.29*sideBias
 const drift=g.skid*g.driftSide
 const orbit=clamp(g.turn*1.9+bend*1.7+.52*drift+offset,-1.55,1.55)
 const baseX=spring('tourLateral',x-orbit,17)
 let eyeX=clamp(baseX,-6.1,6.1)
 // A bypass stays in the gap between the tall scenery and moving traffic.
 if(Math.abs(x)<=4.27)eyeX=clamp(eyeX,-4.1,4.1)
 if(line&&z>line.start-3&&z<line.end+7&&Math.abs(x)>4.3){
  const against=line.parts.find(p=>p.code==='W'&&rear<p.z+p.len&&z>p.z-4)
  if(against)eyeX=against.side*Math.min(5.67,eyeX*against.side)
 }
 const eye=r.map(rear,eyeX),roadY=r.road(rear)
 const follow=spring('tourRise',y*(g.air?.82:1),22)
 const height=!g.started?1.38:(high?3.3:low?1.87:2.31)-speed*.38-.22*g.skid-.15*g.duck+
  focus*(high?1.04:low?.96:1.43)+takeoff*.43+.24*chase
 // Keep the line of sight above a crest without an abrupt kick at the lip.
 // At close range account for the rider's silhouette as well as the road.
 let crest=0
 if(gate&&gap>1){
  const target=r.road(gate.z)+Math.min(gate.h,1.36)
  for(let i=1;i<=8;i++){
   const u=i/10,sample=rear+(gate.z-rear)*u
   const floor=r.road(sample)+.19
   crest=Math.max(crest,(floor-target*u)/(1-u)-roadY-height-follow)
  }
 }
 const lift=spring('tourLift',height+clamp(crest,0,1.5)*threat,15)
 const landing=shake*clamp(g.land/.27,0,1)
 const pressure=shake*(s.bump*1.4+s.stage.impact*.63+s.near*.28)
 const jitter=pressure*.046*Math.sin(g.time*53)
 const cap=r.weather(z).tunnel?6.04:6.87
 eye.y=roadY+clamp(lift+follow-.21*landing+jitter,.9,cap)
 const aim=r.map(z+.36,clamp(x+.22*g.turn+.56*bend,-6.86,6.86))
 aim.y=r.road(z+.36)+(g.started?1.11:1.33)+.28*y+.65*follow-.11*g.duck-.06*g.skid+.105*focus+
  clamp(g.vy*.012,-.1,.14)-.045*landing
 const roll=shake*clamp(-g.lean*.18-bend*.36-drift*.16+s.passSide*s.near*.065,-.2,.2)
 const fixed=lens==='fixed'
 const fov=fixed?61:54.4+speed*(lens==='sport'?17:11)+dash*5+g.skid*2.7+takeoff*1.6+s.near*5
 const bank=spring('tourRoll',roll,13)+jitter*.22,zoom=spring('tourLens',fov,12)
 return {eye,aim,roll:shake?bank:0,fov:fixed?61:zoom,rear,eyeX,focus}
}
