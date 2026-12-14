import { ArrowLeft, ArrowRight, CalendarDays, HelpCircle, MessageCircleQuestion, Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { ProseBlocks } from '../components/ProseBlocks'
import { importedAnswerBySlug, importedAnswers } from '../imported/answers'
import { Link } from '../lib/router'
import { usePageMeta } from '../lib/meta'

const formatDate = (iso: string | null) => {
  if (!iso) return null
  const date = new Date(iso + 'T00:00:00Z')
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

const categories = [...new Set(importedAnswers.map((a) => a.category))]

export function AnswersPage() {
  const [category, setCategory] = useState('All')

  usePageMeta({
    title: 'Bible questions answered',
    description:
      'Direct answers to common Bible questions: who wrote the Bible, why Jesus spoke in parables, whether Jesus had brothers and sisters, and more. Read the answer with its Scripture references.',
    path: '/answers',
  })

  const visible = useMemo(
    () => importedAnswers.filter((answer) => category === 'All' || answer.category === category),
    [category],
  )

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="py-14 sm:py-20">
          <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">Bible questions</p>
          <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_360px] lg:items-end">
            <h1 className="text-balance font-display text-[44px] font-medium leading-[1.02] tracking-[-0.035em] text-ink sm:text-[58px]">
              Bible questions people
              <br />
              <span className="italic text-flame-ink">actually ask.</span>
            </h1>
            <p className="text-[15.5px] leading-[1.7] text-muted">
              Short, direct answers with the Bible passages that support them. Read them together with the chapters
              yourself, in the King James Version.
            </p>
          </div>
        </Container>
      </section>

      <Container className="pt-10">
        <div className="flex flex-wrap gap-2">
          <Chip active={category === 'All'} onClick={() => setCategory('All')} count={importedAnswers.length}>
            All
          </Chip>
          {categories.map((name) => (
            <Chip key={name} active={category === name} onClick={() => setCategory(name)} count={importedAnswers.filter((a) => a.category === name).length}>
              {name}
            </Chip>
          ))}
        </div>

        {visible.length === 0 ? (
          <EmptyState className="mt-8" icon={<Search aria-hidden />} title="No answer in this subject" body="Choose another subject to see the answers." />
        ) : (
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {visible.map((answer) => (
              <li key={answer.slug}>
                <div className="group block h-full">
                  <article className="flex h-full flex-col rounded-[16px] border border-line bg-card p-6 shadow-card transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-float">
                    <p className="font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-gold-ink">{answer.category}</p>
                    <h2 className="mt-2.5 font-display text-[22px] font-medium leading-[1.22] tracking-[-0.02em] text-ink group-hover:text-flame-ink"><Link href={`/answers/${answer.slug}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-flame-strong">{answer.question}</Link></h2>
                    <p className="mt-2.5 flex-1 text-[14.5px] leading-[1.7] text-muted">{answer.excerpt}</p>
                    <p className="mt-4 flex items-center gap-1.5 border-t border-line pt-3 text-[12.5px] text-flame-ink">
                      Read the answer <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </p>
                  </article>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-14 flex flex-col items-start gap-4 rounded-[16px] border border-line bg-wash p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="round grid size-10 shrink-0 place-items-center rounded-full bg-card text-flame-ink shadow-card">
              <HelpCircle className="size-4" aria-hidden />
            </span>
            <div>
              <p className="font-display text-[18px] font-medium text-ink">Check the passage yourself</p>
              <p className="mt-1 text-[14px] text-muted">Every answer names its verses. The reader is open without an account.</p>
            </div>
          </div>
          <Button href="/bible" variant="outline">
            Open the Bible
          </Button>
        </div>
      </Container>
    </div>
  )
}

export function AnswerPage({ slug }: { slug?: string }) {
  const answer = slug ? importedAnswerBySlug(slug) : undefined

  usePageMeta({
    title: answer?.question ?? 'Bible question',
    description: answer?.excerpt ?? 'A Bible answer from Prayers With Promises.',
    path: `/answers/${slug ?? ''}`,
    type: 'article',
    jsonLd: answer
      ? {
          '@type': 'Article',
          headline: answer.question,
          description: answer.excerpt,
          ...(answer.published ? { datePublished: answer.published } : {}),
          articleSection: answer.category,
          inLanguage: 'en',
        }
      : undefined,
  })

  if (!answer) {
    return (
      <Container className="py-24">
        <EmptyState
          icon={<MessageCircleQuestion aria-hidden />}
          title="That answer is not here"
          body="It may have been renamed. The full list is a click away."
          action={<Button href="/answers">All answers</Button>}
        />
      </Container>
    )
  }

  const related = importedAnswers.filter((a) => answer.related.includes(a.slug))

  return (
    <div className="pb-24">
      <Container className="max-w-[780px] pt-10">
        <Link href="/answers" className="inline-flex items-center gap-1.5 text-[13.5px] text-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> All answers
        </Link>
      </Container>

      <Container className="max-w-[780px] pt-8">
        <header>
          <p className="font-display text-[12px] font-medium uppercase tracking-[0.16em] text-gold-ink">{answer.category}</p>
          <h1 className="mt-3 text-balance font-display text-[36px] font-medium leading-[1.06] tracking-[-0.03em] text-ink sm:text-[44px]">
            {answer.question}
          </h1>
          <p className="mt-4 text-[17px] leading-[1.7] text-muted">{answer.excerpt}</p>
          {formatDate(answer.published) ? (
            <p className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] text-faint">
              <CalendarDays className="size-3.5" aria-hidden /> First published {formatDate(answer.published)}
            </p>
          ) : null}
        </header>

        <div className="rule-gold mt-8" />

        <ProseBlocks blocks={answer.blocks} className="mt-8" />

        <aside className="mt-10 rounded-[16px] border border-line bg-wash p-5">
          <p className="text-[13px] leading-[1.7] text-muted">
            Answers are written in plain words and are not a substitute for reading the passage in context. Quotations
            follow the wording of the original answer and may use a modern translation; the Bible Reader and every quiz
            reference use the King James Version.
          </p>
        </aside>

        {related.length ? (
          <section className="mt-10">
            <h2 className="font-display text-[13px] font-medium uppercase tracking-[0.14em] text-faint">Related questions</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {related.map((item) => (
                <li key={item.slug}>
                  <Link href={`/answers/${item.slug}`} className="group flex items-center justify-between gap-3 rounded-[12px] border border-line bg-card p-4 hover:border-line-strong hover:shadow-card">
                    <span className="font-display text-[16px] font-medium text-ink group-hover:text-flame-ink">{item.question}</span>
                    <ArrowRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <nav aria-label="Keep reading" className="mt-10 flex flex-wrap gap-2 border-t border-line pt-8">
          <Button href="/bible" variant="outline">
            Read the Bible
          </Button>
          <Button href="/quizzes" variant="outline">
            Try a Bible quiz
          </Button>
          <Button href="/studies" variant="outline">
            Longer studies
          </Button>
        </nav>
      </Container>
    </div>
  )
}
