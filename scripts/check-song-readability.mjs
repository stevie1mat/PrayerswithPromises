import { readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { cleanVerses, textIssues } from './song-text.mjs'
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
let count=0
for(const language of ['hindi','malayalam','english']) {
 const dir=`public/song-library/${language}`,catalog=read(`${dir}/index.json`),bySlug=new Map()
 for(const file of readdirSync(dir).filter(f=>f.endsWith('.json')&&f!=='index.json')) {
  const song=read(`${dir}/${file}`),html=readFileSync(`dist/client/songs/${language}/${song.slug}.html`,'utf8')
  bySlug.set(song.slug,song)
  for(const field of ['verses','romanized'])for(const verse of song[field]||[])for(const line of verse.lines) {
   assert.deepEqual(textIssues(line,language),[],`${song.slug}: damaged ${field}: ${line}`)
   assert(html.replaceAll('&#x27;','&#39;').includes(escape(line)),`${song.slug}: repaired text missing from HTML`)
  }
  assert(!html.includes('�'),`${song.slug}: replacement character in page metadata/cards`)
  if(song.verses.length)assert.equal(song.firstLine,song.verses[0].lines[0])
  count++
 }
 for(const meta of catalog){const song=bySlug.get(meta.slug);assert.equal(meta.firstLine,song.firstLine);assert.equal(meta.script,song.script)}
 for(const song of bySlug.values())for(const related of song.related||[])if(bySlug.has(related.slug))assert.equal(related.firstLine,bySlug.get(related.slug).firstLine)
}
for(const fix of read('src/song-encoding-corrections.json')) {
 const song=read(`public/song-library/${fix.path.split('/').slice(2).join('/')}.json`)
 assert.equal(song.script,'hi')
 const expected=cleanVerses(fix.verses)
 for(const repair of read('src/song-line-corrections.json').filter(item=>item.path===fix.path&&item.field==='verses'))for(const verse of expected)verse.lines=verse.lines.map(line=>line===repair.before?repair.after:line)
 assert.deepEqual(song.verses,expected,'Font recovery plus reviewed word repairs must survive builds')
 if(fix.romanized)assert.deepEqual(song.romanized,fix.romanized,'Readable supplied Romanization must not be font-converted')
}
for(const fix of read('src/song-line-corrections.json')) {
 const song=read(`public/song-library/${fix.path.split('/').slice(2).join('/')}.json`)
 const lines=song[fix.field].flatMap(v=>v.lines)
 assert(lines.includes(fix.after),`${fix.path}: word repair lost`)
 assert(!lines.includes(fix.before),`${fix.path}: corrupt word restored`)
}
for(const item of read('src/song-resource-notes.json')) {
 const html=readFileSync(`dist/client${item.path}.html`,'utf8')
 if(item.readingNote)for(const text of item.readingNote.paragraphs)assert(html.includes(escape(text)))
 for(const resource of item.resources||[])assert(html.includes(escape(resource.url)))
}
console.log(`Readability verified for ${count} archive entries: encoding/debris scan, corrected HTML, catalog metadata, 122 font recoveries and ${read('src/song-line-corrections.json').length} word repairs. This is not a complete linguistic accuracy review.`)
