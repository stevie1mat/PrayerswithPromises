import { brand } from '../content'
import { ArrowRight, BookOpen, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Chip } from '../components/Chip'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { Link } from '../lib/router'
import { usePageMeta } from '../lib/meta'
import { loadTopics, topicCategories, type Topic, type TopicCategory } from '../topics'

const popular = ['love', 'anxiety', 'peace', 'forgiveness', 'strength', 'hope']

export function TopicsPage() {
  const [topics, setTopics] = useState<Topic[] | null>(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<TopicCategory | 'All'>('All')

  usePageMeta({
    title: 'Bible verses by topic',
    description:
      'Find Bible verses for what you are facing: love, anxiety, peace, forgiveness, strength, grief and more. Every verse is quoted in full from the King James Version.',
    path: '/topics',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Bible verses by topic',
      description: 'Topical lists of King James Version Bible verses.',
      url: `https://${brand.domain}/topics`,
    },
  })

  useEffect(() => {
    let alive = true
    loadTopics()
      .then((list) => alive && setTopics(list))
      .catch(() => alive && setError('The topics could not be loaded. Check your connection and try again.'))
    return () => {
      alive = false
    }
  }, [])

  const filtered = useMemo(() => {
    if (!topics) return null
    const q = query.trim().toLowerCase()
    return topics.filter((t) => {
      if (category !== 'All' && t.category !== category) return false
      if (!q) return true
      return t.title.toLowerCase().includes(q) || t.intro.toLowerCase().includes(q)
    })
  }, [topics, query, category])

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of topics ?? []) map.set(t.category, (map.get(t.category) ?? 0) + 1)
    return map
  }, [topics])

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="py-14 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">Bible verses by topic</p>
              <h1 className="mt-3 text-balance font-display text-[44px] font-medium leading-[1.02] tracking-[-0.035em] text-ink sm:text-[58px]">
                Words for
                <br />
                <span className="italic text-flame-ink">what you carry.</span>
              </h1>
              <p className="mt-5 max-w-[560px] text-[16px] leading-[1.7] text-muted">
                Forty-four topics, 533 verses, all quoted in full from the King James Version. Start with the need in front of
                you, then read the chapter around it.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {popular.map((slug) => {
                  const t = topics?.find((x) => x.slug === slug)
                  return (
                    <Link
                      key={slug}
                      href={`/topics/${slug}`}
                      className="inline-flex h-9 items-center rounded-full border border-line bg-card px-3.5 text-[13.5px] text-body transition-colors hover:border-line-strong hover:text-ink"
                    >
                      {t?.title ?? slug}
                    </Link>
                  )
                })}
              </div>
            </div>
            <Card className="p-5">
              <label className="relative block">
                <span className="sr-only">Search topics</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search a topic, e.g. grief…"
                  className="h-12 w-full rounded-[10px] border border-line-strong bg-card pl-10 pr-3 text-[14.5px] text-ink placeholder:text-faint focus:border-flame-strong focus:outline-none focus-visible:outline-2 focus-visible:outline-flame-strong"
                />
              </label>
              <p className="mt-3 text-[13px] leading-relaxed text-muted">
                Each page gives the verses in full, the chapter they come from, and related topics to read next.
              </p>
            </Card>
          </div>
        </Container>
      </section>

      <Container className="pt-10">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Topic categories">
          <Chip active={category === 'All'} count={topics?.length} onClick={() => setCategory('All')}>
            All
          </Chip>
          {topicCategories.map((c) => (
            <Chip key={c} active={category === c} count={counts.get(c)} onClick={() => setCategory(c)}>
              {c}
            </Chip>
          ))}
        </div>

        {error ? (
          <EmptyState className="mt-8" icon={<BookOpen aria-hidden />} title="The topics did not load" body={error} />
        ) : !filtered ? (
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="skeleton h-[168px] rounded-[16px]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            className="mt-8"
            icon={<Search aria-hidden />}
            title={`No topic matches “${query}”`}
            body="Try a shorter word, or browse another category."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setQuery('')
                  setCategory('All')
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((t) => (
              <Link key={t.slug} href={`/topics/${t.slug}`} className="group block h-full">
                <article className="flex h-full flex-col rounded-[16px] border border-line bg-card p-5 shadow-card transition-[transform,box-shadow,border-color] duration-300 group-hover:-translate-y-0.5 group-hover:border-line-strong group-hover:shadow-float">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-display text-[11px] font-medium uppercase tracking-[0.14em] text-gold-ink">{t.category}</span>
                    <span className="text-[12px] tabular-nums text-faint">{t.refs.length} verses</span>
                  </div>
                  <h2 className="mt-2 font-display text-[21px] font-medium leading-[1.2] tracking-[-0.02em] text-ink group-hover:text-flame-ink">
                    {t.title}
                  </h2>
                  <p className="mt-2 line-clamp-2 flex-1 text-[13.5px] leading-relaxed text-muted">{t.intro}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] text-faint">
                    Read the verses <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </article>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-14 flex flex-col items-start gap-4 rounded-[16px] border border-line bg-wash p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-[18px] font-medium text-ink">Reading the whole story</p>
            <p className="mt-1 text-[14px] text-muted">A topical list is a doorway. A reading plan takes you through the book.</p>
          </div>
          <Button href="/plans" variant="outline">
            See reading plans
          </Button>
        </div>
      </Container>
    </div>
  )
}
