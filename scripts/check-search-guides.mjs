// Validate query-focused content, real Scripture references and its built HTML.
import { readFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const guides = read('src/search-guides.json')
const manifest = read('dist/seo-manifest.json')
const paths = new Set()
for (const guide of guides) {
  assert(!paths.has(guide.path), `Duplicate guide: ${guide.path}`)
  paths.add(guide.path)
  const prose = guide.sections.flatMap(s => s.paragraphs).join(' ')
  const words = prose.split(/\s+/).length
  assert(words >= 300, `${guide.path}: needs at least 300 original words`)
  assert(guide.description.length >= 100 && guide.description.length <= 170, `${guide.path}: description length`)
  assert(existsSync('public' + guide.image), `${guide.path}: image missing`)
  assert(existsSync('dist/client' + guide.image), `${guide.path}: built image missing`)
  assert(guide.alt && guide.caption, `${guide.path}: image needs description`)
  assert(manifest[guide.path], `${guide.path}: canonical route missing`)
  const html = readFileSync('dist/client' + decodeURIComponent(guide.path) + '.html', 'utf8')
  const escape = s => s.replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  for (const section of guide.sections) {
    assert(html.includes(escape(section.heading)), `${guide.path}: heading missing from initial HTML`)
    for (const text of section.paragraphs) assert(html.includes(escape(text)), `${guide.path}: prose missing from initial HTML`)
  }
  assert(html.includes(`src="${guide.image}"`), `${guide.path}: image missing from initial HTML`)
  assert(html.includes(`content="https://prayerswithpromises.com${guide.image}"`), `${guide.path}: social image missing`)
  for (const ref of guide.refs) {
    if (!ref.href.startsWith('/')) continue
    const [path, hash] = ref.href.split('#')
    assert(manifest[path], `${guide.path}: broken link ${ref.href}`)
    if (path.startsWith('/bible/')) {
      const [, , book, chapter] = path.split('/')
      const verses = read(`public/bible/${book}.json`).chapters[Number(chapter) - 1]
      assert(verses, `${guide.path}: invalid chapter`)
      if (hash) assert(verses[Number(hash.slice(1)) - 1], `${guide.path}: invalid verse`)
    }
  }
  console.log(`${guide.path}: ${words} original words; image, built content and sources verified`)
}
assert(guides.some(guide => guide.path === '/topics/invocation'), 'Invocation guide missing')
assert(guides.length >= 8, 'Existing search guides must be preserved')
