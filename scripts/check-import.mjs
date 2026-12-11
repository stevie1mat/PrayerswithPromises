/*
  Check the imported content: no duplicate routes, every question playable, every
  link pointing at a real Bible chapter, and every imported item present in the
  built site when a build exists.
*/
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const read = (p) => JSON.parse(readFileSync(p, 'utf8'))
const unique = (list, label) => {
  const seen = new Set()
  for (const item of list) {
    assert(!seen.has(item.slug), `Duplicate ${label} slug: ${item.slug}`)
    seen.add(item.slug)
  }
  return seen
}

// The generated modules are TypeScript, so read the JSON payloads between the
// array brackets instead of importing them.
const arrayFrom = (file, exportName) => {
  const text = readFileSync(file, 'utf8')
  const start = text.indexOf(`export const ${exportName}`)
  assert(start >= 0, `Missing ${exportName} in ${file}`)
  const open = text.indexOf('= [', start)
  const close = text.indexOf('\n]', open)
  assert(close > open, `Unterminated ${exportName} in ${file}`)
  return JSON.parse(text.slice(open + 2, close + 2))
}

const quizzes = arrayFrom('src/imported/quiz-bank.ts', 'importedQuizzes')
const quizMetaList = arrayFrom('src/imported/quiz-meta.ts', 'importedQuizMeta')
const stories = arrayFrom('src/imported/stories.ts', 'importedStories')
const storyMetaList = arrayFrom('src/imported/story-meta.ts', 'importedStoryMeta')
const studies = arrayFrom('src/imported/studies.ts', 'importedStudies')
const studyMetaList = arrayFrom('src/imported/studies-meta.ts', 'importedStudyMeta')
const answers = arrayFrom('src/imported/answers.ts', 'importedAnswers')

const quizSlugs = unique(quizzes, 'quiz')
const storySlugs = unique(stories, 'story')
unique(studies, 'study')
unique(answers, 'answer')

assert.equal(quizMetaList.length, quizzes.length, 'Quiz index and quiz bank disagree')
assert.equal(storyMetaList.length, stories.length, 'Story index and story data disagree')
assert.equal(studyMetaList.length, studies.length, 'Study index and study data disagree')

let questions = 0
for (const quiz of quizzes) {
  const card = quizMetaList.find((q) => q.slug === quiz.slug)
  assert(card, `Quiz card missing for ${quiz.slug}`)
  assert.equal(card.questions, quiz.questions.length, `Question count mismatch for ${quiz.slug}`)
  assert(quiz.questions.length > 0, `Empty quiz ${quiz.slug}`)
  assert(quiz.blurb.length > 40, `Short blurb for ${quiz.slug}`)
  for (const q of quiz.questions) {
    assert(q.q.trim().length > 5, `Empty question in ${quiz.slug}`)
    assert(q.options.length >= 2 && q.options.length <= 4, `Unexpected option count in ${quiz.slug}`)
    assert(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `Bad answer index in ${quiz.slug}: ${q.q}`)
    assert(q.options.every((o) => o.trim().length > 0), `Empty option in ${quiz.slug}: ${q.q}`)
    questions++
  }
}

const books = new Set(read('public/bible/books.json').map((b) => b.id))
const checkHref = (href, where) => {
  const m = href.match(/^\/bible\/([a-z0-9-]+)\/(\d+)$/)
  assert(m, `Unexpected verse link ${href} in ${where}`)
  assert(books.has(m[1]), `Unknown Bible book in ${href} (${where})`)
  const book = read(`public/bible/${m[1]}.json`)
  assert(Number(m[2]) >= 1 && Number(m[2]) <= book.chapters.length, `Chapter out of range in ${href} (${where})`)
}

for (const story of stories) {
  const card = storyMetaList.find((s) => s.slug === story.slug)
  assert(card, `Story card missing for ${story.slug}`)
  assert((story.paragraphs || []).length > 0, `Story without paragraphs: ${story.slug}`)
  assert(story.subtitle && story.scripture && story.moral, `Story ${story.slug} is incomplete`)
  if (story.memoryVerse) checkHref(story.memoryVerse.href, story.slug)
  for (const verse of story.verses || []) checkHref(verse.href, story.slug)
  for (const q of story.quiz || []) {
    assert(q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length, `Bad story quiz answer: ${story.slug}`)
  }
}

for (const study of studies) {
  assert(study.blocks.length > 0, `Study without content: ${study.slug}`)
  assert(study.excerpt.length > 40, `Short study excerpt: ${study.slug}`)
  assert(!/take our .{0,40}quiz/i.test(JSON.stringify(study.blocks)), `Platform call to action left in ${study.slug}`)
  assert(!/<[a-z/]/i.test(JSON.stringify(study.blocks)), `Raw HTML left in ${study.slug}`)
}
for (const answer of answers) {
  assert(answer.blocks.length > 0, `Answer without content: ${answer.slug}`)
  assert(!/<[a-z/]/i.test(JSON.stringify(answer.blocks)), `Raw HTML left in ${answer.slug}`)
}

const banned = /sparkles|✨/i
for (const file of ['src/imported/quiz-bank.ts', 'src/imported/stories.ts', 'src/imported/studies.ts', 'src/imported/answers.ts']) {
  assert(!banned.test(readFileSync(file, 'utf8')), `Banned icon or glyph in ${file}`)
}

let covered = 0
if (existsSync('dist/seo-manifest.json')) {
  const built = read('dist/seo-manifest.json')
  const routes = [
    '/quizzes',
    '/kids',
    '/studies',
    '/answers',
    ...[...quizSlugs].map((s) => '/quizzes/' + s),
    ...[...storySlugs].map((s) => '/kids/' + s),
    ...studies.map((s) => '/studies/' + s.slug),
    ...answers.map((a) => '/answers/' + a.slug),
  ]
  for (const route of routes) {
    assert(built[route], `Imported route missing from the build: ${route}`)
    covered++
  }
}

if (existsSync('.import/manifest.json')) {
  const manifest = read('.import/manifest.json')
  const known = new Set([...quizSlugs, ...storySlugs, ...studies.map((s) => s.slug), ...answers.map((a) => a.slug)])
  for (const item of manifest.items) {
    if (item.kind === 'story' && item.action === 'merged') continue
    const slug = item.route.split('/').pop()
    assert(known.has(slug), `Manifest item without matching content: ${slug}`)
  }
  console.log(`Manifest: ${manifest.items.length} source items traced, ${manifest.excluded?.length ?? 0} excluded.`)
}

console.log(
  `Imported content OK: ${quizzes.length} quizzes / ${questions} questions, ${stories.length} stories, ${studies.length} studies, ${answers.length} answers` +
    (covered ? `; ${covered} routes verified in the build.` : '.'),
)
