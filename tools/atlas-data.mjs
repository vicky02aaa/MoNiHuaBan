// The public atlas is a static page. Keep its measurements and names aligned
// with the same seed, terrain and interaction tables used by the game.
import {tourRegions,tourLength,tourLap,makeTourRoute} from '../src/tour/route.js'
import {tourFeatures} from '../src/tour/obstacles.js'
import {tourLineBook} from '../src/tour/lines.js'
import {tourIncidents} from '../src/tour/incidents.js'
import assert from 'node:assert/strict'

const surfaces={asphalt:'沥青',stone:'石板',concrete:'混凝土',wood:'木板',metal:'金属',ice:'冰面',
 wet:'湿路',snow:'雪面',glass:'玻璃',sand:'沙地'}
const advice={
 summit:'沿薄荷色箭头冲上起跳坡，按住 F 接杆。到金色箭头处按空格，跳向木廊。',
 resort:'冰面上提早松开方向键。看准吊椅摆动的空隙，按住 C 压低身体穿过去。',
 ridge:'留意山口的侧风，提前向上风侧挪一点。测风翼横扫时按住 C 低头通过。',
 forest:'滚木会迎面而来，提前对准路面再跳。躲过低垂的松枝后，木板屏障可以直接冲破。',
 falls:'先跳过翘起的碎桥板，再让涌泉托着滑板起飞。落在苔藓上时用短按修正方向。',
 mesa:'绕开突然落下的岩柱，避开减速的流沙。钻进石拱时按住 C 通过垂石下方。',
 pass:'在入弯前对准车道，等提示起跳落到山道巴士上。遇到限高杆时压低身体。',
 blossom:'沿花街的长杆滑到出口，跳向外墙。经过骑行客时稳住方向，给对方留出空间。',
 arches:'看准钟摆的节奏压身通过，绕过横移的货车。落在遮阳棚上还能再弹起一次。',
 park:'借抬升的滑台换到高处，绕开旋转的跳箱。顺着弧面冲出去，腾空再做翻板。',
 avenue:'轿车会从路边滑出，看见提示再跳上车顶。路上的纸箱堆能直接冲破。',
 towers:'落上升降台等它托高滑板，在台边跳向玻璃桥。小心突然伸出的检修梯。',
 market:'翻倒的果篮要跳过，灯会招牌要低头。看见迎面的外卖车，尽早留出一侧通路。',
 rain:'积水边缘提早收住转向，给湿路上的滑板留出回正距离。避开深水洼能保住速度。',
 flyover:'跟住变道厢车，等提示出现再跳上车顶。运车板放下时可以顺坡冲上高处。',
 site:'盯住钢梁下缘，按住 C 压身通过。踩上升降台后看准高度，再起跳换到下一层。',
 mill:'看准冲床落下的时机压身通过，提前绕开工业风扇。顺着传送带滑能获得一次提速。',
 rail:'从货运平车起跳越过轨枕，再对准机车，看到提示就跳上车顶。也可以走侧线。',
 metro:'看到卷帘门下降就压低身体。检修车可以跃过，站台闸片可以直接冲破。',
 dam:'跳过抬起的栅格，再低头穿过活塞。绕开横移的水压墙，借泄洪急流加速。',
 beach:'留意横滑的冲浪板，提前起跳。在沙丘的坡顶收住转向，腾空后再做动作。',
 port:'先越过滚来的油桶，再压身避开悬吊的货柜。对准运输货车可以借车顶换线。',
 span:'伸缩缝张开时起跳，遇到垂下的拉索就压身。迎着侧风微调，防止被推到桥边。',
 reef:'跳过舱底阀门，压身穿过气密舱门。沿气泡推进器加速，跟随虚线换向穿门。',
 fair:'看准钟摆座舱的高度再压身。借蹦床起飞，腾空按 E 做一次转板翻。'
}
const route=makeTourRoute(3101)
export const areas=tourRegions.map(({id,name,chapter,material,start,drop,landmark},index)=>{
 const row={id,name,chapter,landmark,start,drop,surface:surfaces[material],advice:advice[id],
  lines:tourLineBook[id].map(([title])=>title),
  fixtures:tourFeatures[id].map(f=>f.label),events:tourIncidents[id].map(e=>e.name)}
 assert(row.advice&&row.surface)
 assert.equal(row.start,index*tourLength)
 assert.equal(row.drop,route.road(start)-route.road(start+tourLength))
 return row
})
// One relative altitude sample per 20 m. The two axes scale independently.
const elevation=Array.from({length:tourLap/20+1},(_,i)=>Math.round(-route.road(i*20)))
const data='{"length":'+tourLap+',"step":20,"elevation":'+JSON.stringify(elevation)+',"areas":[\n'+
 areas.map(row=>' '+JSON.stringify(row)).join(',\n')+'\n]}'
assert.deepEqual(JSON.parse(data).areas,areas)
export function fillAtlas(text){
 const marker=/<script type="application\/json" id="tour-data">[\s\S]*?<\/script>/
 assert(marker.test(text))
 return text.replace(marker,'<script type="application/json" id="tour-data">\n'+data.replaceAll('<','\\u003c')+'\n</script>')
}
