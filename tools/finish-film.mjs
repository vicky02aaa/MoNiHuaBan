// Usage after capture-tour.cjs and record-foley.cjs. Requires ffmpeg/ffprobe.
// No source images, downloaded audio, title cards or speed changes are added.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,statSync,renameSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import film from './film-data.cjs'
import {tourRegions} from '../src/tour/route.js'

const dir=process.argv[2]||'dist/film',out=process.argv[3]||'media/v10.0'
const {fps,physicsHz,width,height,proof,frames,chapters,sha256,script}=JSON.parse(readFileSync(join(dir,'cuts.json')))
const {clips,seconds,subtitles}=film
assert.deepEqual([proof,fps,physicsHz,width,height,frames],[false,24,120,1280,720,2280])
assert.equal(sha256,createHash('sha256').update(readFileSync('dist/疾光.html')).digest('hex'))
assert.deepEqual(script,film.script)
assert.equal(chapters.length,clips.length)
const frame=n=>join(dir,'frame-'+String(n).padStart(5,'0')+'.jpg')
let previous
for(let n=0;n<frames;n++){
 const bytes=readFileSync(frame(n))
 assert(bytes.length>8200,'Invalid capture '+n)
 assert(!previous?.equals(bytes),'Duplicate frame '+n)
 previous=bytes
}
assert.equal(statSync(join(dir,'wheels.wav')).size,44+2*48000*seconds)
const thumbs=join(out,'thumbs')
mkdirSync(thumbs,{recursive:true})
const marks=[91,68,10,68,68,41,68,68,9,38,115,141,62,91,107,68]
const meta=[';FFMETADATA1','title=疾光 v10.0 · 万里长坡','comment=游戏内按键演示 · 120 Hz 模拟 · 24 fps 采样']
const ffmpeg=args=>execFileSync('ffmpeg',['-nostdin','-y','-loglevel','error',...args],{stdio:'inherit'})
let index=0
for(const [i,[id,offset,span,area,title]] of clips.entries()){
 const m=chapters[i],zone=tourRegions.find(a=>a.id===id)
 assert.equal(zone.name,area)
 assert.deepEqual([m.id,m.index,m.seconds,m.hits,m.area],[id,index,span,0,area])
 assert(m.z>=zone.start+offset&&m.z<=zone.start+offset+.5)
 assert(marks[i]>=0&&marks[i]<fps*span)
 const image=frame(index+marks[i])
 ffmpeg(['-i',image,'-vf','scale=288:162:flags=lanczos','-frames:v','1','-q:v','3',
  join(thumbs,String(i+1).padStart(2,'0')+'.jpg')])
 const name=({0:'poster',5:'mesa',8:'market',11:'rail',14:'reef'})[i]
 if(name)copyFileSync(image,join(out,name+'.jpg'))
 meta.push('[CHAPTER]','TIMEBASE=1/'+fps,'START='+index)
 index+=span*fps
 meta.push('END='+index,'title='+area+' · '+title)
}
assert.equal(index,frames)
// Lightweight 12 fps inline previews preserve motion at the original speed.
// The freight cut starts half a second before the flatcar touchdown to show
// both deck landings, including the oncoming engine at six seconds.
for(const [name,first] of [['summit',49],['rail',chapters[11].index+36]]){
 const dst=join(out,name+'.webp')
 ffmpeg(['-framerate',String(fps),'-start_number',String(first),'-i',join(dir,'frame-%05d.jpg'),
  '-t','5','-vf','fps=12,scale=544:306:flags=lanczos','-an','-c:v','libwebp_anim','-loop','0','-quality','74',dst])
 const data=readFileSync(dst)
 let count=0,time=0
 for(let i=12;i<data.length-8;i+=8+((data.readUInt32LE(i+4)+1)&~1)){
  if(data.toString('ascii',i,i+4)==='ANMF'){time+=data.readUIntLE(i+20,3);count++}
 }
 assert.equal(count,60)
 assert(Math.abs(time-5000)<5)
}
const chapterFile=join(dir,'chapter.ffmeta')
writeFileSync(chapterFile,meta.join('\n')+'\n')
writeFileSync(join(out,'guide.vtt'),subtitles)
const movie=join(out,'swiftlight-v10.0.mp4'),tmp=movie+'.tmp.mp4'
const markers=chapters.map(m=>m.index/fps).join(',')
ffmpeg(['-framerate',String(fps),'-i',join(dir,'frame-%05d.jpg'),'-i',join(dir,'wheels.wav'),
 '-f','ffmetadata','-i',chapterFile,'-map','0:v','-map','1:a','-map_metadata','2','-map_chapters','2',
 '-c:v','libx264','-preset','slow','-crf','19','-maxrate','3400k','-bufsize','6M',
 // Chromium canvas JPEGs are full-range BT.601. Transform the pixels
 // before tagging the output, otherwise some decoders clip the shadows.
 '-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,'+
 'format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
 '-pix_fmt','yuv420p','-force_key_frames',markers,
 // Raise the rolling bed and limit the sharp rail contacts. Compensate
 // limiter look-ahead so a landing stays aligned to the rendered frame.
 '-af','volume=6.5dB,alimiter=limit=0.76:attack=4:release=95:level=false:latency=true,'+
 'afade=t=in:d=0.025,afade=t=out:st='+(seconds-.16)+':d=0.16',
 '-ar','48000','-c:a','aac','-b:a','128k',
 '-movflags','+faststart','-t',String(seconds),tmp])
const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_chapters','-show_format','-show_streams','-of','json',tmp]))
const [v,a]=info.streams
assert.deepEqual([v.codec_name,v.width,v.height,v.pix_fmt,v.avg_frame_rate,Number(v.nb_frames)],['h264',width,height,'yuv420p','24/1',frames])
assert.deepEqual([v.color_range,v.color_space,v.color_primaries,v.color_transfer],['tv','bt709','bt709','bt709'])
assert.deepEqual([a.codec_name,Number(a.sample_rate),a.channels],['aac',48000,1])
for(const track of [info.format,v,a])assert(Math.abs(Number(track.duration)-seconds)<.05)
assert.equal(info.chapters.length,clips.length)
const keys=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-skip_frame','nokey',
 '-show_entries','frame=best_effort_timestamp_time','-of','json',tmp])).frames
const seekTimes=new Set(keys.map(f=>Number(f.best_effort_timestamp_time)))
for(const [i,c] of info.chapters.entries()){
 assert.equal(Number(c.start_time),chapters[i].index/fps)
 assert(seekTimes.has(Number(c.start_time)),'No random access frame for '+c.tags.title)
 assert.equal(c.tags.title,clips[i][3]+' · '+clips[i][4])
}
ffmpeg(['-xerror','-i',tmp,'-map','0:v','-map','0:a','-f','null','-'])
renameSync(tmp,movie)
console.log('Verified',movie,statSync(movie).size,'bytes',frames,'frames',seconds,'seconds',clips.length,'chapters')
