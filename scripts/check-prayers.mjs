import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = p => JSON.parse(readFileSync(p, 'utf8'))
const { prayers } = read('src/discover.json')
const topics = read('src/prayerTopics.json')
const sitemap = readFileSync('dist/client/sitemap.xml', 'utf8')
assert.equal(topics.length, 9)
assert.equal(new Set(prayers.map(p => p.slug)).size, prayers.length)
assert.equal(new Set(prayers.map(p => p.prayer)).size, prayers.length)
for (const topic of topics) {
  const items = prayers.filter(p => p.topic === topic.slug)
  assert(items.length >= 10, `Too few prayers in ${topic.slug}`)
  const html = readFileSync(`dist/client/prayers/topic/${topic.slug}.html`, 'utf8')
  for (const p of items) assert(html.includes(`/prayers/${p.slug}`), `Missing ${p.slug} in topic`)
  assert(sitemap.includes(`/prayers/topic/${topic.slug}</loc>`))
  console.log(`${topic.title}: ${items.length} prayers and collection links verified`)
}
for (const p of prayers) {
  assert(topics.some(t => t.slug === p.topic))
  assert(p.prayer.endsWith('Amen.'))
  assert(p.prayer.split(/\s+/).length >= 35, p.slug)
  assert(p.reflection && p.practice && p.summary)
  const text = readFileSync(`dist/client/prayers/${p.slug}.html`, 'utf8')
  assert(text.includes(p.prayer.replaceAll('&', '&amp;').replaceAll("'", '&#x27;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')) || text.includes(p.prayer), `Missing prayer ${p.slug}`)
  assert(sitemap.includes(`/prayers/${p.slug}</loc>`))
}
const review = readFileSync('dist/client/prayer-review.html', 'utf8')
assert(review.includes('noindex'))
assert(!sitemap.includes('/prayer-review</loc>'))
console.log(`Verified ${prayers.length} original prayers, 9 topic pages, sitemap coverage and private review noindex.`)
