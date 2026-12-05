import { ArrowRight, BookMarked, Clock, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { type BookMeta, chapterHref, loadBooks } from '../bible'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { startHere } from '../content'
import { Link } from '../lib/router'
import { read } from '../lib/storage'

type LastRead = { href: string; label: string }

function BookCard({ book }: { book: BookMeta }) {
  return (
    <Link
      href={chapterHref(book.id, 1)}
      className="group flex items-baseline justify-between gap-3 rounded-[12px] border border-line bg-card px-4 py-3.5 transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card"
    >
      <span className="font-display text-[16px] font-medium tracking-[-0.01em] text-ink group-hover:text-flame-ink">{book.name}</span>
      <span className="shrink-0 text-[12px] tabular-nums text-faint">{book.chapters.length} ch</span>
    </Link>
  )
}

export function BiblePage() {
  const [books, setBooks] = useState<BookMeta[] | null>(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [last, setLast] = useState<LastRead | null>(() => read<LastRead | null>('last-read', null))

  useEffect(() => {
    let alive = true
    loadBooks()
      .then((b) => alive && setBooks(b))
      .catch(() => alive && setError('The Bible text could not be loaded. Check your connection and try again.'))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    setLast(read<LastRead | null>('last-read', null))
  }, [])

  const filtered = useMemo(() => {
    if (!books) return null
    const q = query.trim().toLowerCase()
    return q ? books.filter((b) => b.name.toLowerCase().includes(q) || b.abbrev.includes(q)) : books
  }, [books, query])

  const old = filtered?.filter((b) => b.testament === 'old') ?? []
  const testament = filtered?.filter((b) => b.testament === 'new') ?? []

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="py-14 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">The King James Version</p>
              <h1 className="mt-3 text-balance font-display text-[44px] font-medium leading-[1.02] tracking-[-0.035em] text-ink sm:text-[58px]">
                The whole Bible,
                <br />
                <span className="italic text-flame-ink">open.</span>
              </h1>
              <p className="mt-5 max-w-[520px] text-[16px] leading-[1.7] text-muted">
                Sixty-six books, 1,189 chapters and 31,102 verses. Choose a book below, or pick up where you left off. The
                text is the same everywhere; the reading position is kept on this device.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button href="/bible/john/1" size="lg" arrow>
                  Start with John
                </Button>
                <Button href="#start-here" size="lg" variant="outline">
                  Where to begin
                </Button>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              {last ? (
                <Link href={last.href} className="group flex items-center gap-4 rounded-[14px] border border-flame-tint bg-flame-soft p-4">
                  <span className="round grid size-10 shrink-0 place-items-center rounded-full bg-flame-strong text-white">
                    <BookMarked className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11.5px] uppercase tracking-[0.14em] text-flame-ink/70">Continue reading</span>
                    <span className="mt-0.5 block truncate font-display text-[17px] font-medium text-flame-ink">{last.label}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-flame-ink transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              ) : null}
              <div className="rounded-[14px] border border-line bg-card p-4">
                <p className="flex items-center gap-2 text-[11.5px] uppercase tracking-[0.14em] text-faint">
                  <Clock className="size-3.5" aria-hidden /> Reading pace
                </p>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                  Three chapters a day takes you through the Bible in a year. One chapter a day takes three.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <Container className="pt-14">
        <section id="start-here" className="scroll-mt-28">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {startHere.map((s) => (
              <Link key={s.href} href={s.href} className="group h-full">
                <Card className="flex h-full flex-col p-5 transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-float">
                  <span className="font-display text-[12px] font-medium uppercase tracking-[0.14em] text-gold-ink">Start here</span>
                  <span className="mt-2 font-display text-[19px] font-medium leading-[1.2] text-ink group-hover:text-flame-ink">{s.title}</span>
                  <span className="mt-2 flex-1 text-[13.5px] leading-relaxed text-muted">{s.blurb}</span>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-[12px] text-faint">
                    <Clock className="size-3.5" aria-hidden /> {s.minutes} min read
                  </span>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-14" aria-labelledby="books-heading">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <h2 id="books-heading" className="font-display text-[28px] font-medium tracking-[-0.02em] text-ink">
              All 66 books
            </h2>
            <label className="relative block w-full sm:w-[280px]">
              <span className="sr-only">Search for a book</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search a book…"
                className="h-11 w-full rounded-[8px] border border-line-strong bg-card pl-9 pr-3 text-[14px] text-ink placeholder:text-faint focus:border-flame-strong focus:outline-none focus-visible:outline-2 focus-visible:outline-flame-strong"
              />
            </label>
          </div>

          {error ? (
            <EmptyState className="mt-8" icon={<BookMarked aria-hidden />} title="The text did not load" body={error} action={<Button onClick={() => window.location.reload()}>Try again</Button>} />
          ) : !books ? (
            <div className="mt-8 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 16 }).map((_, i) => (
                <div key={i} className="skeleton h-[52px] rounded-[12px]" />
              ))}
            </div>
          ) : filtered && filtered.length === 0 ? (
            <EmptyState
              className="mt-8"
              icon={<Search aria-hidden />}
              title={`No book matches “${query}”`}
              body="Try a shorter search, or browse the testaments below."
              action={<Button variant="outline" onClick={() => setQuery('')}>Clear search</Button>}
            />
          ) : (
            <div className="mt-8 grid gap-10">
              {old.length > 0 ? (
                <div id="old-testament" className="scroll-mt-28">
                  <div className="flex items-center gap-3">
                    <h3 className="font-display text-[13px] font-medium uppercase tracking-[0.16em] text-faint">Old Testament</h3>
                    <span className="h-px flex-1 bg-line" aria-hidden />
                    <span className="text-[12px] text-faint">39 books</span>
                  </div>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {old.map((b) => (
                      <BookCard key={b.id} book={b} />
                    ))}
                  </div>
                </div>
              ) : null}
              {testament.length > 0 ? (
                <div id="new-testament" className="scroll-mt-28">
                  <div className="flex items-center gap-3">
                    <h3 className="font-display text-[13px] font-medium uppercase tracking-[0.16em] text-faint">New Testament</h3>
                    <span className="h-px flex-1 bg-line" aria-hidden />
                    <span className="text-[12px] text-faint">27 books</span>
                  </div>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {testament.map((b) => (
                      <BookCard key={b.id} book={b} />
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </section>

        <p className="mt-14 max-w-[680px] border-t border-line pt-6 text-[13px] leading-relaxed text-faint">
          The text is the King James Version, first published in 1611 and in the public domain everywhere. Archaic pronouns
          and spellings are left as they are; a modern translation can be read alongside if the language gets in the way.
        </p>
      </Container>
    </div>
  )
}
