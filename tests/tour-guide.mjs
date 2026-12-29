import test from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {tourRegions} from '../src/tour/route.js'
import {tourLineBook} from '../src/tour/lines.js'
import {tourIncidents} from '../src/tour/incidents.js'
import {tourFeatures} from '../src/tour/obstacles.js'
import film from '../tools/film-data.cjs'
import {areas,fillAtlas} from '../tools/atlas-data.mjs'

test('the route guide links to all 25 practice starts with the correct location, tricks, fixtures and events',()=>{
 const doc=readFileSync('docs/v10.0.md','utf8')
 const map=readFileSync('atlas.html','utf8')
 assert.equal(fillAtlas(map),map)
 const rows=doc.split('\n').filter(s=>/^\| [\d.]+ km \|/.test(s))
 assert.equal(rows.length,tourRegions.length)
 for(const area of tourRegions){
  const {id,index,name,start}=area
  const row=rows[index]
  assert(row.startsWith('| '+(start/1000).toFixed(2)+' km | ['+name+'](https://vicky02aaa.github.io/MoNiHuaBan/#tour/'+id+')'),id)
  assert(row.includes('/#tour/'+id+') · '+areas[index].surface),id)
  for(const [line] of tourLineBook[id])assert(row.includes(line),line)
  for(const f of tourFeatures[id])assert(row.includes(f.label),f.label)
  for(const e of tourIncidents[id])assert(row.includes(e.name),e.name)
 }
})

test('every film chapter is in route order and each linked README timestamp is the start of that cut',()=>{
 const doc=readFileSync('README.md','utf8'),start=[],names=new Set()
 let elapsed=0,z=-1
 for(const [id,offset,duration,area,title] of film.clips){
  const zone=tourRegions.find(r=>r.id===id)
  assert.equal(zone.name,area)
  assert(zone.start+offset>z)
  z=zone.start+offset
  assert(!names.has(title))
  names.add(title)
  start.push([title,elapsed])
  elapsed+=duration
 }
 assert.equal(elapsed,film.seconds)
 const links=[...doc.matchAll(/\[([^\[\]\n]+) · (\d\d):(\d\d)\]\([^)]*watch\.html#clip-(\d\d)\)/g)]
 assert(links.length>=4)
 for(const [,title,m,s,n] of links)assert.deepEqual(start[Number(n)-1],[title,Number(m)*60+Number(s)])
 assert.equal(film.subtitles.match(/ --> /g).length,film.clips.length*2)
})
