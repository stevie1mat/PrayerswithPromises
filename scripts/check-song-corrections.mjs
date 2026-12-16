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
 if(slug==='aaradhna-ho-aaradhna'){
  assert.equal(song.firstLine,'आराधना हो आराधना','Missing opening chorus')
  assert.equal(song.verses.length,8,'Expected chorus and seven source couplets')
  assert.equal(song.romanized.length,8,'Hindi and Romanized sections must match')
  const catalog=JSON.parse(readFileSync('public/song-library/hindi/index.json','utf8'))
  assert.equal(catalog.find(x=>x.slug===slug).firstLine,song.firstLine)
 }

}
console.log('Checked Hindi and Romanized lyrics, visible source links, language labels and absence of old encoded strings.')

for(const fix of JSON.parse(readFileSync('src/song-layout-corrections.json','utf8'))) {
 const song=JSON.parse(readFileSync(`public/song-library/${fix.path.split('/').slice(2).join('/')}.json`,'utf8'))
 const html=readFileSync(`dist/client${fix.path}.html`,'utf8')
 assert.deepEqual(song.verses,fix.verses,'Reviewed lyric structure overwritten')
 assert.deepEqual(song.credits,fix.credits,'Supplied credits lost')
 assert(!song.verses.some(v=>v.lines.some(l=>l==='Song Credits:')),'Credits in lyric verses')
 for(const credit of fix.credits)assert(html.includes(escape(credit)),'Credit omitted from initial HTML')
 if(fix.romanized){assert.deepEqual(song.romanized,fix.romanized);assert(html.includes('Romanized Hindi lyrics'))}
}
console.log('Verified separate bilingual sections and preserved credits on three archive pages.')

for(const fix of JSON.parse(readFileSync('src/song-malayalam-corrections.json','utf8'))) {
 const song=JSON.parse(readFileSync(`public/song-library/${fix.path.split('/').slice(2).join('/')}.json`,'utf8'))
 const html=readFileSync(`dist/client${fix.path}.html`,'utf8')
 assert.deepEqual(song.verses,fix.verses,'Reviewed Malayalam correction overwritten')
 assert.deepEqual(song.romanized,fix.romanized,'Matching Manglish lost')
 assert.equal(song.firstLine,fix.verses[0].lines[0])
 if(fix.path.endsWith('/ente-priyan-vaanil'))assert.equal(song.verses.length,4,'Opening Malayalam stanza missing')
 if(fix.path.endsWith('/baliyay-thiru-munpil-nalkan')){assert(!song.verses.some(v=>v.lines.some(l=>l.includes('മിത്രമായ്ഈ')||l.includes('അനുതാപഗാനംഅവിടുത്തെ'))),'Joined Malayalam fragments restored');assert.equal(song.verses.length,7)}
 for(const verse of [...fix.verses,...fix.romanized])for(const line of verse.lines)assert(html.includes(escape(line)),'Reviewed Malayalam/Manglish line missing')
 for(const source of fix.sources)assert(html.includes(escape(source.url)),'Malayalam source link missing')
 assert(html.includes('Manglish lyrics')&&html.includes('lang="ml"')&&html.includes('lang="ml-Latn"'))
 assert(!html.includes('Hindi text checked'),'Incorrect source language caption')
}
console.log('Verified restored Malayalam opening, four aligned stanzas, Manglish and source links.')
