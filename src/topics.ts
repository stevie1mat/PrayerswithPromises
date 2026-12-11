/*
  "Bible verses about…" topic pages. The data lives in
  `public/data/topics.json` so the sitemap script can read the same list and
  the app bundle stays small.
*/

export type TopicRef = { book: string; chapter: number; from: number; to?: number }

export type Topic = {
  slug: string
  title: string
  category: TopicCategory
  intro: string
  refs: TopicRef[]
}

export const topicCategories = ['Comfort & hope', 'Faith & salvation', 'Relationships', 'Everyday life'] as const
export type TopicCategory = (typeof topicCategories)[number]

let promise: Promise<Topic[]> | null = null

export function loadTopics(): Promise<Topic[]> {
  promise ??= fetch('/data/topics.json').then((res) => {
    if (!res.ok) throw new Error('Could not load the topics.')
    return res.json() as Promise<Topic[]>
  })
  return promise
}

/** The verses of one reference, as plain text. */
export async function loadTopicVerses(ref: TopicRef, bookName: string) {
  const { loadBook } = await import('./bible')
  const book = await loadBook(ref.book)
  const verses = book.chapters[ref.chapter - 1]
  if (!verses) return []
  const end = Math.min(ref.to ?? ref.from, verses.length)
  const out: { n: number; text: string }[] = []
  for (let n = ref.from; n <= end; n++) {
    const text = verses[n - 1]
    if (text) out.push({ n, text })
  }
  return out.map((v) => ({ ...v, book: bookName }))
}

/** "John 3:16" or "John 3:16–21" for a reference. */
export function refLabel(bookName: string, ref: TopicRef) {
  const end = ref.to && ref.to !== ref.from ? `–${ref.to}` : ''
  return `${bookName} ${ref.chapter}:${ref.from}${end}`
}

/** A deep link to the first verse of a reference. */
export function refHref(ref: TopicRef) {
  return `/bible/${ref.book}/${ref.chapter}#v${ref.from}`
}

/** Group references by book, so a page loads each book file once. */
export function groupByBook(refs: TopicRef[]) {
  const map = new Map<string, TopicRef[]>()
  for (const ref of refs) {
    const list = map.get(ref.book)
    if (list) list.push(ref)
    else map.set(ref.book, [ref])
  }
  return [...map.entries()]
}
