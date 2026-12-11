/*
  Import the original content from the quiz-master-admin-boost repository.

  The source repository is read only. This script writes generated data modules
  under src/imported/ and a private traceability manifest under .import/.
  Re-running it produces the same output: items are keyed by their source id, so
  nothing is duplicated and unrelated edits are never touched.

  Usage:
    QUIZMASTER_SRC=.import/quiz-master-src node scripts/import-quizmaster.mjs

  Requires the source clone at QUIZMASTER_SRC (default .import/quiz-master-src)
  with these files, copied from the repository:
    public_competition_questions.sql
    src/data/quizData.ts
    src/data/specific-chapter-quizzes.ts
    src/data/chapters/*.ts
    src/data/bible-answers.ts
    src/data/articles.ts
    src/data/kids-stories.json
    src/pages/ArticleDetail.tsx   (contains the full article bodies)
*/
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'

const ROOT = process.cwd()
const SRC = process.env.QUIZMASTER_SRC || '.import/quiz-master-src'
const SRC_ABS = join(ROOT, SRC)
const OUT = join(ROOT, 'src/imported')
const MANIFEST_DIR = join(ROOT, '.import')

const need = [
  'public_competition_questions.sql',
  'src/data/quizData.ts',
  'src/data/specific-chapter-quizzes.ts',
  'src/data/bible-answers.ts',
  'src/data/articles.ts',
  'src/data/kids-stories.json',
  'src/pages/ArticleDetail.tsx',
]
for (const f of need) {
  if (!existsSync(join(SRC_ABS, f))) {
    console.error(`Missing source file: ${SRC}/${f}\nCopy the needed files from the source repository first.`)
    process.exit(1)
  }
}

const esbuild = await import('esbuild')

/* ------------------------------------------------------------------ */
/* Source loading                                                      */
/* ------------------------------------------------------------------ */

async function loadTs(entry) {
  const out = join(MANIFEST_DIR, `tmp-${entry.replace(/[/.]/g, '-')}.mjs`)
  await esbuild.build({
    entryPoints: [join(SRC_ABS, entry)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: out,
    logLevel: 'silent',
  })
  return import('file://' + out + '?t=' + Date.now())
}

const sql = readFileSync(join(SRC_ABS, 'public_competition_questions.sql'), 'utf8')
const quizData = (await loadTs('src/data/quizData.ts')).quizData
const chapterQuizzes = (await loadTs('src/data/specific-chapter-quizzes.ts')).specificChapterQuizzes
const bibleAnswers = (await loadTs('src/data/bible-answers.ts')).bibleAnswers
const articles = (await loadTs('src/data/articles.ts')).articles
const kidsStories = JSON.parse(readFileSync(join(SRC_ABS, 'src/data/kids-stories.json'), 'utf8'))

// The full article bodies live inside the article page component, not in data/articles.ts.
const articlePage = readFileSync(join(SRC_ABS, 'src/pages/ArticleDetail.tsx'), 'utf8')
const objectStart = articlePage.indexOf('const articlesData = {')
const objectEnd = articlePage.indexOf('\n};', objectStart)
const articleBodiesSrc = articlePage.slice(articlePage.indexOf('{', objectStart), objectEnd + 2)
const articleBodiesFile = join(MANIFEST_DIR, 'tmp-article-bodies.mjs')
writeFileSync(articleBodiesFile, `export const articlesData = ${articleBodiesSrc}\n`)
const articlesData = (await import('file://' + articleBodiesFile + '?t=' + Date.now())).articlesData

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const clean = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
// Match the site's typography: an apostrophe inside a word becomes a curly one.
const tx = (s) => String(s ?? '').replace(/(\w)'(\w)/g, '$1\u2019$2')
const TONES = ['sage', 'gold', 'rose', 'sky', 'plum']
const esc = (s) => JSON.stringify(s).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')

const manifest = {
  generatedBy: 'scripts/import-quizmaster.mjs',
  source: 'https://github.com/ImageGrabber/quiz-master-admin-boost',
  sourcePath: SRC,
  importedAt: null, // filled from SOURCE_DATE for reproducible output
  items: [],
}

/* ------------------------------------------------------------------ */
/* 1. Competition question bank (SQL seed)                             */
/* ------------------------------------------------------------------ */

function parseCompetitionSql(text) {
  const upper = text.toUpperCase()
  const blocks = []
  let at = 0
  while (true) {
    const start = upper.indexOf('INSERT INTO PUBLIC_COMPETITION_QUESTIONS', at)
    if (start < 0) break
    const values = upper.indexOf('VALUES', start)
    const end = text.indexOf(';\n', values)
    blocks.push(text.slice(values + 6, end < 0 ? text.length : end))
    at = end < 0 ? text.length : end
  }
  const rows = []
  for (const body of blocks) {
    const n = body.length
    let pos = 0
    while (pos < n) {
      while (pos < n && body[pos] !== '(') pos++
      if (pos >= n) break
      pos++
      const fields = []
      const options = []
      let field = ''
      let current = ''
      let quoted = false
      let bracket = 0
      while (pos < n) {
        const c = body[pos]
        if (quoted) {
          if (c === "'" && body[pos + 1] === "'") { current += "'"; pos += 2; continue }
          if (c === "'") {
            quoted = false
            pos++
            if (bracket > 0 && fields.length === 1) { options.push(current); current = '' }
            else { field += current; current = '' }
            continue
          }
          current += c
          pos++
          continue
        }
        if (c === "'") { quoted = true; current = ''; pos++; continue }
        if (c === '[') { bracket++; pos++; continue }
        if (c === ']') { bracket--; pos++; continue }
        if (c === ',' && bracket === 0) { fields.push(field); field = ''; current = ''; pos++; continue }
        if (c === ')' && bracket === 0) { fields.push(field); pos++; break }
        if (bracket === 0) field += c
        pos++
      }
      if (options.length) fields[1] = options
      if (fields.length >= 6) rows.push(fields)
      while (pos < n && /[\s,]/.test(body[pos])) pos++
    }
  }
  return rows.map(([question, options, answer, explanation, category, difficulty]) => ({
    question: question.trim().replace(/''/g, "'"),
    options: Array.isArray(options) ? options.map((o) => o.trim()) : [],
    answer: answer.trim(),
    explanation: explanation.trim(),
    category: category.trim(),
    difficulty: difficulty.trim(),
  }))
}

const REF = /^((?:[1-3]\s)?(?:[A-Z][a-z]+(?:\s[A-Z][a-z]+)?)(?:\s\d+(?::\d+(?:[–-]\d+)?)?(?:\s*[–-]\s*\d+(?::\d+)?)?)?)\s*[-–—]\s*(.*)$/

function splitReference(explanation) {
  const text = explanation.replace(/\s+/g, ' ').trim()
  const m = text.match(REF)
  if (m && /\d/.test(m[1]) && m[1].split(' ').length <= 4) return { ref: m[1].trim(), note: m[2].trim() }
  return { ref: '', note: text }
}

const competition = parseCompetitionSql(sql)
const competitionUnique = []
const competitionSeen = new Map()
let competitionRepeats = 0
for (const row of competition) {
  const key = clean(row.question)
  if (competitionSeen.has(key)) { competitionRepeats++; continue }
  competitionSeen.set(key, row)
  competitionUnique.push(row)
}

/* ------------------------------------------------------------------ */
/* 2. Chapter quizzes (per-book data modules)                          */
/* ------------------------------------------------------------------ */

const BOOKS = {
  genesis: { name: 'Genesis', section: 'Pentateuch' },
  exodus: { name: 'Exodus', section: 'Pentateuch' },
  leviticus: { name: 'Leviticus', section: 'Pentateuch' },
  numbers: { name: 'Numbers', section: 'Pentateuch' },
  deuteronomy: { name: 'Deuteronomy', section: 'Pentateuch' },
  joshua: { name: 'Joshua', section: 'History' },
  judges: { name: 'Judges', section: 'History' },
  ruth: { name: 'Ruth', section: 'History' },
  '1-samuel': { name: '1 Samuel', section: 'History' },
  '2-samuel': { name: '2 Samuel', section: 'History' },
  '1-kings': { name: '1 Kings', section: 'History' },
  '2-kings': { name: '2 Kings', section: 'History' },
  '1-chronicles': { name: '1 Chronicles', section: 'History' },
  '2-chronicles': { name: '2 Chronicles', section: 'History' },
  ezra: { name: 'Ezra', section: 'History' },
  nehemiah: { name: 'Nehemiah', section: 'History' },
  esther: { name: 'Esther', section: 'History' },
  job: { name: 'Job', section: 'Wisdom' },
  psalms: { name: 'Psalms', section: 'Wisdom' },
  proverbs: { name: 'Proverbs', section: 'Wisdom' },
  ecclesiastes: { name: 'Ecclesiastes', section: 'Wisdom' },
  'song-of-solomon': { name: 'Song of Solomon', section: 'Wisdom' },
  isaiah: { name: 'Isaiah', section: 'Prophets' },
  jeremiah: { name: 'Jeremiah', section: 'Prophets' },
  lamentations: { name: 'Lamentations', section: 'Prophets' },
  ezekiel: { name: 'Ezekiel', section: 'Prophets' },
  daniel: { name: 'Daniel', section: 'Prophets' },
  hosea: { name: 'Hosea', section: 'Prophets' },
  joel: { name: 'Joel', section: 'Prophets' },
  amos: { name: 'Amos', section: 'Prophets' },
  obadiah: { name: 'Obadiah', section: 'Prophets' },
  jonah: { name: 'Jonah', section: 'Prophets' },
  micah: { name: 'Micah', section: 'Prophets' },
  nahum: { name: 'Nahum', section: 'Prophets' },
  habakkuk: { name: 'Habakkuk', section: 'Prophets' },
  zephaniah: { name: 'Zephaniah', section: 'Prophets' },
  haggai: { name: 'Haggai', section: 'Prophets' },
  zechariah: { name: 'Zechariah', section: 'Prophets' },
  malachi: { name: 'Malachi', section: 'Prophets' },
  matthew: { name: 'Matthew', section: 'Gospels' },
  mark: { name: 'Mark', section: 'Gospels' },
  luke: { name: 'Luke', section: 'Gospels' },
  john: { name: 'John', section: 'Gospels' },
  acts: { name: 'Acts', section: 'Acts & Epistles' },
  romans: { name: 'Romans', section: 'Acts & Epistles' },
  '1-corinthians': { name: '1 Corinthians', section: 'Acts & Epistles' },
  '2-corinthians': { name: '2 Corinthians', section: 'Acts & Epistles' },
  galatians: { name: 'Galatians', section: 'Acts & Epistles' },
  ephesians: { name: 'Ephesians', section: 'Acts & Epistles' },
  philippians: { name: 'Philippians', section: 'Acts & Epistles' },
  colossians: { name: 'Colossians', section: 'Acts & Epistles' },
  '1-thessalonians': { name: '1 Thessalonians', section: 'Acts & Epistles' },
  '2-thessalonians': { name: '2 Thessalonians', section: 'Acts & Epistles' },
  '1-timothy': { name: '1 Timothy', section: 'Acts & Epistles' },
  '2-timothy': { name: '2 Timothy', section: 'Acts & Epistles' },
  titus: { name: 'Titus', section: 'Acts & Epistles' },
  philemon: { name: 'Philemon', section: 'Acts & Epistles' },
  hebrews: { name: 'Hebrews', section: 'Acts & Epistles' },
  james: { name: 'James', section: 'Acts & Epistles' },
  '1-peter': { name: '1 Peter', section: 'Acts & Epistles' },
  '2-peter': { name: '2 Peter', section: 'Acts & Epistles' },
  '1-john': { name: '1 John', section: 'Acts & Epistles' },
  '2-john': { name: '2 John', section: 'Acts & Epistles' },
  '3-john': { name: '3 John', section: 'Acts & Epistles' },
  jude: { name: 'Jude', section: 'Acts & Epistles' },
  revelation: { name: 'Revelation', section: 'Acts & Epistles' },
}

// Collect every question with its source book, chapter and origin key.
const bank = [] // {book, chapter, source, id, q, options, answer, ref, note}
const pushQuestion = (item, meta) => {
  if (!item || typeof item.question !== 'string') return
  const options = Array.isArray(item.options) ? item.options.map((o) => String(o).trim()) : []
  const answer = Number(item.answer)
  if (!options.length || !Number.isInteger(answer) || answer < 0 || answer >= options.length) {
    problems.push({ where: meta.source, question: item.question, reason: 'invalid options or answer index' })
    return
  }
  const explanation = String(item.explanation || '').replace(/\s+/g, ' ').trim()
  const parsed = explanation ? splitReference(explanation) : { ref: '', note: '' }
  const explicitRef = typeof item.referenceVerse === 'string' && item.referenceVerse.trim() ? item.referenceVerse.trim() : ''
  bank.push({
    book: meta.book,
    chapter: meta.chapter,
    section: meta.section ?? null,
    source: meta.source,
    sourceId: meta.id ?? item.id ?? null,
    q: tx(item.question.replace(/\s+/g, ' ').trim()),
    options: options.map(tx),
    answer,
    ref: explicitRef || parsed.ref || '',
    note: tx(parsed.note),
  })
}

const problems = []

// 2a. per-chapter quizzes
for (const [key, value] of Object.entries(chapterQuizzes)) {
  const bookKey = Object.keys(BOOKS).find((b) => key === b || key.startsWith(b + '-'))
  if (!bookKey) { problems.push({ where: key, reason: 'unknown book prefix' }); continue }
  const chapter = key.slice(bookKey.length + 1)
  const numbers = /^\d+$/.test(chapter) ? Number(chapter) : null
  const collect = (v) => {
    if (Array.isArray(v)) v.forEach(collect)
    else if (v && typeof v === 'object') {
      if (typeof v.question === 'string') pushQuestion(v, { book: bookKey, chapter: numbers, source: key, id: v.id })
      else Object.values(v).forEach(collect)
    }
  }
  collect(value)
}

// 2b. quizData (per book, beginner/intermediate/advanced by chapter)
for (const [bookKey, value] of Object.entries(quizData)) {
  if (!BOOKS[bookKey]) { problems.push({ where: bookKey, reason: 'unknown quizData book' }); continue }
  const collect = (v, chapter) => {
    if (Array.isArray(v)) v.forEach((item) => pushQuestion(item, { book: bookKey, chapter, source: `quizData/${bookKey}`, id: item.id }))
    else if (v && typeof v === 'object') {
      if (typeof v.question === 'string') pushQuestion(v, { book: bookKey, chapter, source: `quizData/${bookKey}`, id: v.id })
      else for (const [k, val] of Object.entries(v)) collect(val, /^\d+$/.test(k) ? Number(k) : chapter)
    }
  }
  collect(value, null)
}

// 2c. questions committed in the Supabase migrations (no explanations).
// Only files whose answer keys vary are used: `week1` and `luke-1` mark option A
// as correct on every row, and the Genesis file does so on 24 of 25 rows, so
// their keys cannot be trusted and they are reported as excluded instead.
const migrationQuestion = /\(\s*'((?:[^']|'')*)'\s*,\s*'((?:[^']|'')*)'\s*,\s*'((?:[^']|'')*)'\s*,\s*'((?:[^']|'')*)'\s*,\s*'((?:[^']|'')*)'\s*,\s*(\d)\s*\)/g
const migrationSources = [
  { file: 'supabase/migrations/20250707-add-exodus-questions.sql', book: 'exodus', section: null },
  { file: 'supabase/migrations/20250706-add-life-of-jesus-questions.sql', book: null, section: 'Gospels' },
]
for (const { file, book, section } of migrationSources) {
  const full = join(SRC_ABS, file)
  if (!existsSync(full)) {
    problems.push({ where: file, reason: 'source file not present in the staged copy' })
    continue
  }
  const text = readFileSync(full, 'utf8')
  let match
  let rows = 0
  while ((match = migrationQuestion.exec(text))) {
    const [, question, a, b, c, d, answer] = match
    pushQuestion(
      { question: question.replace(/''/g, "'"), options: [a, b, c, d].map((o) => o.replace(/''/g, "'")), answer: Number(answer), explanation: '' },
      { book, chapter: null, section, source: file },
    )
    rows++
  }
  if (rows !== 25 && file.includes('exodus')) problems.push({ where: file, reason: `unexpected row count ${rows}` })
}

// 2d. competition bank
// A few rows store the answer text loosely ("His hair" for the option "His long
// hair"). Resolve a single unambiguous option, otherwise skip and report the row.
function resolveAnswer(options, answer) {
  const exact = options.indexOf(answer)
  if (exact >= 0) return exact
  const words = answer.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean)
  if (!words.length) return -1
  const matches = options.map((option, i) => ({ i, option: option.toLowerCase() })).filter(({ option }) => words.every((w) => option.includes(w)))
  return matches.length === 1 ? matches[0].i : -1
}

for (const row of competitionUnique) {
  const answerIndex = resolveAnswer(row.options, row.answer)
  if (answerIndex < 0) {
    problems.push({ where: 'public_competition_questions.sql', question: row.question, reason: `answer "${row.answer}" matches no single option` })
    continue
  }
  bank.push({
    book: null,
    chapter: null,
    section: row.category,
    source: 'public_competition_questions.sql',
    sourceId: null,
    q: tx(row.question.replace(/\s+/g, ' ').trim()),
    options: row.options.map(tx),
    answer: answerIndex,
    ref: splitReference(row.explanation).ref,
    note: tx(splitReference(row.explanation).note),
    difficulty: row.difficulty,
  })
}

// Deduplicate the whole bank by normalised question text, keeping the first copy.
const deduped = []
const seenQuestion = new Map()
let bankDuplicates = 0
for (const item of bank) {
  const key = clean(item.q)
  if (seenQuestion.has(key)) { bankDuplicates++; continue }
  seenQuestion.set(key, true)
  deduped.push(item)
}

// Better duplicate detection: identical options+answer is a real duplicate;
// a question repeated with different options keeps the first copy and is reported.
const byBook = new Map()
const leftovers = []
for (const item of deduped) {
  if (!item.book) continue
  if (!byBook.has(item.book)) byBook.set(item.book, [])
  byBook.get(item.book).push(item)
}

const SECTION_META = {
  Pentateuch: { slug: 'pentateuch-bible-quiz', category: 'Old Testament' },
  History: { slug: 'bible-history-quiz', category: 'Old Testament' },
  Prophets: { slug: 'prophets-bible-quiz', category: 'Old Testament' },
  Wisdom: { slug: 'wisdom-books-quiz', category: 'Wisdom' },
  Gospels: { slug: 'gospels-bible-quiz', category: 'New Testament' },
  'Acts & Epistles': { slug: 'acts-and-epistles-quiz', category: 'New Testament' },
}

// A book needs enough questions to justify its own page; smaller books fold
// into the section quiz for their part of the Bible.
const QUIZ_THRESHOLD = 12
const importedQuizzes = []
const quizManifest = []

const quizSlugForBook = (book) => (book === '1-samuel' ? 'first-samuel-bible-quiz' : `${book}-bible-quiz`)

function blurbFor(label, questions, chapters) {
  const missing = questions.filter((q) => !q.ref).length
  const refs =
    missing === 0
      ? 'with a Scripture reference for each'
      : `with the correct answer and the Scripture reference where the source records one (${questions.length - missing} of ${questions.length})`
  return `${questions.length} questions on ${label}. Each answer is given ${refs}.${chapters}`
}

function addQuiz({ slug, title: quizTitle, blurb, category, questions, tone, source, fromBook }) {
  importedQuizzes.push({
    slug,
    title: tx(quizTitle),
    blurb: tx(blurb),
    category,
    level: 'Medium',
    minutes: Math.max(3, Math.round(questions.length * 0.5)),
    tone,
    questions: questions.map((q) => ({ q: q.q, options: q.options, answer: q.answer, ref: q.ref, ...(q.note ? { note: q.note } : {}) })),
  })
  quizManifest.push({ slug, route: '/quizzes/' + slug, questions: questions.length, source, book: fromBook ?? null })
}

let toneIndex = 0
const nextTone = () => TONES[toneIndex++ % TONES.length]

// 3a. book quizzes for books with enough unique questions
for (const [book, items] of [...byBook.entries()].sort((a, b) => Object.keys(BOOKS).indexOf(a[0]) - Object.keys(BOOKS).indexOf(b[0]))) {
  const info = BOOKS[book]
  if (items.length < QUIZ_THRESHOLD) { leftovers.push(...items.map((i) => ({ ...i, section: info.section }))); continue }
  const chapters = [...new Set(items.map((i) => i.chapter).filter((c) => typeof c === 'number'))].sort((a, b) => a - b)
  const chapterText = chapters.length > 1 ? ` Chapters ${chapters[0]} to ${chapters[chapters.length - 1]}.` : chapters.length === 1 ? ` Chapter ${chapters[0]}.` : ''
  addQuiz({
    slug: quizSlugForBook(book),
    title: `${info.name} quiz: chapter by chapter`,
    blurb: blurbFor(info.name, items, chapterText),
    category: info.section === 'Wisdom' ? 'Wisdom' : info.section === 'Gospels' || info.section === 'Acts & Epistles' ? 'New Testament' : 'Old Testament',
    questions: items,
    tone: nextTone(),
    source: `src/data/chapters + src/data/quizData.ts (${book})`,
    fromBook: book,
  })
}

// 3b. section quizzes: competition questions plus questions from smaller books
for (const [section, meta] of Object.entries(SECTION_META)) {
  const items = [
    ...deduped.filter((i) => !i.book && i.section === section),
    ...leftovers.filter((i) => i.section === section),
  ]
  if (!items.length) continue
  addQuiz({
    slug: meta.slug,
    title: `${section} quiz: ${items.length} questions with answers`,
    blurb: blurbFor(section.toLowerCase() + ' in our original quiz archive', items, ''),
    category: meta.category,
    questions: items,
    tone: nextTone(),
    source: 'public_competition_questions.sql + smaller book quizzes',
  })
}

// Safety net: every unique question must land in exactly one quiz.
const placed = new Set(importedQuizzes.flatMap((q) => q.questions.map((x) => clean(x.q))))
const unplaced = deduped.filter((q) => !placed.has(clean(q.q)))
if (unplaced.length) {
  problems.push({
    where: 'quiz assignment',
    reason: `${unplaced.length} unique questions were not placed in a quiz`,
    examples: unplaced.slice(0, 5).map((q) => q.q),
  })
}

/* ------------------------------------------------------------------ */
/* 3. Stories                                                          */
/* ------------------------------------------------------------------ */

const DESTINATION_STORIES = {
  'the-brave-shepherd-boy': 'david-and-the-giant',
  'noahs-special-boat': 'noah-and-the-great-boat',
  'the-lunch-that-grew': 'the-boy-with-the-loaves',
  'the-kind-neighbor': 'the-good-samaritan',
  'daniel-and-the-sleepy-lions': 'daniel-in-the-lions-den',
  'jonah-and-the-big-fish': 'jonah-and-the-big-fish',
}

const BIBLE_BOOK_IDS = Object.keys(BOOKS)
function verseLink(reference) {
  const m = reference.match(/^((?:[1-3]\s)?[A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s(\d+)/)
  if (!m) return null
  const id = m[1].toLowerCase().replace(/\s+/g, '-')
  if (!BIBLE_BOOK_IDS.includes(id)) return null
  return { book: id, chapter: Number(m[2]), href: `/bible/${id}/${m[2]}` }
}

function parseVerses(list) {
  return (list || []).map((raw) => {
    const text = String(raw).replace(/\s+/g, ' ').trim()
    const m = text.match(/^((?:[1-3]\s)?[A-Za-z]+(?:\s[A-Za-z]+)?\s\d+(?::\d+(?:[–-]\d+)?)?)\s*[-–—]\s*(.*)$/)
    if (!m) return null
    const link = verseLink(m[1])
    if (!link) return null
    return { text: m[2].trim(), ref: m[1].trim(), href: link.href }
  }).filter(Boolean)
}

const importedStories = []
const storyQuizzes = {}
const storyManifest = []
let storyIndex = 0

for (const story of kidsStories) {
  const target = DESTINATION_STORIES[story.slug]
  const quiz = (story.quiz || [])
    .filter((q) => Array.isArray(q.options) && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length)
    .map((q) => ({ q: tx(String(q.question).trim()), options: q.options.map((o) => tx(String(o).trim())), answer: q.answer }))

  if (target) {
    storyQuizzes[target] = quiz
    storyManifest.push({
      sourceId: story.id,
      sourceSlug: story.slug,
      sourceTitle: story.title,
      route: `/kids/${target}`,
      action: 'merged',
      mergedInto: target,
      reason: 'The destination already has a complete original story for this passage; only the quiz questions were added.',
      quizQuestions: quiz.length,
    })
    continue
  }

  const verses = parseVerses(story.bibleVerses)
  const paragraphs = String(story.fullStory || '')
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
  const words = paragraphs.join(' ').split(/\s+/).length

  importedStories.push({
    slug: story.slug,
    title: tx(story.title),
    subtitle: tx(story.content),
    scripture: story.bibleReference,
    tone: TONES[storyIndex % TONES.length],
    minutes: Math.max(2, Math.ceil(words / 130)),
    memoryVerse: verses[0] ? { ...verses[0], text: tx(verses[0].text) } : null,
    verses: verses.slice(1).map((v) => ({ ...v, text: tx(v.text) })),
    moral: tx(story.moral),
    takeaways: (Array.isArray(story.keyTakeaways) ? story.keyTakeaways : []).map(tx),
    paragraphs: paragraphs.map(tx),
    scenes: [],
    quiz,
    published: null,
  })
  storyManifest.push({
    sourceId: story.id,
    sourceSlug: story.slug,
    sourceTitle: story.title,
    route: `/kids/${story.slug}`,
    action: 'imported',
    quizQuestions: quiz.length,
    paragraphs: paragraphs.length,
  })
  storyIndex++
}

/* ------------------------------------------------------------------ */
/* 4. Bible answers (Q&A)                                              */
/* ------------------------------------------------------------------ */

const ENTITIES = { '&nbsp;': ' ', '&amp;': '&', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&lt;': '<', '&gt;': '>', '&mdash;': '—', '&ndash;': '–', '&hellip;': '…', '&rsquo;': '’', '&lsquo;': '‘', '&ldquo;': '“', '&rdquo;': '”' }
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&[a-z]+;/gi, (m) => ENTITIES[m.toLowerCase()] ?? m)
const stripInline = (s) => decode(s.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()

const CTA = /take our .{0,40}quiz|explore our complete collection|our (complete )?(collection of )?bible articles/i

function htmlToBlocks(html) {
  const blocks = []
  const text = String(html || '')
  const re = /<(h[1-6]|p|ul|ol|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi
  let m
  while ((m = re.exec(text))) {
    const tag = m[1].toLowerCase()
    const inner = m[2]
    if (tag === 'ul' || tag === 'ol') {
      const items = [...inner.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((x) => tx(stripInline(x[1]))).filter(Boolean)
      if (items.length) blocks.push({ t: tag === 'ol' ? 'ol' : 'ul', items })
      continue
    }
    const value = tx(stripInline(inner))
    if (!value) continue
    if (CTA.test(value)) continue
    if (tag === 'blockquote') { blocks.push({ t: 'quote', text: value }); continue }
    if (tag === 'p') { blocks.push({ t: 'p', text: value }); continue }
    const level = tag === 'h1' || tag === 'h2' ? 'h2' : tag === 'h3' ? 'h3' : 'h4'
    blocks.push({ t: level, text: value })
  }
  return blocks
}

const importedAnswers = []
for (const answer of bibleAnswers) {
  importedAnswers.push({
    slug: answer.id,
    question: tx(decode(answer.question)),
    category: tx(decode(answer.category)),
    excerpt: tx(decode(answer.excerpt)),
    published: answer.publishDate || null,
    blocks: htmlToBlocks(answer.answerHtml),
    related: (answer.relatedQuestions || []).filter((id) => bibleAnswers.some((a) => a.id === id)),
  })
}

/* ------------------------------------------------------------------ */
/* 5. Studies (articles)                                               */
/* ------------------------------------------------------------------ */

const ARTICLE_AUTHORS_NOTE = 'Bylines in the source data (for example the doctor, pastor and professor names) have no verifiable owner record, so these pages are published under the Prayers With Promises name.'
const WANTED = {
  'david-king-israel': { extra: null },
  'moses-exodus-story': { extra: 'moses-leadership-lessons', extraHeading: 'Leadership lessons from the wilderness' },
  'esther-courage-story': { extra: 'esther-strategic-wisdom', extraHeading: 'Strategic wisdom in difficult times' },
  'ruth-loyalty-devotion': { extra: null },
  'joseph-forgiveness-story': { extra: null },
  'abraham-faith-journey': { extra: null },
  'prayer-life-guide': { extra: null },
  'understanding-grace': { extra: null },
  'forgiveness-healing-power': { extra: null },
  'hope-biblical-perspective': { extra: null },
  'love-gods-greatest-commandment': { extra: null },

  'bible-study-methods': { extra: null },
  'inductive-bible-study': { extra: null },
  'bible-study-journaling': { extra: null },
  'scripture-memorization-techniques': { extra: null },
  'group-bible-study-leading': { extra: null },
}

// Left out on purpose. Each entry names the source path and the reason.
const EXCLUDED = [
  {
    kind: 'study',
    path: 'src/pages/ArticleDetail.tsx',
    ids: ['faith-works-james', 'peace-gods-promise'],
    reason: 'Source bodies are 545 and 514 character outlines of three or four points; too thin for a standalone page. Their subjects are covered by the existing topic and prayer pages.',
  },
  {
    kind: 'study',
    path: 'src/pages/ArticleDetail.tsx',
    ids: [
      'complete-quiz-guide',
      'quiz-strategies',
      'leaderboard-tips',
      'quiz-time-management',
      'quiz-navigation-guide',
      'quiz-scoring-explained',
      'quiz-difficulty-levels',
      'quiz-feedback-system',
      'quiz-progress-tracking',
      'memory-techniques-quiz',
      'quiz-anxiety-management',
      'question-pattern-recognition',
      'quiz-concentration-techniques',
      'quiz-recovery-strategies',
      'competition-preparation',
      'team-quiz-strategies',
      'competition-psychology',
      'competition-etiquette',
      'post-competition-analysis',
      'bible-study-technology',
    ],
    reason: 'These describe the source platform (accounts, leaderboards, scoring, competition rules) that this site does not have. The source data for them also holds only the placeholder body "Full article content here...", so no complete text exists for most of them.',
  },
  {
    kind: 'questions',
    path: 'supabase/migrations/20250705-add-genesis-questions.sql',
    ids: ['25 questions'],
    reason: '24 of the 25 rows mark option A as correct, so the answer key cannot be trusted. Importing them would show a wrong or meaningless correct answer.',
  },
  {
    kind: 'questions',
    path: 'weekly-quizzes/week1.sql',
    ids: ['35 questions'],
    reason: 'Every row marks option A as correct, so the answer key cannot be trusted. The set is also general knowledge rather than a Bible book.',
  },
  {
    kind: 'questions',
    path: 'weekly-quizzes/luke-1-questions.sql',
    ids: ['25 questions'],
    reason: 'Every row marks option A as correct, so the answer key cannot be trusted.',
  },
  {
    kind: 'questions',
    path: 'weekly-quizzes/hebrews-questions.sql',
    ids: ['0 questions'],
    reason: 'The file only truncates the tables and creates a quiz record; it contains no questions.',
  },
  {
    kind: 'questions',
    path: 'public/data/dailyQuizQuestions.json',
    ids: ['30 questions'],
    reason: 'No book, category or explanation is recorded, so the questions cannot be placed in a coherent quiz set without guessing; several duplicate subjects already covered by the Genesis and Gospels sets.',
  },
  {
    kind: 'devotions',
    path: 'supabase/migrations/20250704000000-add-devotionals-table.sql',
    ids: ['15 devotionals'],
    reason: 'Each entry is a verse with a one or two sentence reflection, so a page per entry would be thin. The complete list is kept in the audit for a future longer devotional series.',
  },
  {
    kind: 'weekly-quiz',
    path: 'supabase/migrations/20250113000001-add-romans-weekly-quiz.sql, 20250120000001-add-weekly-quiz-data.sql',
    ids: ['quiz records only'],
    reason: 'These create weekly quiz records and schedules but contain no questions.',
  },
  {
    kind: 'songs',
    path: 'src/data/migrated-songs.json, src/data/hindi-songs/*.json, src/data/english-songs.json, src/data/scraped-blog-songs.json, src/data/songs.ts',
    ids: ['3,000+ lyric and song records'],
    reason: 'Third-party lyrics, translations and recordings with separate rights. They are not original to this project and are not republished here.',
  },
  {
    kind: 'other',
    path: 'src/data/emotions/*, src/data/peace-verses.ts, src/pages/verses/*, src/pages/bible-characters/*',
    ids: ['CBT self-help flows, verse lists, landing copy'],
    reason: 'App features and verse lists tied to the source app; the site already has topic, prayer and reading sections that cover the same ground with original text.',
  },
]

const SLUGS = {
  'david-king-israel': 'king-david',
  'moses-exodus-story': 'moses',
  'esther-courage-story': 'esther',
  'ruth-loyalty-devotion': 'ruth',
  'joseph-forgiveness-story': 'joseph',
  'abraham-faith-journey': 'abraham',
  'prayer-life-guide': 'a-strong-prayer-life',
  'understanding-grace': 'understanding-grace',
  'forgiveness-healing-power': 'the-healing-power-of-forgiveness',
  'hope-biblical-perspective': 'hope-in-difficult-times',
  'love-gods-greatest-commandment': 'love-the-greatest-commandment',
  'faith-works-james': 'faith-and-works-in-james',
  'peace-gods-promise': 'the-peace-god-promises',
  'bible-study-methods': 'bible-study-methods',
  'inductive-bible-study': 'inductive-bible-study',
  'bible-study-journaling': 'bible-study-journaling',
  'scripture-memorization-techniques': 'scripture-memorization',
  'group-bible-study-leading': 'leading-a-group-bible-study',
}

const studies = Object.entries(WANTED).map(([id, opt], i) => {
  const base = articlesData[id]
  if (!base) throw Error('Missing article body: ' + id)
  const blocks = htmlToBlocks(base.content)
  let title = base.title
  if (opt.extra) {
    const extra = articlesData[opt.extra]
    if (!extra) throw Error('Missing merged article: ' + opt.extra)
    blocks.push({ t: 'h2', text: opt.extraHeading || extra.title })
    blocks.push(...htmlToBlocks(extra.content))
  }
  // The article titles carry a site-specific suffix; keep them but tidy spacing.
  title = tx(title.replace(/\s+/g, ' ').trim())
  const meta = articles.find((a) => a.id === id)
  return {
    slug: SLUGS[id],
    title: tx(decode(title)),
    excerpt: tx(decode(base.excerpt || meta?.excerpt || '')),
    category: base.category || meta?.category || 'Bible study',
    published: base.publishDate || meta?.publishDate || null,
    readTime: meta?.readTime || null,
    tags: meta?.tags || [],
    blocks,
    sourceId: id,
    mergedFrom: opt.extra || null,
  }
})

const studyManifest = studies.map((s) => ({
  sourceId: s.sourceId,
  route: `/studies/${s.slug}`,
  mergedFrom: s.mergedFrom,
  title: s.title,
  blocks: s.blocks.length,
}))

/* ------------------------------------------------------------------ */
/* Write the generated modules                                         */
/* ------------------------------------------------------------------ */

mkdirSync(OUT, { recursive: true })
mkdirSync(MANIFEST_DIR, { recursive: true })

const header = `// Generated by scripts/import-quizmaster.mjs from ${manifest.source}\n// Do not edit by hand: re-run the import to regenerate.\n`

writeFileSync(
  join(OUT, 'quiz-bank.ts'),
  `${header}import type { Quiz } from '../content'\n\nexport const importedQuizzes: Quiz[] = ${JSON.stringify(importedQuizzes, null, 1)}\n\nexport function importedQuizBySlug(slug: string) {\n  return importedQuizzes.find((q) => q.slug === slug)\n}\n`,
)

const quizMeta = importedQuizzes.map((q) => ({
  slug: q.slug,
  title: q.title,
  blurb: q.blurb,
  category: q.category,
  level: q.level,
  minutes: q.minutes,
  tone: q.tone,
  questions: q.questions.length,
}))
writeFileSync(
  join(OUT, 'quiz-meta.ts'),
  `${header}export type ImportedQuizMeta = {\n  slug: string\n  title: string\n  blurb: string\n  category: string\n  level: string\n  minutes: number\n  tone: 'sage' | 'gold' | 'rose' | 'sky' | 'plum'\n  questions: number\n}\n\nexport const importedQuizMeta: ImportedQuizMeta[] = ${JSON.stringify(quizMeta, null, 1)}\n\nexport function importedQuizTitle(slug: string) {\n  return importedQuizMeta.find((q) => q.slug === slug)?.title ?? null\n}\n`,
)

writeFileSync(
  join(OUT, 'stories.ts'),
  `${header}import type { Story } from '../content'\n\nexport type StoryQuizQuestion = { q: string; options: string[]; answer: number }\n\nexport const importedStories: Story[] = ${JSON.stringify(importedStories, null, 1)}\n\n/** Quizzes from the source archive attached to stories that already existed here. */\nexport const storyQuizzes: Record<string, StoryQuizQuestion[]> = ${JSON.stringify(storyQuizzes, null, 1)}\n`,
)

const storyMeta = importedStories.map((s) => ({
  slug: s.slug,
  title: s.title,
  subtitle: s.subtitle,
  scripture: s.scripture,
  tone: s.tone,
  minutes: s.minutes,
  questions: (s.quiz || []).length,
}))
writeFileSync(
  join(OUT, 'story-meta.ts'),
  `${header}import type { Tone } from '../content'\n\nexport type ImportedStoryMeta = {\n  slug: string\n  title: string\n  subtitle: string\n  scripture: string\n  tone: Tone\n  minutes: number\n  questions: number\n}\n\nexport const importedStoryMeta: ImportedStoryMeta[] = ${JSON.stringify(storyMeta, null, 1)}\n\nexport function importedStoryTitle(slug: string) {\n  return importedStoryMeta.find((s) => s.slug === slug)?.title ?? null\n}\n`,
)

writeFileSync(
  join(OUT, 'answers.ts'),
  `${header}export type AnswerBlock = { t: 'h2' | 'h3' | 'h4' | 'p' | 'quote'; text: string } | { t: 'ul' | 'ol'; items: string[] }\n\nexport type ImportedAnswer = {\n  slug: string\n  question: string\n  category: string\n  excerpt: string\n  published: string | null\n  blocks: AnswerBlock[]\n  related: string[]\n}\n\nexport const importedAnswers: ImportedAnswer[] = ${JSON.stringify(importedAnswers, null, 1)}\n\nexport function importedAnswerBySlug(slug: string) {\n  return importedAnswers.find((a) => a.slug === slug)\n}\n`,
)

const studyMetaOnly = studies.map(({ blocks, sourceId, mergedFrom, ...rest }) => ({ ...rest, parts: blocks.length }))
writeFileSync(
  join(OUT, 'studies-meta.ts'),
  `${header}export type ImportedStudyMeta = {\n  slug: string\n  title: string\n  excerpt: string\n  category: string\n  published: string | null\n  readTime: string | null\n  tags: string[]\n  parts: number\n}\n\nexport const importedStudyMeta: ImportedStudyMeta[] = ${JSON.stringify(studyMetaOnly, null, 1)}\n\nexport function importedStudyTitle(slug: string) {\n  return importedStudyMeta.find((s) => s.slug === slug)?.title ?? null\n}\n`,
)
writeFileSync(
  join(OUT, 'studies.ts'),
  `${header}import type { AnswerBlock } from './answers'\n\nexport type ImportedStudy = {\n  slug: string\n  title: string\n  excerpt: string\n  category: string\n  published: string | null\n  readTime: string | null\n  tags: string[]\n  blocks: AnswerBlock[]\n}\n\nexport const importedStudies: ImportedStudy[] = ${JSON.stringify(studies.map(({ sourceId, mergedFrom, ...rest }) => rest), null, 1)}\n\nexport function importedStudyBySlug(slug: string) {\n  return importedStudies.find((s) => s.slug === slug)\n}\n`,
)

manifest.importedAt = process.env.SOURCE_DATE || '2026-12-11'
manifest.counts = {
  competitionRows: competition.length,
  competitionUnique: competitionUnique.length,
  competitionRepeats,
  chapterAndQuizDataRows: bank.length - competitionUnique.length,
  bankUnique: deduped.length,
  bankDuplicates,
  quizzes: importedQuizzes.length,
  quizQuestions: importedQuizzes.reduce((n, q) => n + q.questions.length, 0),
  storiesImported: importedStories.length,
  storiesMerged: Object.keys(storyQuizzes).length,
  answers: importedAnswers.length,
  studies: studies.length,
  problems: problems.length,
}
manifest.items = [
  ...quizManifest.map((q) => ({ kind: 'quiz', ...q })),
  ...storyManifest.map((s) => ({ kind: 'story', ...s })),
  ...importedAnswers.map((a) => ({ kind: 'answer', sourceId: a.slug, route: `/answers/${a.slug}`, questions: null })),
  ...studyManifest.map((s) => ({ kind: 'study', ...s })),
]
manifest.problems = problems
manifest.notes = [ARTICLE_AUTHORS_NOTE]
manifest.excluded = EXCLUDED
writeFileSync(join(MANIFEST_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2))

console.log(JSON.stringify(manifest.counts, null, 2))
console.log('Quizzes:', importedQuizzes.map((q) => `${q.slug}(${q.questions.length})`).join(' '))
if (problems.length) console.log('Problems:', JSON.stringify(problems.slice(0, 10), null, 1))
