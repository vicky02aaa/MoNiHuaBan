import * as T from './Resources/three.module.min.js'
import {writeFileSync} from 'node:fs'
import {sculpt} from './sculpt.mjs'
const actor=sculpt(),objects=[]
actor.rider.updateMatrixWorld(true)
actor.rider.traverse(o=>objects.push(o))
const doc={asset:{version:'2.0',generator:'Shiomi Studio 3.0'},scene:0,scenes:[{nodes:[0]}],nodes:[],meshes:[],materials:[],skins:[],accessors:[],bufferViews:[]}
const chunks=[],geos=new Map(),mats=new Map()
let cursor=0
function attr(array,width,bounds=false){
 const data=Buffer.from(array.buffer,array.byteOffset,array.byteLength)
 const view=doc.bufferViews.push({buffer:0,byteOffset:cursor,byteLength:data.length})-1
 const pad=(-data.length)&3;chunks.push(data,Buffer.alloc(pad));cursor+=data.length+pad
 const a={bufferView:view,componentType:array instanceof Float32Array?5126:array instanceof Uint32Array?5125:5123,type:{1:'SCALAR',3:'VEC3',4:'VEC4',16:'MAT4'}[width],count:array.length/width}
 if(bounds){const b=new T.Box3().setFromBufferAttribute(new T.BufferAttribute(array,3));a.min=b.min.toArray();a.max=b.max.toArray()}
 return doc.accessors.push(a)-1
}
const idx=o=>objects.indexOf(o)
for(const o of objects){
 const node={name:o.name||'Sora_'+idx(o),translation:o.position.toArray(),rotation:o.quaternion.toArray(),scale:o.scale.toArray()}
 if(o.children.length)node.children=o.children.map(idx)
 if(o.isMesh){
  const g=o.geometry
  if(!geos.has(g)){
   const attributes={}
   for(const [k,v] of Object.entries({position:'POSITION',normal:'NORMAL',skinIndex:'JOINTS_0',skinWeight:'WEIGHTS_0'})){
    const a=g.attributes[k];if(a)attributes[v]=attr(a.array,a.itemSize,k==='position')
   }
   geos.set(g,{attributes,indices:attr(g.index.array,1)})
  }
  if(!mats.has(o.material))mats.set(o.material,doc.materials.push({doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...o.material.color.toArray(),1],metallicFactor:0,roughnessFactor:.76}})-1)
  const primitive={...geos.get(g),material:mats.get(o.material)}
  node.mesh=doc.meshes.push({primitives:[primitive]})-1
  if(o.isSkinnedMesh)node.skin=0
 }
 doc.nodes.push(node)
}
const joints=objects.filter(o=>o.isBone)
const matrices=new Float32Array(joints.flatMap(o=>o.matrixWorld.clone().invert().multiply(actor.body.matrixWorld).toArray()))
doc.skins.push({joints:joints.map(idx),inverseBindMatrices:attr(matrices,16)})
const refs=x=>x.isObject3D?idx(x):Array.isArray(x)?x.map(refs):Object.fromEntries(Object.entries(x).filter(([k])=>k!=='r').map(([k,v])=>[k,refs(v)]))
doc.extras={bindings:refs(actor)}
doc.buffers=[{byteLength:cursor}]
const ascii=Buffer.from(JSON.stringify(doc)),json=Buffer.concat([ascii,Buffer.alloc(-ascii.length&3,32)])
const words=(...v)=>Buffer.from(new Uint32Array(v).buffer)
writeFileSync('Resources/Sora.glb',Buffer.concat([words(0x46546c67,2,28+json.length+cursor,json.length,0x4e4f534a),json,words(cursor,0x004e4942),...chunks]))
console.log(doc.meshes.length,'meshes',joints.length,'joints')
