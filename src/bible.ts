/*
  Loading the King James text. `public/bible/books.json` lists all 66 books
  with their chapter and verse counts; `public/bible/<book>.json` holds the
  chapters themselves. Both are fetched on demand and memoised, so opening
  a second chapter of the same book is instant and nothing in the bundle
  carries 4 MB of Scripture.
*/

export type BookMeta = {
  id: string
  name: string
  abbrev: string
  testament: 'old' | 'new'
  chapters: number[]
  verses: number
}

export type BibleBook = {
  name: string
  chapters: string[][]
}

let booksPromise: Promise<BookMeta[]> | null = null
const bookCache = new Map<string, Promise<BibleBook>>()

export function loadBooks(): Promise<BookMeta[]> {
  booksPromise ??= fetch('/bible/books.json').then((res) => {
    if (!res.ok) throw new Error('Could not load the book list.')
    return res.json() as Promise<BookMeta[]>
  })
  return booksPromise
}

export function loadBook(id: string): Promise<BibleBook> {
  let cached = bookCache.get(id)
  if (!cached) {
    cached = fetch(`/bible/${encodeURIComponent(id)}.json`).then((res) => {
      if (!res.ok) throw new Error('Could not load this book.')
      return res.json() as Promise<BibleBook>
    })
    bookCache.set(id, cached)
    cached.catch(() => bookCache.delete(id))
  }
  return cached
}

export const chapterHref = (bookId: string, chapter: number) => `/bible/${bookId}/${chapter}`

/** “1 Samuel 3” from an id and a chapter. */
export function reference(bookName: string, chapter: number) {
  return `${bookName} ${chapter}`
}

export type ChapterNav = {
  prev?: { href: string; label: string }
  next?: { href: string; label: string }
  book?: BookMeta
}

/** Previous and next chapters, crossing book boundaries. */
export function neighbours(books: BookMeta[], bookId: string, chapter: number): ChapterNav {
  const index = books.findIndex((b) => b.id === bookId)
  if (index === -1) return {}
  const book = books[index]
  const prev =
    chapter > 1
      ? { href: chapterHref(book.id, chapter - 1), label: reference(book.name, chapter - 1) }
      : index > 0
        ? {
            href: chapterHref(books[index - 1].id, books[index - 1].chapters.length),
            label: reference(books[index - 1].name, books[index - 1].chapters.length),
          }
        : undefined
  const next =
    chapter < book.chapters.length
      ? { href: chapterHref(book.id, chapter + 1), label: reference(book.name, chapter + 1) }
      : index < books.length - 1
        ? { href: chapterHref(books[index + 1].id, 1), label: reference(books[index + 1].name, 1) }
        : undefined
  return { prev, next, book }
}

/** “john/3” → “John 3”, the document title before the book file loads. */
export function labelFromSlug(bookId: string, chapter: string) {
  const name = bookId
    .split('-')
    .map((part) => (/^\d+$/.test(part) ? part : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(' ')
  return `${name} ${chapter}`
}
