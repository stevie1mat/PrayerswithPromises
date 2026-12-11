import { ArrowRight, BookOpen, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { type BookMeta, loadBooks } from '../bible'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { Link } from '../lib/router'
import { brand } from '../content'
import { usePageMeta } from '../lib/meta'
import { loadIntros, type StudyIntro } from '../study'

type Testament = 'all' | 'old' | 'new'

export function BooksPage() {
  const [books, setBooks] = useState<BookMeta[] | null>(null)
  const [intros, setIntros] = useState<Record<string, StudyIntro>>({})
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [testament, setTestament] = useState<Testament>('all')

  usePageMeta({
    title: 'Books of the Bible',
    description:
      'A guide to all 66 books of the Bible: who wrote each one, when, why, its setting, themes and every chapter. Read the King James text or open the study notes.',
    path: '/books',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Books of the Bible',
      description: 'Introductions to all 66 books of the Bible.',
      url: `https://${brand.domain}/books`,
    },
  })

  useEffect(() => {
    let alive = true
    Promise.all([loadBooks(), loadIntros()])
      .then(([b, i]) => {
        if (!alive) return
        setBooks(b)
        setIntros(i)
      })
      .catch(() => alive && setError('The book list could not be loaded. Check your connection and try again.'))
    return () => {
      alive = false
    }
  }, [])

  const filtered = useMemo(() => {
    if (!books) return null
    const q = query.trim().toLowerCase()
    return books.filter((b) => {
      if (testament !== 'all' && b.testament !== testament) return false
      if (!q) return true
      const intro = intros[b.id]
      return b.name.toLowerCase().includes(q) || (intro?.genre.toLowerCase().includes(q) ?? false) || (intro?.themes.some((t) => t.toLowerCase().includes(q)) ?? false)
    })
  }, [books, intros, query, testament])

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="py-14 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">Books of the Bible</p>
              <h1 className="mt-3 text-balance font-display text-[44px] font-medium leading-[1.02] tracking-[-0.035em] text-ink sm:text-[58px]">
                Sixty-six books.
                <br />
                <span className="italic text-flame-ink">One story.</span>
              </h1>
              <p className="mt-5 max-w-[540px] text-[16px] leading-[1.7] text-muted">
                Who wrote it, when it was written, what it is about and the themes that hold it together. Every guide ends with
                the whole book, chapter by chapter.
              </p>
            </div>
            <div className="rounded-[14px] border border-line bg-card p-5">
              <label className="relative block">
                <span className="sr-only">Search a book</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name, genre or theme…"
                  className="h-12 w-full rounded-[10px] border border-line-strong bg-card pl-10 pr-3 text-[14.5px] text-ink placeholder:text-faint focus:border-flame-strong focus:outline-none focus-visible:outline-2 focus-visible:outline-flame-strong"
                />
              </label>
              <p className="mt-3 text-[13px] leading-relaxed text-muted">
                Try “prophecy”, “gospel”, “wisdom” or a name like “Ruth”.
              </p>
            </div>
          </div>
        </Container>
      </section>

      <Container className="pt-10">
        <div className="flex flex-wrap gap-2">
          <Chip active={testament === 'all'} count={books?.length} onClick={() => setTestament('all')}>
            All books
          </Chip>
          <Chip active={testament === 'old'} count={39} onClick={() => setTestament('old')}>
            Old Testament
          </Chip>
          <Chip active={testament === 'new'} count={27} onClick={() => setTestament('new')}>
            New Testament
          </Chip>
        </div>

        {error ? (
          <EmptyState className="mt-8" icon={<BookOpen aria-hidden />} title="The books did not load" body={error} />
        ) : !filtered ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="skeleton h-[148px] rounded-[16px]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            className="mt-8"
            icon={<Search aria-hidden />}
            title={`No book matches “${query}”`}
            body="Try a book name, a genre or a theme."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setQuery('')
                  setTestament('all')
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((book) => {
              const intro = intros[book.id]
              return (
                <Link key={book.id} href={`/books/${book.id}`} className="group block h-full">
                  <article className="flex h-full flex-col rounded-[16px] border border-line bg-card p-5 shadow-card transition-[transform,box-shadow,border-color] duration-300 group-hover:-translate-y-0.5 group-hover:border-line-strong group-hover:shadow-float">
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 className="font-display text-[21px] font-medium leading-[1.2] tracking-[-0.02em] text-ink group-hover:text-flame-ink">
                        {book.name}
                      </h2>
                      <span className="shrink-0 text-[12px] tabular-nums text-faint">{book.chapters.length} ch</span>
                    </div>
                    <p className="mt-1 font-display text-[11.5px] font-medium uppercase tracking-[0.12em] text-gold-ink">
                      {intro?.genre ?? (book.testament === 'old' ? 'Old Testament' : 'New Testament')}
                    </p>
                    <p className="mt-2 line-clamp-3 flex-1 text-[13.5px] leading-relaxed text-muted">
                      {intro?.overview ?? 'Open the book and read it in the King James Version.'}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] text-faint">
                      Book guide <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </article>
                </Link>
              )
            })}
          </div>
        )}
      </Container>
    </div>
  )
}
