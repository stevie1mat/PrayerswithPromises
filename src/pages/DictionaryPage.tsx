import { brand } from '../content'
import { BookMarked, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { Link } from '../lib/router'
import { usePageMeta } from '../lib/meta'
import { loadDictIndex } from '../study'

const featured = [
  'grace',
  'faith',
  'love',
  'hope',
  'sin',
  'baptism',
  'passover',
  'sabbath',
  'apostle',
  'prophet',
  'jerusalem',
  'covenant',
  'messiah',
  'resurrection',
  'atonement',
  'righteousness',
  'repentance',
  'church',
  'gospel',
  'angel',
  'heaven',
  'tithe',
  'elder',
  'temple',
]

export function DictionaryPage() {
  const [index, setIndex] = useState<Record<string, string> | null>(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [letter, setLetter] = useState<string | null>(null)

  usePageMeta({
    title: "Easton's Bible Dictionary",
    description:
      "A free Bible dictionary with 3,961 entries: people, places, objects and ideas in Scripture, from Aaron to Zuzims. Every entry links back to the King James verses it mentions.",
    path: '/dictionary',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: "Easton's Bible Dictionary",
      description: '3,961 entries on the people, places and words of the Bible.',
      url: `https://${brand.domain}/dictionary`,
    },
  })

  useEffect(() => {
    let alive = true
    loadDictIndex()
      .then((data) => alive && setIndex(data))
      .catch(() => alive && setError('The dictionary could not be loaded. Check your connection and try again.'))
    return () => {
      alive = false
    }
  }, [])

  const keys = useMemo(() => (index ? Object.keys(index).sort() : []), [index])
  const letters = useMemo(() => [...new Set(Object.values(index ?? {}))].sort(), [index])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return keys.filter((key) => {
      if (letter && index?.[key] !== letter) return false
      return !q || key.includes(q)
    })
  }, [keys, index, letter, query])

  const shown = filtered.slice(0, 120)

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="py-14 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">Easton's Bible Dictionary</p>
              <h1 className="mt-3 text-balance font-display text-[44px] font-medium leading-[1.02] tracking-[-0.035em] text-ink sm:text-[58px]">
                Every name,
                <br />
                <span className="italic text-flame-ink">every place.</span>
              </h1>
              <p className="mt-5 max-w-[540px] text-[16px] leading-[1.7] text-muted">
                3,961 entries on the people, places, objects and ideas of Scripture, written in 1897 and in the public domain.
                Look up a word, or browse from Aaron to Zuzims.
              </p>
            </div>
            <div className="rounded-[14px] border border-line bg-card p-5">
              <label className="relative block">
                <span className="sr-only">Search the dictionary</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search a person, place or word…"
                  className="h-12 w-full rounded-[10px] border border-line-strong bg-card pl-10 pr-3 text-[14.5px] text-ink placeholder:text-faint focus:border-flame-strong focus:outline-none focus-visible:outline-2 focus-visible:outline-flame-strong"
                />
              </label>
              <p className="mt-3 text-[13px] leading-relaxed text-muted">
                {index ? `${keys.length.toLocaleString()} entries, linked to the verses they mention.` : 'Loading the dictionary…'}
              </p>
            </div>
          </div>
        </Container>
      </section>

      <Container className="pt-10">
        {error ? (
          <EmptyState icon={<BookMarked aria-hidden />} title="The dictionary did not load" body={error} />
        ) : !index ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="skeleton h-[120px] rounded-[14px]" />
            ))}
          </div>
        ) : (
          <>
            <section aria-labelledby="featured">
              <h2 id="featured" className="font-display text-[22px] font-medium tracking-[-0.02em] text-ink">
                Start with a word
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {featured.map((key) =>
                  index[key] ? (
                    <Link
                      key={key}
                      href={`/dictionary/${encodeURIComponent(key)}`}
                      className="inline-flex h-9 items-center rounded-full border border-line bg-card px-3.5 text-[13.5px] capitalize text-body transition-colors hover:border-line-strong hover:text-flame-ink"
                    >
                      {key}
                    </Link>
                  ) : null,
                )}
              </div>
            </section>

            <section className="mt-10" aria-labelledby="browse">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 id="browse" className="font-display text-[22px] font-medium tracking-[-0.02em] text-ink">
                  Browse the dictionary
                </h2>
                {letter || query ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setLetter(null)
                      setQuery('')
                    }}
                  >
                    Clear
                  </Button>
                ) : null}
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setLetter(null)}
                  aria-pressed={letter === null}
                  className={`grid h-10 min-w-10 place-items-center rounded-[8px] border px-2 font-display text-[13.5px] font-medium transition-colors ${
                    letter === null ? 'border-flame-strong bg-flame-soft text-flame-ink' : 'border-line bg-card text-body hover:border-line-strong'
                  }`}
                >
                  All
                </button>
                {letters.map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLetter(l)}
                    aria-pressed={letter === l}
                    aria-label={`Entries beginning with ${l.toUpperCase()}`}
                    className={`grid size-10 place-items-center rounded-[8px] border font-display text-[13.5px] font-medium uppercase transition-colors ${
                      letter === l ? 'border-flame-strong bg-flame-soft text-flame-ink' : 'border-line bg-card text-body hover:border-line-strong'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>

              <p className="mt-5 text-[13px] text-faint" aria-live="polite">
                {query
                  ? `${filtered.length} match${filtered.length === 1 ? '' : 'es'} for “${query}”`
                  : letter
                    ? `${filtered.length} entries beginning with ${letter.toUpperCase()}`
                    : `${keys.length.toLocaleString()} entries`}
                {filtered.length > shown.length ? ` · showing the first ${shown.length}` : ''}
              </p>

              <div className="mt-3 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {shown.map((key) => (
                  <Link
                    key={key}
                    href={`/dictionary/${encodeURIComponent(key)}`}
                    className="group flex items-center justify-between gap-3 rounded-[8px] border border-line bg-card px-3.5 py-2.5 transition-colors hover:border-line-strong hover:bg-wash"
                  >
                    <span className="truncate font-display text-[14px] capitalize text-ink group-hover:text-flame-ink">{key}</span>
                    <span className="shrink-0 text-[11.5px] uppercase text-faint">{index[key]}</span>
                  </Link>
                ))}
              </div>
            </section>

            <div className="mt-12 flex flex-col items-start gap-4 rounded-[16px] border border-line bg-wash p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-display text-[18px] font-medium text-ink">A word in context</p>
                <p className="mt-1 text-[14px] text-muted">Every entry links to the chapters it mentions, so you can read the verse itself.</p>
              </div>
              <Button href="/bible" variant="outline">
                Open the Bible
              </Button>
            </div>
          </>
        )}
      </Container>
    </div>
  )
}
