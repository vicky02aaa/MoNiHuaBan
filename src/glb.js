// Offline glTF 2.0 reader for Sora's packed, non-interleaved triangle meshes.
export function readActor(T,base64){
 const data=Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),dv=new DataView(data.buffer)
 const word=i=>dv.getUint32(i,true)
 if(word(0)!==0x46546c67||word(4)!==2||word(8)!==data.length)throw Error('Invalid GLB')
 const n=word(12),doc=JSON.parse(new TextDecoder().decode(data.subarray(20,20+n)))
 function load(i){
  const a=doc.accessors[i],v=doc.bufferViews[a.bufferView]
  const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
  const width={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[a.type]
  return new T.BufferAttribute(new Type(data.buffer,28+n+v.byteOffset,a.count*width),width)
 }
 const materials=doc.materials.map(m=>new T.MeshLambertMaterial({color:new T.Color().fromArray(m.pbrMetallicRoughness.baseColorFactor),side:T.DoubleSide}))
 const shape=doc.meshes.map(m=>{
  const p=m.primitives[0],geo=new T.BufferGeometry()
  for(const [name,id] of Object.entries(p.attributes))geo.setAttribute({POSITION:'position',NORMAL:'normal',JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight'}[name],load(id))
  geo.setIndex(load(p.indices));return [geo,materials[p.material]]
 })
 const rig=doc.skins[0]
 const nodes=doc.nodes.map((d,i)=>{
  const o=d.mesh!=null?new (d.skin!=null?T.SkinnedMesh:T.Mesh)(...shape[d.mesh]):rig.joints.includes(i)?new T.Bone():new T.Group()
  o.name=d.name;o.position.fromArray(d.translation);o.quaternion.fromArray(d.rotation);o.scale.fromArray(d.scale)
  return o
 })
 doc.nodes.forEach((d,i)=>d.children?.forEach(j=>nodes[i].add(nodes[j])))
 const ib=load(rig.inverseBindMatrices).array
 const skeleton=new T.Skeleton(rig.joints.map(i=>nodes[i]),rig.joints.map((_,i)=>new T.Matrix4().fromArray(ib,i*16)))
 for(const o of nodes)if(o.isSkinnedMesh){o.bind(skeleton,new T.Matrix4());o.frustumCulled=false}
 const refs=x=>typeof x==='number'?nodes[x]:Array.isArray(x)?x.map(refs):Object.fromEntries(Object.entries(x).map(([k,v])=>[k,refs(v)]))
 const result=refs(doc.extras.bindings)
 result.sides.forEach((l,i)=>l.r=i*2-1)
 return {...result,materials}
}
