import { SearchGuide } from '../components/SearchGuide'
import { brand } from '../content'
import { ArrowRight, BookOpen, Clock } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { type BookMeta, loadBook, loadBooks } from '../bible'
import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { Link } from '../lib/router'
import { usePageMeta } from '../lib/meta'
import { loadTopics, refHref, refLabel, type Topic, type TopicRef } from '../topics'

type VerseBlock = {
  ref: TopicRef
  bookName: string
  label: string
  href: string
  verses: { n: number; text: string }[]
}

function loadBlocks(topic: Topic, books: BookMeta[]) {
  const names = new Map(books.map((b) => [b.id, b.name]))
  return Promise.all(
    topic.refs.map(async (ref) => {
      const book = await loadBook(ref.book)
      const chapter = book.chapters[ref.chapter - 1] ?? []
      const end = Math.min(ref.to ?? ref.from, chapter.length)
      const verses: { n: number; text: string }[] = []
      for (let n = ref.from; n <= end; n++) {
        const text = chapter[n - 1]
        if (text) verses.push({ n, text })
      }
      const bookName = names.get(ref.book) ?? book.name
      return { ref, bookName, label: refLabel(bookName, ref), href: refHref(ref), verses }
    }),
  )
}

export function TopicPage({ slug = '' }: { slug?: string }) {
  const [topics, setTopics] = useState<Topic[] | null>(null)
  const [blocks, setBlocks] = useState<VerseBlock[] | null>(null)
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState('')

  const topic = topics?.find((t) => t.slug === slug)
  const display = topic ? `Bible verses about ${topic.title.charAt(0).toLowerCase()}${topic.title.slice(1)}` : 'Bible verses by topic'

  usePageMeta({
    title: display,
    description: topic?.intro ?? 'Topical lists of King James Version Bible verses, quoted in full.',
    path: `/topics/${slug}`,
    type: 'article',
    jsonLd: topic
      ? {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: display,
          description: topic.intro,
          url: `https://${brand.domain}/topics/${topic.slug}`,
          isPartOf: { '@type': 'WebSite', name: brand.name, url: `https://${brand.domain}` },
        }
      : undefined,
  })

  useEffect(() => {
    let alive = true
    setBlocks(null)
    setMissing(false)
    setError('')
    Promise.all([loadTopics(), loadBooks()])
      .then(async ([list, books]) => {
        const found = list.find((t) => t.slug === slug)
        if (!found) {
          if (alive) setMissing(true)
          return
        }
        if (alive) setTopics(list)
        const next = await loadBlocks(found, books)
        if (alive) setBlocks(next)
      })
      .catch(() => alive && setError('This topic could not be loaded. Check your connection and try again.'))
    return () => {
      alive = false
    }
  }, [slug])

  const related = useMemo(() => {
    if (!topics || !topic) return []
    return topics.filter((t) => t.category === topic.category && t.slug !== topic.slug).slice(0, 6)
  }, [topics, topic])

  if (missing) {
    return (
      <Container className="py-24">
        <EmptyState
          icon={<BookOpen aria-hidden />}
          title="That topic is not here"
          body="Browse the topic index to find verses for what you are facing."
          action={<Button href="/topics">All topics</Button>}
        />
      </Container>
    )
  }

  if (error) {
    return (
      <Container className="py-24">
        <EmptyState icon={<BookOpen aria-hidden />} title="The topic did not load" body={error} action={<Button href="/topics">All topics</Button>} />
      </Container>
    )
  }

  if (!topic || !blocks) {
    return (
      <Container className="max-w-[860px] py-14 sm:py-20">
        <div className="skeleton h-4 w-40 rounded" />
        <div className="skeleton mt-5 h-12 w-2/3 rounded" />
        <div className="skeleton mt-4 h-5 w-full rounded" />
        <div className="mt-10 flex flex-col gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton h-[150px] rounded-[16px]" />
          ))}
        </div>
      </Container>
    )
  }

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="max-w-[860px] py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[12.5px] text-faint">
            <Link href="/topics" className="rounded-[6px] hover:text-ink">
              Topics
            </Link>
            <span aria-hidden>/</span>
            <span>{topic.category}</span>
          </nav>
          <p className="mt-6 font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">Bible verses about</p>
          <h1 className="mt-2 text-balance font-display text-[42px] font-medium leading-[1.04] tracking-[-0.035em] text-ink sm:text-[56px]">
            {topic.title}
          </h1>
          <p className="mt-5 max-w-[700px] text-[16.5px] leading-[1.75] text-muted">{topic.intro}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-faint">
            <span>{topic.refs.length} passages</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden /> About 5 minutes
            </span>
            <span>King James Version</span>
          </div>
        </Container>
      </section>

      <Container className="max-w-[860px] pt-10">
        <div className="flex flex-col gap-3">
          {blocks.map((block) => (
            <article key={`${block.ref.book}-${block.ref.chapter}-${block.ref.from}`} className="rounded-[16px] border border-line bg-card p-5 shadow-card sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Link href={block.href} className="font-display text-[14px] font-medium text-flame-ink hover:underline">
                  {block.label}
                </Link>
                <Link href={`/bible/${block.ref.book}/${block.ref.chapter}`} className="text-[12px] text-faint hover:text-ink">
                  Read {block.bookName} {block.ref.chapter}
                </Link>
              </div>
              <p className="reading mt-3 text-[18px] leading-[1.85] text-ink">
                {block.verses.map((v) => (
                  <span key={v.n}>
                    <sup className="mr-1 font-sans text-[10px] font-medium text-faint">{v.n}</sup>
                    {v.text}{' '}
                  </span>
                ))}
              </p>
            </article>
          ))}
        </div>

        <SearchGuide path={`/topics/${slug}`} />

        <div className="mt-10 rounded-[16px] border border-flame-tint bg-flame-soft p-6">
          <p className="font-display text-[18px] font-medium text-flame-ink">Do not stop at the list</p>
          <p className="mt-1.5 max-w-[560px] text-[14px] leading-relaxed text-body">
            A verse is a window. Open the chapter around it to see who was speaking, what came before and what came after.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button href={`/bible/${blocks[0]?.ref.book ?? 'john'}/${blocks[0]?.ref.chapter ?? 1}`} size="md">
              Open {blocks[0]?.bookName ?? 'John'} {blocks[0]?.ref.chapter ?? 1}
            </Button>
            <Button href="/plans" size="md" variant="outline">
              Reading plans
            </Button>
          </div>
        </div>

        {related.length > 0 ? (
          <section className="mt-12" aria-labelledby="related-topics">
            <h2 id="related-topics" className="font-display text-[22px] font-medium tracking-[-0.02em] text-ink">
              More on {topic.category.toLowerCase()}
            </h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {related.map((t) => (
                <Link
                  key={t.slug}
                  href={`/topics/${t.slug}`}
                  className="group flex items-center justify-between gap-3 rounded-[10px] border border-line bg-card px-4 py-3 transition-colors hover:border-line-strong hover:bg-wash"
                >
                  <span className="font-display text-[15.5px] font-medium text-ink group-hover:text-flame-ink">{t.title}</span>
                  <span className="inline-flex items-center gap-1 text-[12px] text-faint">
                    {t.refs.length} verses <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </Container>
    </div>
  )
}
