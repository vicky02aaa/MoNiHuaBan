export const controlActions=[
 ['w','滑行 / 加速','KeyW'],['s','刹车','KeyS'],['a','向左转向','KeyA'],['d','向右转向','KeyD'],
 ['shift','蹬地加速','Shift'],['c','下蹲 / 压坡蓄力','KeyC'],[' ','跳跃 / 收板','Space'],
 ['j','翻板 / 后轮平衡','Mouse0'],['k','漂移 / 抓板','Mouse2'],['g','特技接滑（滑杆 / 贴墙）','KeyF'],['q','水平转板','KeyQ'],['e','转板翻 / 前轮平衡','KeyE'],
 ['f','琉光冲刺','Digit1'],['r','潮晶护盾','Digit2'],['backspace','重新挑战','Backspace'],['m','玩法选择','KeyM']
]
export const controlDefaults=Object.freeze(Object.fromEntries(controlActions.map(([a,,code])=>[a,code])))
export const controlPresets=Object.freeze({one:controlDefaults,two:Object.freeze({...controlDefaults,w:'KeyE',a:'KeyS',s:'KeyD',d:'KeyF',c:'KeyV',g:'KeyG',q:'KeyW',e:'KeyR'})})
const presetStore='shiomi.controls.preset',controlStore='shiomi.controls.v2',legacyStore='shiomi.controls.v1',assistStore='shiomi.snapAssist.v1'
const reservedKeys=new Set(['Escape','Tab','Meta','Control','Alt','CapsLock','Pause','PrintScreen','ScrollLock','ContextMenu','Unidentified'])
const validControl=code=>typeof code==='string'&&!reservedKeys.has(code)&&/^(Key[A-Z]|Digit[0-9]|Arrow(Left|Right|Up|Down)|Space|Shift|Backspace|Enter|Delete|Home|End|PageUp|PageDown|Insert|Numpad[0-9]|Numpad(Add|Subtract|Multiply|Divide|Decimal|Enter)|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Comma|Period|Slash|Backquote|Mouse[0-4])$/.test(code)
export function physicalKey(e){
 const code=e.code||({' ':'Space',Shift:'Shift'}[e.key]??(/^[a-z]$/i.test(e.key||'')?'Key'+e.key.toUpperCase():/^[0-9]$/.test(e.key||'')?'Digit'+e.key:e.key))
 return /^Shift(Left|Right)$/.test(code)?'Shift':code
}
export function keyName(code){
 return ({Mouse0:'鼠标左键',Mouse1:'鼠标中键',Mouse2:'鼠标右键',Mouse3:'鼠标侧键1',Mouse4:'鼠标侧键2',Space:'空格',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Escape:'Esc',Backspace:'Backspace',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backquote:'`'}[code]??code?.replace(/^Key|^Digit/,'')??'—')
}
export function createBindings(storage){
 let saved,legacy,second,active='one',assist='standard'
 try{saved=JSON.parse(storage?.getItem(controlStore)||'null');legacy=JSON.parse(storage?.getItem(legacyStore)||'null');second=JSON.parse(storage?.getItem(controlStore+'.two')||'null');if(storage?.getItem(presetStore)==='two')active='two';const a=storage?.getItem(assistStore);if(['off','standard','enhanced'].includes(a))assist=a}catch{}
 let bindings={...controlDefaults}
 // Only accept a complete, valid, conflict-free configuration.
 if(saved&&controlActions.every(([a])=>validControl(saved[a]))&&new Set(controlActions.map(([a])=>saved[a])).size===controlActions.length)bindings=Object.fromEntries(controlActions.map(([a])=>[a,saved[a]]))
 else if(!saved&&legacy){
  // Migrate valid v8.1 actions without discarding custom bindings.
  const old=controlActions.filter(([a])=>a!=='g'),codes=old.map(([a])=>legacy[a])
  if(codes.every(validControl)&&new Set(codes).size===codes.length){
   bindings=Object.fromEntries(old.map(([a])=>[a,legacy[a]]))
   if(bindings.f==='KeyF'&&!Object.values(bindings).includes('Digit1'))bindings.f='Digit1'
   if(bindings.r==='KeyR'&&!Object.values(bindings).includes('Digit2'))bindings.r='Digit2'
   bindings.g=['KeyF','KeyG','KeyH',...Array.from('TUVXYZBILNOP',k=>'Key'+k),'Mouse3','Mouse4'].find(code=>!Object.values(bindings).includes(code))
  }
 }
 const validProfile=p=>p&&controlActions.every(([a])=>validControl(p[a]))&&new Set(controlActions.map(([a])=>p[a])).size===controlActions.length
 const profiles={one:bindings,two:validProfile(second)?Object.fromEntries(controlActions.map(([a])=>[a,second[a]])):{...controlPresets.two}}
 bindings=profiles[active]
 const save=()=>{profiles[active]=bindings;try{storage?.setItem(active==='one'?controlStore:controlStore+'.two',JSON.stringify(bindings));storage?.setItem(presetStore,active);return !!storage}catch{return false}}
 return {
  get values(){return {...bindings}},
  get preset(){return active},
  setPreset(id){if(!Object.hasOwn(controlPresets,id))return false;save();active=id;bindings=profiles[active];return save()},
  get assist(){return assist},
  setAssist(value){if(!['off','standard','enhanced'].includes(value))return false;assist=value;try{storage?.setItem(assistStore,value);return !!storage}catch{return false}},
  label:a=>keyName(a==='escape'?'Escape':bindings[a]),
  resolve(code,mode){
   if(code==='Escape')return 'escape'
   const explicit=controlActions.find(([a])=>bindings[a]===code)
   if(explicit)return explicit[0]
   const alias={ArrowLeft:'a',ArrowRight:'d',ArrowUp:mode==='escape'?' ':'w',ArrowDown:mode==='escape'?'c':'s'}[code]
   return alias&&bindings[alias]===controlPresets[active][alias]?alias:null
  },
  assign(action,code){
   if(!Object.hasOwn(controlDefaults,action)||!validControl(code))return {ok:false,error:'此键保留给菜单或浏览器，请选其他键。'}
   const other=controlActions.find(([a])=>a!==action&&bindings[a]===code)
   if(other)return {ok:false,error:'与「'+other[1]+'」冲突，请选择其他键。'}
   bindings={...bindings,[action]:code};return {ok:true,saved:save()}
  },
  reset(){bindings={...controlPresets[active]};return save()}
 }
}
export function createInputRouter({game,bindings,handle,blocked=()=>false,capture=()=>false,mouseTarget=()=>true,onBlur=()=>{}}){
 const held=new Map()
 const down=(code,e)=> {
  if(capture(code,e)){e.preventDefault();return}
  if(e.altKey||e.metaKey||e.ctrlKey)return
  const action=bindings.resolve(code,game.mode)
  if(!action)return
  if(blocked()&&action!=='escape')return
  e.preventDefault()
  if(e.repeat||held.has(code))return
  const already=[...held.values()].includes(action)
  held.set(code,action)
  if(!already)handle(action,true)
 }
 const up=(code,e)=>{
  const action=held.get(code)
  if(!action)return
  held.delete(code);e.preventDefault()
  if(![...held.values()].includes(action))handle(action,false)
 }
 return {
  clear(){const actions=new Set(held.values());held.clear();for(const a of actions)handle(a,false)},
  keydown(e){down(physicalKey(e),e)},
  keyup(e){up(physicalKey(e),e)},
  mousedown(e){const code='Mouse'+e.button;if(mouseTarget(e)||blocked())down(code,e)},
  mouseup(e){up('Mouse'+e.button,e)},
  blur(){this.clear();onBlur()}
 }
}
