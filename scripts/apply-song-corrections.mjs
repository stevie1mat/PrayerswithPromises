// Apply reviewed text corrections after import and before every production build.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { cleanVerses } from './song-text.mjs'
import { applySongRecordingPolicy } from './song-recording-policy.mjs'
const read = path => JSON.parse(readFileSync(path,'utf8'))
for (const correction of [...read('src/song-lyric-corrections.json'),...read('src/song-malayalam-corrections.json')]) {
 const [, , language, slug] = correction.path.split('/')
 const dir = `public/song-library/${language}`
 const file = `${dir}/${slug}.json`
 const song = read(file)
 Object.assign(song,{script:correction.script,verses:correction.verses,romanized:correction.romanized,lyricSources:correction.sources,firstLine:correction.verses[0].lines[0]})
 writeFileSync(file,JSON.stringify(song))
 const catalog = read(`${dir}/index.json`)
 Object.assign(catalog.find(item=>item.slug===slug),{script:song.script,firstLine:song.firstLine})
 writeFileSync(`${dir}/index.json`,JSON.stringify(catalog))
 // Related-card metadata must not retain the old encoded first line.
 for (const meta of catalog) {
  const path = `${dir}/${meta.slug}.json`
  const item = read(path)
  for (const related of item.related||[]) if(related.slug===slug) Object.assign(related,{script:song.script,firstLine:song.firstLine})
  writeFileSync(path,JSON.stringify(item))
 }
 console.log('Applied source-checked lyric correction:',correction.path)
}

// Unicode recovery snapshots, reviewed from the source's Shusha/Kruti Dev text.
// Runtime/builds do not download or execute third-party converters.
for(const fix of read('src/song-encoding-corrections.json')) {
 const path=`public/song-library/${fix.path.split('/').slice(2).join('/')}.json`
 const song=read(path)
 Object.assign(song,{script:fix.script,verses:fix.verses})
 if(fix.romanized)song.romanized=fix.romanized
 writeFileSync(path,JSON.stringify(song))
}

for(const item of read('src/song-resource-notes.json')) {
 const path=`public/song-library/${item.path.split('/').slice(2).join('/')}.json`
 const song=read(path)
 if(item.readingNote)song.readingNote=item.readingNote
 if(item.resources)song.resources=item.resources
 writeFileSync(path,JSON.stringify(song))
}

for(const item of read('src/song-script-corrections.json')) {
 const path=`public/song-library/${item.path.split('/').slice(2).join('/')}.json`
 const song=read(path);song.script=item.script;if(item.title)song.title=item.title;writeFileSync(path,JSON.stringify(song))
}

// Per-line provenance distinguishes intact archive matches from contextual repairs.
for(const fix of read('src/song-line-corrections.json')) {
 const path=`public/song-library/${fix.path.split('/').slice(2).join('/')}.json`
 const song=read(path)
 for(const verse of song[fix.field]||[])verse.lines=verse.lines.map(line=>line===fix.before?fix.after:line)
 writeFileSync(path,JSON.stringify(song))
}

// Reviewed archive-only structure repairs: bilingual sections and preserved credits.
for(const fix of read('src/song-layout-corrections.json')) {
 const path=`public/song-library/${fix.path.split('/').slice(2).join('/')}.json`
 const song=read(path)
 song.verses=fix.verses
 if(fix.romanized)song.romanized=fix.romanized
 song.credits=fix.credits
 writeFileSync(path,JSON.stringify(song))
}

// Apply conservative source-markup cleanup to the complete library, including
// first-line cards. This also runs after every reimport.
for (const language of ['hindi','malayalam','english']) {
 const dir=`public/song-library/${language}`
 const songs=new Map()
 for(const file of readdirSync(dir).filter(f=>f.endsWith('.json')&&f!=='index.json')) {
  const path=`${dir}/${file}`,song=read(path),before=JSON.stringify(song)
  applySongRecordingPolicy(song)
  song.verses=cleanVerses(song.verses)
  if(song.romanized)song.romanized=cleanVerses(song.romanized)
  if(song.verses.length)song.firstLine=song.verses[0].lines[0]
  songs.set(song.slug,song)
  if(JSON.stringify(song)!==before)writeFileSync(path,JSON.stringify(song))
 }
 for(const song of songs.values()) {
  for(const related of song.related||[])if(songs.has(related.slug))Object.assign(related,{title:songs.get(related.slug).title,firstLine:songs.get(related.slug).firstLine,script:songs.get(related.slug).script})
  const path=`${dir}/${song.slug}.json`,text=JSON.stringify(song)
  if(readFileSync(path,'utf8')!==text)writeFileSync(path,text)
 }
 const path=`${dir}/index.json`,catalog=read(path)
 for(const meta of catalog)if(songs.has(meta.slug))Object.assign(meta,{title:songs.get(meta.slug).title,firstLine:songs.get(meta.slug).firstLine,script:songs.get(meta.slug).script})
 const text=JSON.stringify(catalog);if(readFileSync(path,'utf8')!==text)writeFileSync(path,text)
}
