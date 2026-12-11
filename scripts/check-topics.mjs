// Checks every verse reference in public/data/topics.json against the KJV
// files. Run: node scripts/check-topics.mjs
import { readFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const read = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'))

const topics = read('public/data/topics.json')
const books = new Map(read('public/bible/books.json').map((b) => [b.id, b]))
const categories = new Set(['Comfort & hope', 'Faith & salvation', 'Relationships', 'Everyday life'])
const slugs = new Set()
let errors = 0

for (const topic of topics) {
  if (slugs.has(topic.slug)) {
    console.log(`duplicate slug: ${topic.slug}`)
    errors++
  }
  slugs.add(topic.slug)
  if (!categories.has(topic.category)) {
    console.log(`${topic.slug}: unknown category ${topic.category}`)
    errors++
  }
  if (!topic.intro || topic.intro.length < 80) {
    console.log(`${topic.slug}: intro too short`)
    errors++
  }
  for (const ref of topic.refs) {
    const book = books.get(ref.book)
    if (!book) {
      console.log(`${topic.slug}: unknown book ${ref.book}`)
      errors++
      continue
    }
    const count = book.chapters[ref.chapter - 1]
    if (!count) {
      console.log(`${topic.slug}: ${ref.book} has no chapter ${ref.chapter}`)
      errors++
      continue
    }
    if (ref.from < 1 || ref.from > count) {
      console.log(`${topic.slug}: ${ref.book} ${ref.chapter}:${ref.from} out of range (1-${count})`)
      errors++
    }
    if (ref.to != null && (ref.to < ref.from || ref.to > count)) {
      console.log(`${topic.slug}: ${ref.book} ${ref.chapter}:${ref.from}-${ref.to} bad range (1-${count})`)
      errors++
    }
  }
}

const total = topics.reduce((n, t) => n + t.refs.length, 0)
console.log(`${topics.length} topics, ${total} references, ${errors} error(s)`)
process.exit(errors ? 1 : 0)
