import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../Resources/three.module.min.js'
test('GLB actor contains bound jacket, limbs, board, head and four wheels',async()=>{
 const bytes=readFileSync('Resources/Sora.glb')
 assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(8),bytes.length)
 const {readActor}=await import('../src/glb.js')
 const a=readActor(T,bytes.toString('base64'))
 assert(a.bob.isBone&&a.bow.isBone&&a.skirt.children.length>=24)
 assert(!a.rider.getObjectByName('Ponytail'))
 assert(a.spine.isBone&&a.head.children.length>25&&a.deck.children.length>15)
 assert.equal(a.wheels.length,4);assert.equal(a.sides.length,2)
 let joints=0,weighted=0
 a.rider.updateMatrixWorld(true)
 a.rider.traverse(o=>{
 if(o.isBone)joints++
 if(o.isSkinnedMesh){weighted++;o.skeleton.update()
 const point=new T.Vector3().fromBufferAttribute(o.geometry.attributes.position,0)
 o.applyBoneTransform(0,point).applyMatrix4(o.matrixWorld)
 if(o.name==="SailorBlouse")assert(point.y>.7&&point.y<1.7,'jacket follows torso')
 const w=o.geometry.attributes.skinWeight
 for(let i=0;i<w.count;i++)assert(Math.abs(w.getX(i)+w.getY(i)-1)<1e-5)}
 })
 assert(joints===18&&weighted===5)
 const html=readFileSync('dist/疾速滑行.html','utf8')
 assert(html.includes(bytes.toString('base64')))
})
