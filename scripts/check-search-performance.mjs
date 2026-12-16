import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import ts from 'typescript'
const read = p => JSON.parse(readFileSync(p, 'utf8'))
const helperExports = {}
new Function('exports', ts.transpileModule(readFileSync('src/lib/readerHref.ts','utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(helperExports)
const { readerHref } = helperExports
const data = read('src/search-performance.json')
const coverage = read('scripts/search-performance/coverage.json')
const actions = coverage.pages
const queries = coverage.queryTargets.map(target => ({ target }))
const manifest = read('dist/seo-manifest.json')
const escape = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const htmlFor = path => readFileSync(path === '/' ? 'dist/client/index.html' : `dist/client${decodeURIComponent(path)}.html`, 'utf8')
assert.equal(actions.length, 192)
assert.equal(queries.length, 160)
assert.equal(new Set(data.map(x => x.path)).size, data.length)
const sitemap = readFileSync('dist/client/sitemap.xml', 'utf8')
for (const action of actions) {
  assert(manifest[action.target], action.target)
  assert(data.some(item => item.path === action.target), `Uncovered page ${action.reported}`)
}
for (const query of queries) assert(manifest[query.target], `Missing destination ${query.target}`)
for (const item of data) {
  assert.equal(manifest[item.path].title, item.title, `${item.path}: metadata title drift`)
  assert.equal(manifest[item.path].description, item.description, `${item.path}: metadata description drift`)
  const html = htmlFor(item.path)
  assert.equal((html.match(/<h1\b/g)||[]).length, 1, `${item.path}: H1`)
  assert(html.includes(escape(item.description)), `${item.path}: initial description`)
  for (const text of item.paragraphs) assert(html.includes(escape(text)), `${item.path}: initial note missing`)
  if (item.image) {
    assert(existsSync('public'+item.image), `${item.path}: source image`)
    assert(existsSync('dist/client'+item.image), `${item.path}: built image`)
    assert(html.includes(`alt="${escape(item.alt)}"`), `${item.path}: image alt`)
  }
  for (const ref of item.refs) {
    if(ref.href.startsWith('https://')) {
      assert(['www.blueletterbible.org','www.collinsdictionary.com','1828.mshaffer.com','search.biblegateway.com'].includes(new URL(ref.href).hostname))
      assert(html.includes(escape(ref.href)),`${item.path}: external reference missing`)
      continue
    }
    const [path, hash] = ref.href.split('#')
    assert(manifest[path], `${item.path}: broken resource ${ref.href}`)
    assert(html.includes(`href="${escape(readerHref(ref.href))}"`), `${item.path}: missing resource`)
    if (hash) assert(htmlFor(path).includes(`id="${hash}"`), `${item.path}: invalid anchor ${ref.href}`)
  }
  assert(!/118,979|Impressions|Average CTR/.test(html), 'Private performance data leaked into public HTML')
}
assert(sitemap.includes('/topics/invocation'))
for (const path of ['/topics/prayer', '/topics/worship']) assert(htmlFor(path).includes('href="/topics/invocation"'))
const invocation = read('src/search-guides.json').find(x => x.path === '/topics/invocation')
assert(invocation.sections.flatMap(s => s.paragraphs).join(' ').split(/\s+/).length >= 300)
for (const path of ['/songs/hindi/pawan-hai-woh-prabhu-hamara', '/songs/malayalam/nee-ente-sankethavum']) assert(htmlFor(path).includes('not an English translation') || htmlFor(path).includes('not be assumed to be an English translation'))
// The same lookup used by client metadata must normalize escaped dictionary URLs and reader aliases.
const source = readFileSync('src/lib/searchPerformance.ts','utf8').replace("import improvements from '../search-performance-meta.json'", `const improvements = ${readFileSync('src/search-performance-meta.json','utf8')}`)
const js = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const exports = {}; new Function('exports',js)(exports)
assert.equal(exports.searchImprovement('/dictionary/sea%2c%20the%20molten').path,'/dictionary/sea%2C%20the%20molten')
assert.equal(exports.searchImprovement('/read/joel/1').path,'/bible/joel/1')
console.log(`Verified ${actions.length} reported pages, ${queries.length} editorial query matches, rendered notes/images, passage anchors, canonical normalization and invocation discovery.`)
