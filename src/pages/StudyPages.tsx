import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Clock, Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { ProseBlocks } from '../components/ProseBlocks'
import { importedStudyMeta } from '../imported/studies-meta'
import { importedStudyBySlug } from '../imported/studies'
import { Link } from '../lib/router'
import { usePageMeta } from '../lib/meta'

const formatDate = (iso: string | null) => {
  if (!iso) return null
  const date = new Date(iso + 'T00:00:00Z')
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

const categories = [...new Set(importedStudyMeta.map((s) => s.category))]

export function StudiesPage() {
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')

  usePageMeta({
    title: 'Bible studies and character guides',
    description:
      'Longer Bible studies on David, Moses, Esther, Ruth, Joseph and Abraham, plus studies on grace, prayer, hope and study methods. Complete text, free and open without login.',
    path: '/studies',
  })

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return importedStudyMeta.filter(
      (study) =>
        (category === 'All' || study.category === category) &&
        (!q || study.title.toLowerCase().includes(q) || study.excerpt.toLowerCase().includes(q)),
    )
  }, [category, query])

  const grouped = categories
    .map((name) => [name, visible.filter((s) => s.category === name)] as const)
    .filter(([, list]) => list.length > 0)

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="py-14 sm:py-20">
          <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">Bible studies</p>
          <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_360px] lg:items-end">
            <h1 className="text-balance font-display text-[44px] font-medium leading-[1.02] tracking-[-0.035em] text-ink sm:text-[58px]">
              Longer readings for
              <br />
              <span className="italic text-flame-ink">a slower hour.</span>
            </h1>
            <p className="text-[15.5px] leading-[1.7] text-muted">
              {importedStudyMeta.length} complete studies: the people of Scripture, the words they lived by, and simple
              ways to read the Bible for yourself. Every one is open, with no login.
            </p>
          </div>
        </Container>
      </section>

      <Container className="pt-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <Chip active={category === 'All'} onClick={() => setCategory('All')} count={importedStudyMeta.length}>
              All
            </Chip>
            {categories.map((name) => (
              <Chip key={name} active={category === name} onClick={() => setCategory(name)} count={importedStudyMeta.filter((s) => s.category === name).length}>
                {name}
              </Chip>
            ))}
          </div>
          <label className="relative block w-full lg:w-[260px]">
            <span className="sr-only">Search studies</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search studies…"
              className="h-10 w-full rounded-[8px] border border-line-strong bg-card pl-9 pr-3 text-[14px] text-ink placeholder:text-faint focus:border-flame-strong focus:outline-none focus-visible:outline-2 focus-visible:outline-flame-strong"
            />
          </label>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            className="mt-8"
            icon={<Search aria-hidden />}
            title="No study matches that"
            body="Try another subject, or clear the search."
            action={
              <Button
                onClick={() => {
                  setCategory('All')
                  setQuery('')
                }}
                variant="outline"
              >
                Show every study
              </Button>
            }
          />
        ) : (
          grouped.map(([name, list]) => (
            <section key={name} className="mt-12 first:mt-10">
              <h2 className="font-display text-[13px] font-medium uppercase tracking-[0.14em] text-faint">{name}</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {list.map((study) => (
                  <div key={study.slug} className="group block h-full">
                    <article className="flex h-full flex-col rounded-[16px] border border-line bg-card p-6 shadow-card transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-float">
                      <h3 className="font-display text-[22px] font-medium leading-[1.22] tracking-[-0.02em] text-ink group-hover:text-flame-ink"><Link href={`/studies/${study.slug}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-flame-strong">
                        {study.title}
                      </Link></h3>
                      <p className="mt-2.5 flex-1 text-[14.5px] leading-[1.7] text-muted">{study.excerpt}</p>
                      <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-3 text-[12px] text-faint">
                        {formatDate(study.published) ? (
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="size-3.5" aria-hidden /> {formatDate(study.published)}
                          </span>
                        ) : null}
                        {study.readTime ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="size-3.5" aria-hidden /> {study.readTime}
                          </span>
                        ) : null}
                      </p>
                    </article>
                  </div>
                ))}
              </div>
            </section>
          ))
        )}

        <div className="mt-14 flex flex-col items-start gap-4 rounded-[16px] border border-line bg-wash p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="round grid size-10 shrink-0 place-items-center rounded-full bg-card text-flame-ink shadow-card">
              <BookOpen className="size-4" aria-hidden />
            </span>
            <div>
              <p className="font-display text-[18px] font-medium text-ink">Test what you have read</p>
              <p className="mt-1 text-[14px] text-muted">Every Bible quiz gives the answer and the verse it comes from.</p>
            </div>
          </div>
          <Button href="/quizzes" variant="outline">
            Open the quizzes
          </Button>
        </div>
      </Container>
    </div>
  )
}

export function StudyPage({ slug }: { slug?: string }) {
  const study = slug ? importedStudyBySlug(slug) : undefined
  const meta = slug ? importedStudyMeta.find((s) => s.slug === slug) : undefined

  usePageMeta({
    title: study?.title ?? 'Bible study',
    description: study?.excerpt ?? 'A complete Bible study from Prayers With Promises.',
    path: `/studies/${slug ?? ''}`,
    type: 'article',
    jsonLd: study
      ? {
          '@type': 'Article',
          headline: study.title,
          description: study.excerpt,
          ...(study.published ? { datePublished: study.published } : {}),
          articleSection: study.category,
          inLanguage: 'en',
        }
      : undefined,
  })

  if (!study || !meta) {
    return (
      <Container className="py-24">
        <EmptyState
          icon={<BookOpen aria-hidden />}
          title="That study is not here"
          body="It may have been renamed. The full list is a click away."
          action={<Button href="/studies">All studies</Button>}
        />
      </Container>
    )
  }

  const index = importedStudyMeta.findIndex((s) => s.slug === study.slug)
  const next = importedStudyMeta[(index + 1) % importedStudyMeta.length]

  const footerLinks =
    study.category === 'Bible Characters'
      ? [
          { label: 'Book guides', href: '/books' },
          { label: 'Bible quizzes', href: '/quizzes' },
          { label: 'Read the Bible', href: '/bible' },
        ]
      : study.category === 'Bible Topics'
        ? [
            { label: 'Verses by topic', href: '/topics' },
            { label: 'Prayers', href: '/prayers' },
            { label: 'Read the Bible', href: '/bible' },
          ]
        : [
            { label: 'Reading plans', href: '/plans' },
            { label: 'Bible Reader', href: '/read' },
            { label: 'Devotions', href: '/devotions' },
          ]

  return (
    <div className="pb-24">
      <Container className="max-w-[780px] pt-10">
        <Link href="/studies" className="inline-flex items-center gap-1.5 text-[13.5px] text-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> All studies
        </Link>
      </Container>

      <Container className="max-w-[780px] pt-8">
        <header>
          <p className="font-display text-[12px] font-medium uppercase tracking-[0.16em] text-gold-ink">{study.category}</p>
          <h1 className="mt-3 text-balance font-display text-[36px] font-medium leading-[1.06] tracking-[-0.03em] text-ink sm:text-[44px]">
            {study.title}
          </h1>
          <p className="mt-4 text-[17px] leading-[1.7] text-muted">{study.excerpt}</p>
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-faint">
            {formatDate(study.published) ? (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5" aria-hidden /> First published {formatDate(study.published)}
              </span>
            ) : null}
            {study.readTime ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" aria-hidden /> {study.readTime}
              </span>
            ) : null}
          </p>
        </header>

        <div className="rule-gold mt-8" />

        <ProseBlocks blocks={study.blocks} className="mt-8" />

        <aside className="mt-10 rounded-[16px] border border-line bg-wash p-5">
          <p className="text-[13px] leading-[1.7] text-muted">
            This study was written for the Prayers With Promises Bible quiz library and is republished here in full.
            Scripture quotations follow the wording of the original article and may use a modern translation; the linked
            chapters and every quiz answer use the King James Version.
          </p>
        </aside>

        <nav aria-label="Keep reading" className="mt-8 flex flex-wrap gap-2">
          {footerLinks.map((link) => (
            <Button key={link.href} href={link.href} variant="outline">
              {link.label}
            </Button>
          ))}
        </nav>

        <nav aria-label="More studies" className="mt-10 border-t border-line pt-8">
          <Link href={`/studies/${next.slug}`} className="group flex items-center justify-between gap-4 rounded-[14px] border border-line bg-card p-5 hover:border-line-strong hover:shadow-card">
            <span>
              <span className="block text-[11.5px] uppercase tracking-[0.14em] text-faint">Next study</span>
              <span className="mt-0.5 block font-display text-[19px] font-medium text-ink group-hover:text-flame-ink">{next.title}</span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </nav>
      </Container>
    </div>
  )
}
