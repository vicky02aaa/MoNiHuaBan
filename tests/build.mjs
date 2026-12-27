import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('portable build includes renderer, controls, credit and no external dependencies',()=>{
 const s=readFileSync('dist/疾速滑行.html','utf8')
 for(const marker of ['WebGLRenderer','keydown','keyup','blur','localStorage','three.js authors','潮见坂'])assert(s.includes(marker),marker)
 assert(!/<(?:script|link|img) [^>]*(src|href)=/i.test(s))
})

test('the offline game ships its panorama and contains no fall or rewind UI',()=>{
 const html=readFileSync('dist/疾速滑行.html','utf8')
 assert(html.includes(readFileSync('Resources/sky.jpg').toString('base64')))
 assert(html.includes(readFileSync('Resources/atlas.jpg').toString('base64')))
 assert(!html.includes('摔倒')&&!html.includes('this.crash(')&&!html.includes('this.distance-14'))
})
