from pathlib import Path
def read(f):return Path(f).read_text(encoding='utf-8')
def write(f,s):Path(f).write_text(s,encoding='utf-8')
def patch(f,pairs):
 s=read(f)
 for a,b in pairs:
  if a not in s:raise ValueError(f+' missing '+a[:100])
  s=s.replace(a,b,1)
 write(f,s)
patch('src/ride.js',[
("export function makeObstacles(route,block){","""// Standard retains the verified v8.3 handling. Difficulty only changes the
// escape challenge, never steering sensitivity, board physics, or snap controls.
export const difficultyProfiles=Object.freeze({
 relaxed:Object.freeze({name:'休闲',speed:11,cap:21,pursuer:13.5,warning:5,maxObstacles:2,spacing:46,offset:22,description:'稀疏障碍 · 轻松追逐',rules:'常规路段最多2个障碍，连续设施间隔至少46米，普通巡航上限76 km/h。第一次失误后5秒内再次失误才被抓。'}),
 standard:Object.freeze({name:'进阶',speed:13.5,cap:24,pursuer:16.05,warning:8,maxObstacles:3,spacing:30,offset:22,description:'均衡节奏 · 原版手感',rules:'常规路段最多3个障碍，连续设施间隔至少30米，普通巡航上限86 km/h。第一次失误后8秒内再次失误才被抓。'}),
 extreme:Object.freeze({name:'极限',speed:16,cap:27,pursuer:19,warning:12,maxObstacles:4,spacing:30,offset:16,description:'高速连障 · 紧张追逐',rules:'常规路段最多4个障碍，普通巡航上限97 km/h，追兵更快。第一次失误后12秒内再次失误才被抓。'})
})
export function normalizeDifficulty(id){return Object.hasOwn(difficultyProfiles,id)?id:'standard'}
export function makeObstacles(route,block,difficulty='standard'){
 const id=normalizeDifficulty(difficulty),profile=difficultyProfiles[id]"""),
(" if(block===0)return [shape('jump',33,0,1),shape('duck',54,1,1),shape('side',75,2,1)]",""" if(block===0)return [shape('jump',33,0,1),shape('duck',54,1,1),shape('side',75,2,1)]
 // Relaxed runs have regular breathing sections; keep the fixed marine
 // sequences and opening tutorial intact for every difficulty.
 if(id==='relaxed'&&block%3===2)return []"""),
("for(let z=base+22+seed%7;z<base+144&&out.length<3;z+=4)","for(let z=base+profile.offset+seed%7;z<base+144&&out.length<profile.maxObstacles;z+=4)"),
("z-out.at(-1).z<30","z-out.at(-1).z<profile.spacing"),
("kind=order[i],choices=forms[kind]","kind=order[i%order.length],choices=forms[kind]"),
("export function makePickups(route,block){","export function makePickups(route,block,difficulty='standard'){"),
("if(makeObstacles(route,block).some","if(makeObstacles(route,block,difficulty).some"),
("export function makeBoostPads(route,block){","export function makeBoostPads(route,block,difficulty='standard'){"),
(".flatMap(b=>makeObstacles(route,b))",".flatMap(b=>makeObstacles(route,b,difficulty))"),
("constructor(seed=(Math.random()*4294967296)>>>0,mode='free'){","constructor(seed=(Math.random()*4294967296)>>>0,mode='free',difficulty='standard'){\n  this.difficulty=mode==='escape'?normalizeDifficulty(difficulty):'standard';this.difficultyProfile=difficultyProfiles[this.difficulty]"),
("this.started=true;this.v=13.5;this.pickupStream()","this.started=true;this.v=this.difficultyProfile.speed;this.pickupStream()"),
("makePickups(this.route,block)","makePickups(this.route,block,this.difficulty)"),
("makeBoostPads(this.route,block)","makeBoostPads(this.route,block,this.difficulty)"),
("makeObstacles(this.route,block)","makeObstacles(this.route,block,this.difficulty)"),
("new Ride(undefined,k==='m'?(this.mode==='escape'?'free':'escape'):this.mode)","new Ride(undefined,k==='m'?(this.mode==='escape'?'free':'escape'):this.mode,this.difficulty)"),
("this.items.buff.wind>0?27:24,this.v","this.items.buff.wind>0?27:this.difficultyProfile.cap,this.v"),
("const target=16.05+.06*this.v","const target=this.difficultyProfile.pursuer+.06*this.v"),
("p.strikes=1;p.warning=8;","p.strikes=1;p.warning=this.difficultyProfile.warning;"),
("this.say('追兵逼近 · 8秒内再失误将被抓','BRAKE',1.3)","this.say('追兵逼近 · '+this.difficultyProfile.warning+'秒内再失误将被抓','BRAKE',1.3)")
])
patch('src/menu.js',[
("import {Ride} from './ride.js'","import {Ride,difficultyProfiles} from './ride.js'"),
("<em>开始逃亡 →</em>","<em>选择难度 →</em>"),
("  }else if(panel==='practice'){","""  }else if(panel==='difficulty'){
   content.innerHTML='<header class="menu-heading"><h1>选择逃亡难度</h1><p>两次连续失误才会被抓；每档成绩独立统计。技能与自由操控不变。</p></header><div class="mode-grid difficulty-grid">'+Object.entries(difficultyProfiles).map(([id,p],i)=>'<button class="difficulty-card '+id+'" data-menu="difficulty:'+id+'"><span class="difficulty-level">'+['轻松','均衡','挑战'][i]+'</span><strong>'+p.name+'</strong><span>'+p.description+'</span><p>'+p.rules+'</p><em>开始滑行 →</em></button>').join('')+'</div><div class="menu-footer">'+button('home','返回玩法选择')+'</div>'
  }else if(panel==='practice'){"""),
("if(id==='escape'||id==='free'||id.startsWith('route:')){panel=null;render();onStart(id);return}","""if(id==='escape'){show('difficulty');return}
  if(id==='free'||id.startsWith('route:')||id.startsWith('difficulty:')){panel=null;render();onStart(id.startsWith('difficulty:')?'escape:'+id.slice(11):id);return}"""),
("else if(panel==='practice')show('home')","else if(panel==='practice'||panel==='difficulty')show('home')")
])
patch('src/main.js',[
("const recordKey=()=>game.mode==='escape'?'shiomi.escape.best':'shiomi.endless.best'","const recordKey=()=>game.mode==='escape'?'shiomi.escape.best'+(game.difficulty==='standard'?'':'.'+game.difficulty):'shiomi.endless.best'"),
("Object.assign(game,practiceMode?newPractice(practiceMode):new Ride(undefined,id))","const [mode,difficulty]=id.split(':')\n Object.assign(game,practiceMode?newPractice(practiceMode):new Ride(undefined,mode,difficulty))"),
("if(demo&&k==='backspace'){Object.assign(game,new Ride(3101,game.mode));return}","if(demo&&k==='backspace'){Object.assign(game,new Ride(3101,game.mode,game.difficulty));return}"),
("game.press(k);if(k==='m')refreshScore()","game.press(k);if(k==='backspace')game.snapAssist=controls.assist;if(k==='m')refreshScore()")
])
patch('src/hud.js',[
("p.strikes?'危险 · '+Math.ceil(p.warning)+'秒':'追捕中 · 安全'","p.strikes?'危险 · '+Math.ceil(p.warning)+'秒':'追捕中 · '+g.difficultyProfile.name")
])
patch('index.html',[
("</style>","""#game-menu .difficulty-card{display:flex;flex-direction:column;align-items:flex-start;text-align:left;min-height:255px;padding:22px;gap:10px;border-radius:12px;background:linear-gradient(155deg,#245449,#142234)}
#game-menu .difficulty-card.standard{background:linear-gradient(155deg,#655338,#142234)}#game-menu .difficulty-card.extreme{background:linear-gradient(155deg,#863b59,#142234)}
.difficulty-card strong{font-size:28px}.difficulty-card .difficulty-level{font-size:12px;letter-spacing:.1em;color:#b6f9dc}.difficulty-card p{font-size:14px;line-height:1.75;color:#d5e3ee;font-weight:500}.difficulty-card em{margin-top:auto;color:#9ef8e2;font-size:13px;font-style:normal}
@media(max-width:720px){#game-menu .difficulty-card{min-height:0;padding:16px}.difficulty-card strong{font-size:22px}}
</style>""")
])
for f in ['src/menu.js','index.html','src/hud.js','package.json','build.mjs']:
 write(f,read(f).replace('8.3','8.4'))
for f in Path('tests').glob('*.mjs'):
 write(f,read(f).replace('v8.3-','v8.4-'))
s=read('README.md').replace('**v8.3 · 障碍矩阵**','**v8.4 · 难度进阶**').replace('releases/tag/v8.3','releases/tag/v8.4').replace('[v8.3 Release]','[v8.4 Release]')
s=s.replace('## v8.3 障碍矩阵',"""## v8.4 难度进阶

进入极限逃亡后可自行选择三档难度，标准档继承 v8.3 的规则。

| 难度 | 常规障碍上限 | 普通巡航上限 | 连续失误窗口 |
| --- | --- | --- | --- |
| 休闲 | 2，至少 46 m 间距 | 76 km/h | 5 秒 |
| 进阶（原版） | 3，至少 30 m 间距 | 86 km/h | 8 秒 |
| 极限 | 4，至少 30 m 间距 | 97 km/h | 12 秒 |

速度按 m/s 设置，表格为四舍五入后的近似普通巡航上限，冲刺道具仍可达到更高速度。三档纪录独立保存，旧纪录保留在进阶档。固定开场教程、海底捷径及专项练习保留原版布局；地图无限延长，路线自由选择。两次连续失误才被捕，单纯距离接近不会结束游戏。

![难度选择](media/v8.4/difficulty.png)

## v8.3 障碍矩阵""")
write('README.md',s)
for n,entry in {'MEMORY.md':'v8.4 难度进阶：休闲、进阶、极限三档独立难度及记录。','决策点.md':'三档仅应用逃亡模式；原版为进阶档，保留技能与自由操控，固定教程与专项练习不变。','事实.md':'难度参数：11/13.5/16 m/s 初速，21/24/27 m/s 普通上限，5/8/12 秒连续失误窗口。','待办.md':'v8.4：完整回归及浏览器验收、发布；下一阶段按用户确认继续新地图。'}.items():
 with (Path('MEMORY')/n).open('a',encoding='utf8') as f:f.write('\n2026-12-28 '+entry+'\n')
