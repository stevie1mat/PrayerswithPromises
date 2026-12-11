/*
  Reading plan definitions. A plan is a target number of days plus an order
  of books; `buildPlan` spreads the chapters over the days and groups them
  into readable ranges. No account and no stored schedule: the browser keeps
  only the day numbers you have marked.
*/
import type { BookMeta } from './bible'

export type PlanTone = 'sage' | 'gold' | 'rose' | 'sky' | 'plum'

export type PlanDef = {
  slug: string
  title: string
  blurb: string
  intro: string
  commitment: string
  days: number
  tone: PlanTone
  order: 'canonical' | 'new-testament' | 'gospels' | 'psalms' | 'proverbs' | 'custom'
  custom?: { book: string; from: number; to: number }[][]
}

export type Reading = { book: string; from: number; to: number }
export type PlanDay = { day: number; readings: Reading[] }

export const plans: PlanDef[] = [
  {
    slug: 'bible-in-a-year',
    title: 'The Bible in a year',
    blurb: 'Every chapter, in order, in about fifteen minutes a day.',
    intro:
      'The whole King James Bible, Genesis to Revelation, read in the order it is printed. Most days are three or four chapters, which is roughly fifteen minutes. Miss a day and the next one is still waiting; the plan does not fall apart.',
    commitment: '365 days · about 15 minutes a day',
    days: 365,
    tone: 'sage',
    order: 'canonical',
  },
  {
    slug: 'chronological-bible',
    title: 'The Bible in a year, in order of events',
    blurb: 'The same 365 days, arranged the way the story happened.',
    intro:
      'A traditional chronological order: Job beside the patriarchs, the psalms beside David, the prophets beside the kings, and the letters beside Acts. Dates are approximate, and the order follows a long-standing reading tradition rather than a single scholarly arrangement.',
    commitment: '365 days · about 15 minutes a day',
    days: 365,
    tone: 'gold',
    order: 'custom',
    custom: [],
  },
  {
    slug: 'new-testament-90',
    title: 'The New Testament in 90 days',
    blurb: 'Matthew to Revelation in one season, about three chapters a day.',
    intro:
      'Ninety days through the New Testament: the four Gospels, the story of the early church, and the letters that shaped it. At three chapters a day this fits a season of focused reading.',
    commitment: '90 days · about 10 minutes a day',
    days: 90,
    tone: 'sky',
    order: 'new-testament',
  },
  {
    slug: 'gospels-40',
    title: 'The Gospels in 40 days',
    blurb: 'Walk with Jesus through all four accounts in forty days.',
    intro:
      'Matthew, Mark, Luke and John, read side by side over forty days. This is the best first plan for someone who wants to meet Jesus in the text rather than only hear about him.',
    commitment: '40 days · two or three chapters a day',
    days: 40,
    tone: 'rose',
    order: 'gospels',
  },
  {
    slug: 'psalms-30',
    title: 'The Psalms in 30 days',
    blurb: 'Five psalms a day: praise, complaint, trust and rest.',
    intro:
      'The psalms are the Bible’s prayer book, and they make room for every human voice. Five a day for a month takes you through all 150, from the shepherd psalm to the last shout of praise.',
    commitment: '30 days · five psalms a day',
    days: 30,
    tone: 'plum',
    order: 'psalms',
  },
  {
    slug: 'proverbs-31',
    title: 'A proverb a day',
    blurb: 'One chapter of Proverbs for each day of the month.',
    intro:
      'Thirty-one chapters, thirty-one days. A chapter a day in Proverbs is a month of practical wisdom about words, money, work, friends and the fear of the Lord.',
    commitment: '31 days · one chapter a day',
    days: 31,
    tone: 'gold',
    order: 'proverbs',
  },
  {
    slug: 'easter-week',
    title: 'The week that changed everything',
    blurb: 'Seven days through the last week of Jesus, from the palms to the empty tomb.',
    intro:
      'A short plan for Holy Week. Read the entry into Jerusalem, the long conversations in the upper room, the trial, the cross and the resurrection in the order the Gospels tell them.',
    commitment: '7 days · one or two chapters a day',
    days: 7,
    tone: 'rose',
    order: 'custom',
    custom: [
      [{ book: 'matthew', from: 21, to: 21 }],
      [{ book: 'john', from: 13, to: 13 }],
      [{ book: 'matthew', from: 26, to: 26 }],
      [{ book: 'luke', from: 23, to: 23 }],
      [{ book: 'john', from: 19, to: 19 }],
      [{ book: 'matthew', from: 27, to: 27 }],
      [
        { book: 'john', from: 20, to: 20 },
        { book: 'matthew', from: 28, to: 28 },
      ],
    ],
  },
  {
    slug: 'week-of-hope',
    title: 'A week of hope',
    blurb: 'Seven days of Scripture for a hard season.',
    intro:
      'When the ground feels unsteady, the Bible does not offer slogans. It offers lament, promise and presence. Seven days of readings for a hard week, with psalms, prophets, letters and the end of the story.',
    commitment: '7 days · one or two chapters a day',
    days: 7,
    tone: 'sage',
    order: 'custom',
    custom: [
      [
        { book: 'psalms', from: 42, to: 43 },
      ],
      [{ book: 'lamentations', from: 3, to: 3 }],
      [{ book: 'romans', from: 8, to: 8 }],
      [{ book: 'isaiah', from: 40, to: 40 }],
      [{ book: 'psalms', from: 34, to: 34 }],
      [{ book: '1-peter', from: 1, to: 1 }],
      [{ book: 'revelation', from: 21, to: 21 }],
    ],
  },
]

export function planBySlug(slug: string) {
  return plans.find((p) => p.slug === slug)
}

/** A traditional chronological book order, used by the chronological plan. */
const CHRONOLOGICAL = [
  'genesis',
  'job',
  'exodus',
  'leviticus',
  'numbers',
  'deuteronomy',
  'joshua',
  'judges',
  'ruth',
  '1-samuel',
  '2-samuel',
  '1-chronicles',
  '2-chronicles',
  'psalms',
  'proverbs',
  'ecclesiastes',
  'song-of-solomon',
  '1-kings',
  '2-kings',
  'obadiah',
  'joel',
  'jonah',
  'amos',
  'hosea',
  'isaiah',
  'micah',
  'nahum',
  'zephaniah',
  'habakkuk',
  'jeremiah',
  'lamentations',
  'ezekiel',
  'daniel',
  'ezra',
  'haggai',
  'zechariah',
  'esther',
  'nehemiah',
  'malachi',
  'matthew',
  'mark',
  'luke',
  'john',
  'acts',
  'james',
  'galatians',
  '1-thessalonians',
  '2-thessalonians',
  '1-corinthians',
  '2-corinthians',
  'romans',
  'ephesians',
  'philippians',
  'colossians',
  'philemon',
  '1-timothy',
  'titus',
  '2-timothy',
  '1-peter',
  '2-peter',
  'hebrews',
  'jude',
  '1-john',
  '2-john',
  '3-john',
  'revelation',
]

function orderIds(def: PlanDef, books: BookMeta[]) {
  if (def.order === 'new-testament') return books.filter((b) => b.testament === 'new').map((b) => b.id)
  if (def.order === 'gospels') return ['matthew', 'mark', 'luke', 'john']
  if (def.order === 'psalms') return ['psalms']
  if (def.order === 'proverbs') return ['proverbs']
  // The custom Easter and hope plans carry explicit readings; the
  // chronological plan uses its own order.
  if (def.slug === 'chronological-bible') return CHRONOLOGICAL
  return books.map((b) => b.id)
}

/** Flatten a book order into one list of chapters. */
function chapterList(ids: string[], books: BookMeta[]) {
  const byId = new Map(books.map((b) => [b.id, b]))
  const out: { book: string; chapter: number }[] = []
  for (const id of ids) {
    const book = byId.get(id)
    if (!book) continue
    for (let chapter = 1; chapter <= book.chapters.length; chapter++) out.push({ book: id, chapter })
  }
  return out
}

function group(chapters: { book: string; chapter: number }[]): Reading[] {
  const readings: Reading[] = []
  for (const { book, chapter } of chapters) {
    const last = readings[readings.length - 1]
    if (last && last.book === book && chapter === last.to + 1) last.to = chapter
    else readings.push({ book, from: chapter, to: chapter })
  }
  return readings
}

/** Spread the chapters over the plan's days and group them into ranges. */
export function buildPlan(def: PlanDef, books: BookMeta[]): PlanDay[] {
  if (def.order === 'custom' && def.custom?.length) {
    return def.custom.map((readings, i) => ({ day: i + 1, readings: readings.map((r) => ({ ...r })) }))
  }
  const ids = orderIds(def, books)
  const chapters = chapterList(ids, books)
  const days: PlanDay[] = []
  for (let day = 1; day <= def.days; day++) {
    const start = Math.floor(((day - 1) * chapters.length) / def.days)
    const end = Math.floor((day * chapters.length) / def.days)
    days.push({ day, readings: group(chapters.slice(start, end)) })
  }
  return days
}

/** "Genesis 1–3" or "Genesis 1" for one day's reading. */
export function readingLabel(reading: Reading, name: string) {
  return reading.from === reading.to ? `${name} ${reading.from}` : `${name} ${reading.from}–${reading.to}`
}

/** Where a reading starts, and the last chapter it covers. */
export function readingStart(reading: Reading) {
  return `/bible/${reading.book}/${reading.from}`
}

export const planToneClasses: Record<PlanTone, { panel: string; ink: string; bar: string }> = {
  sage: { panel: 'bg-[#eef5ef]', ink: 'text-[#2f6b3c]', bar: 'bg-[#3d7a4a]' },
  gold: { panel: 'bg-gold-soft', ink: 'text-gold-ink', bar: 'bg-gold-ink' },
  rose: { panel: 'bg-[#fbeff0]', ink: 'text-[#a23a4a]', bar: 'bg-[#a23a4a]' },
  sky: { panel: 'bg-[#eef2fb]', ink: 'text-[#2f4f91]', bar: 'bg-[#2f4f91]' },
  plum: { panel: 'bg-violet-soft', ink: 'text-violet', bar: 'bg-violet' },
}
