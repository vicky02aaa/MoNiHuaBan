// Single cut list for gameplay capture, subtitles and browser chapter links.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const watch=fs.readFileSync('watch.html','utf8')
const data=watch.match(/<script type="application\/json" id="cuts">([\s\S]+?)<\/script>/)
assert(data,'Missing cut list in watch.html')
const clips=JSON.parse(data[1])
const two=n=>String(n).padStart(2,'0')
const cueTime=s=>'00:'+two(Math.floor(s/60))+':'+two(s%60)+'.000'
let total=0
const cues=['WEBVTT\n']
const captions=[
 '按住 F 接杆，空格转上木廊','依次穿过三道金色光门','绕过滚石，冲破薄冰','从玻璃桥末端起跳，按住 F 接墙',
 '跃过碎桥板，借涌泉起飞','落上石阶滑台，到末端再起跳','贴上外墙，按空格蹬离墙面','升降台边起跳，转上玻璃桥',
 '落地后对准第一道金色光门','提早松开方向键，让滑板回正','跟住变道厢车，看提示起跳','从平车跃过轨枕，跳上机车',
 '让过前车，再跳上对向机车','从弯杆转向桥侧墙面','转板落地后，沿虚线切向光门','弧形杆末端起跳，留意蹦床'
]
assert.equal(clips.length,captions.length)
for(const [i,[id,offset,seconds,area,title,tip]] of clips.entries()){
 assert(/^[a-z]+$/.test(id)&&offset>=0&&offset<640&&Number.isInteger(seconds)&&seconds>0)
 assert(area&&title&&tip)
 const intro=total+2
 const cue=(a,b,line)=>cues.push(cueTime(a)+' --> '+cueTime(b)+' line:9%\n'+line+'\n')
 cue(total,intro,area+' · '+title)
 total+=seconds
 // Let the full coaching tip remain visible next to the player. Keep
 // subtitles short enough to read on a phone during a five-second cut.
 cue(intro,total,captions[i])
}
assert.equal(total,95)
module.exports={clips,script:clips.map(a=>a.slice(0,3)),seconds:total,subtitles:cues.join('\n')}
