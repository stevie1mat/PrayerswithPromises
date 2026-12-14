import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const corrections=JSON.parse(readFileSync('src/song-lyric-corrections.json','utf8'))
const escape=text=>text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
for(const item of corrections){
 const [, ,language,slug]=item.path.split('/')
 const song=JSON.parse(readFileSync(`public/song-library/${language}/${slug}.json`,'utf8'))
 const html=readFileSync(`dist/client${item.path}.html`,'utf8')
 assert.deepEqual(song.verses,item.verses,'Import overwrote checked Hindi')
 assert.deepEqual(song.romanized,item.romanized,'Import overwrote checked Romanized Hindi')
 for(const verse of [...item.verses,...item.romanized])for(const line of verse.lines)assert(html.includes(escape(line)),'Corrected line missing from initial HTML')
 assert(html.includes('Romanized Hindi lyrics'))
 assert(html.includes('lang="hi"')&&html.includes('lang="hi-Latn"'))
 assert(!html.includes('pavana hO')&&!html.includes(']sakI')&&!html.includes('Lyrics need correction'))
 assert(!html.includes('Manglish lyrics'))
 for(const source of item.sources)assert(html.includes(source.url))
}
console.log('Checked Hindi and Romanized lyrics, visible source links, language labels and absence of old encoded strings.')
