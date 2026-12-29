// Run after capture-atlas.mjs. Only the selected image per district ships.
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {areas,fillAtlas} from './atlas-data.mjs'

const input=process.argv[2]||'dist/atlas',output='media/v10.0/districts'
const picked=[423,61,112,112,217, 327,217,423,217,112, 61,327,112,423,217,
 112,112,423,217,423, 61,327,112,423,217]
const report=JSON.parse(readFileSync(join(input,'atlas.json')))
const digest=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
assert.equal(report.hash,digest('dist/疾光.html'))
assert.deepEqual([report.width,report.height,report.results.length],[960,540,150])
assert.equal(picked.length,areas.length)
const files=areas.map(({id,start},i)=>{
 const name=id+'-'+picked[i]+'.webp',src=join(input,name)
 const record=report.results.find(f=>f.file===name)
 assert.equal(record.id,id);assert.equal(record.hits,0)
 assert.equal(digest(src),record.sha256)
 const delta=record.position-(start+picked[i])
 assert(delta>=0&&delta<.4)
 return [src,join(output,id+'.webp')]
})
mkdirSync(output,{recursive:true})
for(const [src,dst] of files)copyFileSync(src,dst)
writeFileSync('atlas.html',fillAtlas(readFileSync('atlas.html','utf8')))
console.log('Selected and verified',files.length,'district views from',report.hash)
