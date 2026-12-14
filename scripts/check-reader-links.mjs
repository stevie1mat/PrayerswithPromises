import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
const exports = {}
new Function('exports',ts.transpileModule(readFileSync('src/lib/readerHref.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(exports)
const { readerHref } = exports
for (const [input, output] of [
 ['/bible','/read'], ['/bible/','/read/'], ['/bible?source=nav','/read?source=nav'],
 ['/bible/genesis/38#v29','/read/genesis/38#v29'],
 ['/bible/1-chronicles/27?view=full#v3','/read/1-chronicles/27?view=full#v3'],
 ['https://prayerswithpromises.com/bible/ruth/4#v18','https://prayerswithpromises.com/read/ruth/4#v18'],
 ['/bible/genesis.json','/bible/genesis.json'], ['/bible/books.json','/bible/books.json'],
 ['/api/bible/search','/api/bible/search'], ['/bible-notes','/bible-notes'],
 ['https://example.com/bible/genesis/38','https://example.com/bible/genesis/38'],
 ['/read/genesis/38#v29','/read/genesis/38#v29'], ['#v29','#v29'],
]) assert.equal(readerHref(input),output,input)
const manifest=JSON.parse(readFileSync('dist/seo-manifest.json','utf8'))
let links=0
for (const path of Object.keys(manifest)) {
 const file=path==='/'?'dist/client/index.html':`dist/client${decodeURIComponent(path)}.html`
 const html=readFileSync(file,'utf8')
 for (const match of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
  assert.equal(readerHref(match[1]),match[1],`${path}: old reading destination ${match[1]}`)
  if (/^\/read(?:\/|$)/.test(match[1])) links++
 }
}
const reader=readFileSync('dist/client/read/genesis/38.html','utf8')
assert(reader.includes('id="v29"'))
assert(reader.includes('rel="canonical" href="https://prayerswithpromises.com/bible/genesis/38"'))
const app=readFileSync('src/App.tsx','utf8')
assert(!app.includes('<ChapterPage')&&!app.includes('<BiblePage'))
console.log(`Verified 13 destination cases and ${links} interactive-reader links across ${Object.keys(manifest).length} HTML pages; verse 29 and canonical preserved.`)
