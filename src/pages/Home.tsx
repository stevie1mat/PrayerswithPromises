import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Cloud,
  Feather,
  Music4,
  ScrollText,
  Shield,
  Smile,
  Sparkles,
  Sun,
  Trophy,
} from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'

import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { Reveal } from '../components/Reveal'
import { Scaled } from '../components/Scaled'
import { images } from '../content'
import {
  band,
  closing,
  features,
  hero,
  liveQuiz,
  logos,
  logosTitle,
  planList,
  proof,
  quizMock,
  scoreCard,
  shelf,
  steps,
  storyMock,
  workspace,
} from '../landing'
import { cx } from '../lib/cx'
import { Link, navigate } from '../lib/router'

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function Star({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx('size-[15px]', className)} aria-hidden>
      <path
        d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9.4l6.5-.9z"
        fill="currentColor"
      />
    </svg>
  )
}

/* The little pointer that labels a card in the mockups. */
function CursorTag({ children, className, align = 'start', tone = 'flame' }: { children: ReactNode; className: string; align?: 'start' | 'end'; tone?: 'flame' | 'azure' }) {
  return (
    <span className={cx('pointer-events-none absolute z-20 flex flex-col animate-float', align === 'start' ? 'items-start' : 'items-end', className)}>
      <svg viewBox="0 0 24 24" className={cx('size-6', align === 'end' && '-scale-x-100')} aria-hidden>
        <path d="M5 3.2 19.4 11l-6.2 1.6-1.9 6.4z" fill="#fff" stroke="var(--color-ink)" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <span
        className={cx(
          'round -mt-0.5 rounded-full px-2.5 py-1 font-display text-[11px] font-medium leading-none text-white shadow-[0_4px_12px_-4px_rgb(0_0_0/0.3)]',
          tone === 'flame' ? 'bg-flame-strong' : 'bg-azure',
        )}
      >
        {children}
      </span>
    </span>
  )
}

function GripDots() {
  return (
    <span className="grid shrink-0 grid-cols-2 gap-[2px] text-[#c3c3cb]" aria-hidden>
      {Array.from({ length: 6 }).map((_, i) => (
        <span key={i} className="size-[3px] rounded-full bg-current" />
      ))}
    </span>
  )
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="inline-flex items-center gap-2 font-display text-[13.5px] font-medium text-flame-ink">{children}</p>
}

const sectionTitle = 'text-balance font-display font-medium tracking-[-0.025em] text-ink text-[30px] leading-[1.12] sm:text-[38px]'

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

function BookShelf() {
  return (
    <div className="relative">
      <div className="absolute left-[62px] top-0 w-[400px]">
        <div className="relative rounded-[16px] border border-line bg-card pb-1.5 pt-4 shadow-float">
          <div className="flex items-center justify-between px-4">
            <h3 className="font-display text-[16px] font-medium text-ink">{shelf.title}</h3>
            <Link
              href={shelf.viewAll}
              className="rounded-[6px] px-1 text-[12px] text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-flame-strong"
            >
              View all
            </Link>
          </div>

          <CursorTag className="-left-[52px] top-[38px]" align="start">
            Reading plan
          </CursorTag>

          <table className="mt-2 w-full table-fixed text-left text-[12px]">
            <caption className="sr-only">Books of the Bible with reading progress.</caption>
            <thead>
              <tr>
                {shelf.columns.map((c, i) => (
                  <th key={c} className={cx('pb-1', i === 0 && 'w-[152px] pl-4', i === 1 && 'w-[70px]', i === 2 && 'w-[78px]')}>
                    <span className="-mx-1.5 inline-flex h-8 items-center gap-1 rounded-[7px] px-1.5 text-[11.5px] font-normal text-faint">
                      {c}
                      <ChevronDown className="size-3" aria-hidden />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shelf.rows.map((r) => (
                <tr
                  key={r.name}
                  className={cx(
                    'relative h-[51px] transition-shadow duration-300',
                    r.solid && 'shadow-[0_6px_22px_-8px_rgb(18_18_20/0.22)] [&>td]:bg-card',
                  )}
                >
                  <td className="pl-4">
                    <Link
                      href={`/bible/${r.name.toLowerCase()}/1`}
                      className="flex w-full items-center gap-2 rounded-[6px] text-left text-ink focus-visible:outline-2 focus-visible:outline-flame-strong"
                    >
                      <span className="round grid size-6 shrink-0 place-items-center rounded-full bg-wash-2 text-muted">
                        <BookOpen className="size-3.5" aria-hidden />
                      </span>
                      <span className="truncate pr-3">{r.name}</span>
                    </Link>
                  </td>
                  <td className="tabular-nums text-ink">
                    {r.read}
                    <span className="text-faint"> /{r.chapters}</span>
                  </td>
                  <td>
                    <span
                      className={cx(
                        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-[6px] px-2 font-medium leading-none h-[18px] text-[10.5px]',
                        r.solid ? 'bg-flame-strong text-white' : 'bg-azure-soft text-indigo-ink',
                      )}
                    >
                      {r.genre}
                    </span>
                  </td>
                  <td className="text-ink">{r.theme}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <CursorTag className="-right-[44px] top-[172px]" align="end" tone="azure">
            Mei Tanaka
          </CursorTag>
        </div>
      </div>

      <QuizJoinCard />
      <ScoreCard />
    </div>
  )
}

function QuizJoinCard() {
  const [code, setCode] = useState('')
  return (
    <div className="absolute left-0 top-[214px] w-[174px]">
      <div className="rounded-[14px] border border-line bg-card p-3 shadow-float">
        <p className="text-[11px] text-ink">{liveQuiz.eyebrow}</p>
        <form
          className="mt-2.5"
          onSubmit={(e) => {
            e.preventDefault()
            navigate('/quizzes')
          }}
        >
          <p className="text-center font-display text-[12px] font-medium text-ink">{liveQuiz.title}</p>
          <p className="mt-1 text-center text-[10.5px] leading-snug text-muted">{liveQuiz.body}</p>
          <label className="sr-only" htmlFor="quiz-code">
            {liveQuiz.label}
          </label>
          <input
            id="quiz-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder={liveQuiz.placeholder}
            maxLength={8}
            className="mt-2.5 h-8 w-full rounded-[7px] border border-line-strong px-2 font-mono text-[12px] tracking-[0.12em] text-ink placeholder:text-[#8b8b95] focus:border-flame-strong focus:outline-none focus:ring-2 focus:ring-flame/25"
          />
          <p className="mt-1.5 text-center text-[9.5px] leading-tight text-faint">{liveQuiz.hint}</p>
          <button
            type="submit"
            className="mt-2.5 h-8 w-full rounded-[7px] bg-flame-strong font-display text-[11.5px] font-medium text-white shadow-glow transition-colors hover:bg-flame-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flame-strong"
          >
            {liveQuiz.action}
          </button>
        </form>
      </div>
    </div>
  )
}

const badgeIcons = { points: Sparkles, rank: Trophy, medal: Check }
const badgeTones = { points: 'bg-flame-soft text-flame-ink', rank: 'bg-azure-soft text-indigo-ink', medal: 'bg-warn-soft text-warn' }

function ScoreCard() {
  return (
    <div className="absolute left-[222px] top-[270px] w-[318px]">
      <div className="flex gap-3 rounded-[14px] border border-line bg-card p-3 shadow-float">
        <div className="w-[126px] shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="round size-1.5 animate-ping-soft rounded-full bg-flame" />
            <span className="flex items-center">
              {hero.avatars.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  width={16}
                  height={16}
                  className={cx('round shrink-0 rounded-full object-cover ring-2 ring-white', i > 0 && '-ml-2')}
                />
              ))}
            </span>
            <span className="text-[9.5px] leading-tight text-muted">{scoreCard.active}</span>
          </div>
          <p className="mt-3 font-display text-[22px] font-medium leading-none text-ink">
            {scoreCard.score}
            <span className="text-[13px] text-faint">/{scoreCard.outOf}</span>
            <span className="ml-1.5 align-middle text-[9.5px] font-normal text-muted">{scoreCard.scoreLabel}</span>
          </p>
          <ul className="mt-3 flex justify-between gap-1">
            {scoreCard.badges.map((b) => {
              const Icon = badgeIcons[b.icon]
              return (
                <li key={b.label} className="flex flex-col items-center gap-1">
                  <span className={cx('round grid size-5 place-items-center rounded-full', badgeTones[b.icon])}>
                    <Icon className="size-2.5" aria-hidden />
                  </span>
                  <span className="whitespace-nowrap text-[8.5px] text-muted">{b.label}</span>
                </li>
              )
            })}
          </ul>
        </div>
        <ul className="flex min-w-0 flex-1 flex-col gap-2">
          {scoreCard.rounds.map((r) => (
            <li key={r.title}>
              <Link
                href="/quizzes"
                className="flex items-center gap-2 rounded-[10px] border border-line bg-card p-2 shadow-[0_4px_14px_-8px_rgb(18_18_20/0.18)] transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-flame-strong"
              >
                <span className={cx('grid size-6 shrink-0 place-items-center rounded-[6px]', r.tone === 'flame' ? 'bg-flame-soft text-flame-ink' : 'bg-wash-2 text-ink')}>
                  <Trophy className="size-3" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-medium text-ink">{r.title}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-[9.5px] text-muted">
                    <Clock className="size-2.5" aria-hidden />
                    {r.meta}
                  </span>
                </span>
                <ArrowUpRight className="size-3 shrink-0 text-faint" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function Hero() {
  return (
    <section className="relative overflow-hidden" aria-labelledby="hero-title">
      <Container className="grid grid-cols-1 items-center gap-14 pb-16 pt-8 lg:grid-cols-[1fr_540px] lg:gap-10 lg:pb-20 lg:pt-[106px]">
        <div className="max-w-[560px]">
          <Reveal>
            <Link
              href={hero.badgeHref}
              className="inline-flex h-10 items-center gap-3 rounded-full border border-line bg-card py-1 pl-1 pr-3.5 text-[14px] text-ink shadow-[0_4px_16px_-8px_rgb(18_18_20/0.16)] transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-flame-strong"
            >
              <span className="round inline-flex h-8 items-center rounded-full bg-flame-soft px-3 text-[13.5px] text-flame-ink">{hero.badgeLabel}</span>
              {hero.badge}
              <ArrowRight className="size-[15px] shrink-0" aria-hidden />
            </Link>
          </Reveal>
          <h1 id="hero-title" className="mt-10 font-display text-[46px] leading-[1.08] tracking-[-0.03em] text-ink sm:text-[58px] lg:text-[62px]">
            <span className="block font-light">{hero.titleLead}</span>
            <span className="block font-medium">{hero.titleAccent}</span>
          </h1>
          <p className="mt-7 max-w-[490px] text-[17px] leading-[1.6] text-muted">{hero.lead}</p>
          <div className="mt-9 flex flex-wrap gap-3.5">
            <Button href={hero.primary.href} size="lg" arrow>
              {hero.primary.label}
            </Button>
            <Button href={hero.secondary.href} size="lg" variant="outline">
              {hero.secondary.label}
            </Button>
          </div>
          <p className="mt-6 flex items-center gap-2 text-[14px] text-ink">
            <span className="font-display font-medium">{hero.rating}</span>
            <span className="flex items-center gap-0.5 text-[#f5a524]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} />
              ))}
            </span>
            <span className="sr-only">out of 5 stars,</span>
            <span className="mr-1.5 text-muted">{hero.ratingNote}</span>
            <span className="flex items-center">
              {hero.avatars.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  width={26}
                  height={26}
                  className={cx('round shrink-0 rounded-full object-cover ring-2 ring-white', i > 0 && '-ml-2')}
                />
              ))}
            </span>
          </p>
        </div>

        <div className="mx-auto w-full max-w-[540px]">
          <Scaled width={540} height={400}>
            <BookShelf />
          </Scaled>
        </div>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Logos                                                               */
/* ------------------------------------------------------------------ */

const logoglyphs = {
  cross: (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
      <path d="M12 3v18M6 9h12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  ),
  book: (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  ),
  dove: (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
      <path d="M3 13c4 1 7 0 9-3 1.6 3.6 4.4 5 7 5-1.2 3.4-4.2 5-7.5 4C8 21 4 18 3 13z" fill="currentColor" />
    </svg>
  ),
  sun: (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
      <circle cx="12" cy="12" r="4.2" fill="currentColor" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  none: null,
}

function Logos() {
  return (
    <section className="pb-20 pt-4">
      <Container>
        <h2 className="text-center text-[14.5px] text-muted">{logosTitle}</h2>
        <ul className="mt-9 grid grid-cols-2 items-center gap-x-6 gap-y-8 sm:grid-cols-3 lg:flex lg:justify-between">
          {logos.map((l) => (
            <li key={l.name} className={cx('flex items-center justify-center gap-2 lg:justify-start', l.className)}>
              {l.glyph !== 'none' ? logoglyphs[l.glyph] : null}
              {l.name === 'psalter' ? (
                <span>{l.name}</span>
              ) : l.name === 'lamp & light' ? (
                <span>
                  lamp <em>&amp;</em> light
                </span>
              ) : (
                <span>{l.name}</span>
              )}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Workspace / dashboard                                               */
/* ------------------------------------------------------------------ */

const appIcons = { home: BookOpen, read: ScrollText, quiz: Trophy, music: Music4, kids: Smile, devotions: Feather }

function WorkspaceMock() {
  return (
    <div className="flex h-[360px] w-[620px] overflow-hidden rounded-[16px] border border-line bg-card shadow-float">
      <aside className="w-[150px] shrink-0 border-r border-line bg-wash px-3 py-4">
        <div className="flex items-center gap-2 px-1.5">
          <span className="grid size-5 place-items-center rounded-[6px] bg-flame-strong text-white">
            <BookOpen className="size-3" aria-hidden />
          </span>
          <span className="font-display text-[14px] font-medium text-ink">YourBible</span>
        </div>
        <ul className="mt-5 flex flex-col gap-0.5">
          {workspace.navInApp.map((n) => {
            const Icon = appIcons[n.icon]
            return (
              <li
                key={n.label}
                className={cx(
                  'flex h-8 items-center gap-2 rounded-[8px] px-2 text-[12.5px]',
                  n.active ? 'bg-card font-medium text-ink shadow-[0_1px_3px_rgb(18_18_20/0.08)]' : 'text-muted',
                )}
              >
                <Icon className="size-3.5" aria-hidden />
                {n.label}
              </li>
            )
          })}
        </ul>
      </aside>
      <div className="min-w-0 flex-1 p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-display text-[18px] font-medium text-ink">{workspace.hello}</p>
            <p className="text-[12px] text-muted">{workspace.sub}</p>
          </div>
          <div className="round inline-flex rounded-full bg-wash-2 p-[3px]">
            {workspace.toggle.map((t, i) => (
              <span
                key={t}
                className={cx(
                  'round relative inline-flex h-6 items-center rounded-full px-2.5 font-display text-[11.5px] font-semibold',
                  i === 0 ? 'text-ink' : 'text-muted',
                )}
              >
                {i === 0 ? <span className="round absolute inset-0 rounded-full bg-card shadow-card" /> : null}
                <span className="relative">{t}</span>
              </span>
            ))}
          </div>
        </div>
        <ul className="mt-4 grid grid-cols-3 gap-2.5">
          {workspace.stats.map((s) => (
            <li key={s.label} className="rounded-[12px] border border-line p-3">
              <p className="text-[11px] text-muted">{s.label}</p>
              <p className="mt-1 font-display text-[19px] font-medium tracking-[-0.02em] text-ink">{s.value}</p>
              <p className="mt-0.5 text-[11px] font-medium text-ok">{s.delta}</p>
            </li>
          ))}
        </ul>
        <div className="mt-3 rounded-[12px] border border-line p-3">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-ink">{workspace.chart.label}</p>
            <p className="text-[11px] text-muted">{workspace.chart.range}</p>
          </div>
          <div className="mt-2 h-[92px]">
            <div className="flex h-full items-end gap-[5px]">
              {workspace.chart.bars.map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${h}%` }}
                  className={cx('flex-1 rounded-[4px] transition-[height] duration-700 ease-[var(--ease-brand)]', i === workspace.chart.bars.length - 1 ? 'bg-flame' : 'bg-flame-tint')}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Workspace() {
  return (
    <section className="py-16 lg:py-24" aria-labelledby="workspace-title">
      <Container>
        <Reveal>
          <div className="flex flex-col items-center gap-3 text-center">
            <h2 id="workspace-title" className={sectionTitle}>
              {workspace.title}
            </h2>
            <p className="mx-auto max-w-[620px] text-[15.5px] leading-relaxed text-muted">{workspace.lead}</p>
          </div>
        </Reveal>
        <Reveal delay={0.06}>
          <div className="mt-14 grid grid-cols-1 gap-5 rounded-[var(--radius-panel)] border border-line bg-card p-4 shadow-card sm:p-6 lg:grid-cols-[1.75fr_1fr_1fr] lg:p-12">
            <div className="overflow-hidden rounded-[18px] bg-flame-soft px-5 pt-8 sm:px-8 lg:pt-14">
              <Scaled width={620} height={360}>
                <WorkspaceMock />
              </Scaled>
            </div>
            {workspace.sideCards.map((c, i) => (
              <div key={c.title} className="flex flex-col items-center rounded-[18px] border border-line px-6 py-10 text-center">
                <span
                  className={cx(
                    'round grid size-14 place-items-center rounded-full',
                    i === 0 ? 'bg-flame-soft text-flame-ink' : 'bg-wash-2 text-ink',
                  )}
                >
                  {i === 0 ? <Sparkles className="size-6" aria-hidden /> : <ScrollText className="size-6" aria-hidden />}
                </span>
                <h3 className="mt-7 font-display text-[19px] font-medium tracking-[-0.015em] text-ink">{c.title}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{c.body}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Features                                                            */
/* ------------------------------------------------------------------ */

function FeatureCard({ item, delay, children }: { item: { title: string; body: string; href: string }; delay: number; children: ReactNode }) {
  return (
    <Reveal delay={delay} className="h-full">
      <article className="group flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-card p-6 shadow-card sm:p-7">
        <div className="flex-1 rounded-[14px] bg-wash p-4 sm:p-5">{children}</div>
        <div className="mt-6 flex items-end justify-between gap-6">
          <div>
            <h3 className="font-display text-[19px] font-medium tracking-[-0.015em] text-ink">{item.title}</h3>
            <p className="mt-1.5 max-w-[420px] text-[14.5px] leading-relaxed text-muted">{item.body}</p>
          </div>
          <Link
            href={item.href}
            aria-label={`${item.title}: learn more`}
            className="grid size-11 shrink-0 place-items-center rounded-[10px] border border-line text-ink transition-colors hover:border-flame-strong hover:bg-flame-soft hover:text-flame-ink focus-visible:outline-2 focus-visible:outline-flame-strong"
          >
            <ArrowUpRight className="size-[18px]" aria-hidden />
          </Link>
        </div>
      </article>
    </Reveal>
  )
}

const kindIcons = { read: BookOpen, quiz: Trophy, music: Music4 }

function PlanMock() {
  return (
    <div className="rounded-[14px] border border-line bg-card p-2 shadow-card">
      <p className="px-2 pb-1 pt-1.5 text-[12.5px] text-muted">{planList.title}</p>
      <ul className="flex flex-col">
        {planList.items.map((it) => {
          const Icon = kindIcons[it.kind]
          return (
            <li key={it.title} className="flex items-center gap-2.5 rounded-[10px] py-1 pr-2 transition-colors hover:bg-wash">
              <GripDots />
              <span className="grid size-6 shrink-0 place-items-center rounded-[6px] bg-wash-2 text-ink">
                <Icon className="size-3" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink">{it.title}</span>
              <span className="shrink-0 text-[12px] tabular-nums text-faint">{it.meta}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function QuizMock() {
  return (
    <div className="rounded-[14px] border border-line bg-card p-3 shadow-card">
      <div className="flex items-center justify-between px-1.5 py-1">
        <p className="text-[13px] font-medium text-ink">{quizMock.title}</p>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[6px] bg-flame-soft px-2 py-[3px] text-[10.5px] font-medium leading-none text-flame-ink">
          <span className="size-1.5 rounded-full bg-flame" />
          {quizMock.chip}
        </span>
      </div>
      <p className="px-1.5 text-[13px] leading-snug text-ink">{quizMock.question}</p>
      <ul className="mt-2.5 flex flex-col gap-1.5">
        {quizMock.options.map((o, i) => (
          <li
            key={o}
            className={cx(
              'flex items-center gap-2 rounded-[8px] border px-2 py-1.5 text-[12px]',
              i === quizMock.answer ? 'border-flame-tint bg-flame-soft text-flame-ink' : 'border-line text-body',
            )}
          >
            <span className={cx('grid size-4 shrink-0 place-items-center rounded-[4px] text-[9px] font-semibold', i === quizMock.answer ? 'bg-flame-strong text-white' : 'bg-wash-2 text-muted')}>
              {String.fromCharCode(65 + i)}
            </span>
            {o}
            {i === quizMock.answer ? <Check className="ml-auto size-3" aria-hidden /> : null}
          </li>
        ))}
      </ul>
      <div className="mt-3 rounded-[10px] bg-wash p-2.5">
        <p className="text-[11.5px] font-medium text-ink">Your best scores</p>
        <ul className="mt-1.5 flex flex-col gap-1">
          {quizMock.board.map((b, i) => (
            <li key={b.name} className="flex items-center gap-2 text-[11.5px]">
              <span className="grid size-4 place-items-center rounded-full bg-card text-[9px] font-semibold text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-ink">{b.name}</span>
              <span className="tabular-nums text-muted">{b.pts}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-muted">
          {quizMock.joinLabel} <span className="font-mono text-ink">{quizMock.code}</span>
        </p>
      </div>
    </div>
  )
}

const storyIcons = { sun: Sun, cloud: Cloud, shield: Shield }

function StoryMock() {
  return (
    <div className="rounded-[14px] border border-line bg-card p-2 shadow-card">
      <p className="px-2 pb-1 pt-1.5 text-[12.5px] text-muted">Eight stories for bedtime</p>
      <ul className="flex flex-col gap-1.5">
        {storyMock.map((s) => {
          const Icon = storyIcons[s.icon]
          return (
            <li key={s.title}>
              <Link
                href="/kids"
                className="flex items-center gap-2.5 rounded-[10px] border border-line p-2 transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-flame-strong"
              >
                <span className={cx('grid size-6 shrink-0 place-items-center rounded-[6px]', s.tone === 'flame' ? 'bg-flame-soft text-flame-ink' : 'bg-wash-2 text-ink')}>
                  <Icon className="size-3" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11.5px] font-medium text-ink">{s.title}</span>
                  <span className="mt-0.5 block text-[9.5px] text-muted">{s.meta}</span>
                </span>
                <ArrowUpRight className="size-3 shrink-0 text-faint" aria-hidden />
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function InsightsMock() {
  const bars = [100, 92, 84, 80, 74, 71]
  return (
    <div className="rounded-[14px] border border-line bg-card p-4 shadow-card">
      <div className="flex items-baseline justify-between">
        <p className="text-[13px] text-muted">Completion by book</p>
        <p className="font-display text-[20px] font-medium text-ink">71%</p>
      </div>
      <div className="mt-3 flex h-[110px] items-end gap-1.5">
        {bars.map((v, i) => (
          <span
            key={i}
            style={{ height: `${v}%` }}
            className={cx('flex-1 rounded-[4px]', i === bars.length - 1 ? 'bg-flame' : 'bg-flame-tint')}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[9.5px] text-faint">
        <span>Genesis</span>
        <span>Psalms</span>
        <span>John</span>
        <span>Romans</span>
      </div>
    </div>
  )
}

function Features() {
  const [one, two, three, four] = features.items
  return (
    <section className="bg-canvas py-20 lg:py-28" aria-labelledby="features-title">
      <Container>
        <Reveal>
          <div className="flex flex-col items-center gap-3 text-center">
            <Eyebrow>{features.eyebrow}</Eyebrow>
            <h2 id="features-title" className={sectionTitle}>
              {features.title}
            </h2>
            <p className="mx-auto max-w-[620px] text-[15.5px] leading-relaxed text-muted">{features.lead}</p>
          </div>
        </Reveal>
        <div className="mt-14 grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_1fr]">
          <FeatureCard item={one} delay={0}>
            <PlanMock />
          </FeatureCard>
          <FeatureCard item={two} delay={0.06}>
            <QuizMock />
          </FeatureCard>
          <FeatureCard item={three} delay={0.04}>
            <StoryMock />
          </FeatureCard>
          <FeatureCard item={four} delay={0.1}>
            <InsightsMock />
          </FeatureCard>
        </div>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* How it works                                                        */
/* ------------------------------------------------------------------ */

function HowItWorks() {
  return (
    <section className="py-20 lg:py-28" aria-labelledby="how-title">
      <Container className="grid grid-cols-1 items-center gap-14 lg:grid-cols-2">
        <Reveal>
          <div className="relative">
            <img
              src={images.hero}
              alt="An open Bible on a sunlit wooden table beside a mug of coffee"
              className="aspect-[4/3] w-full rounded-[var(--radius-panel)] object-cover"
            />
            <div className="absolute -bottom-5 left-4 flex items-center gap-3 rounded-[14px] border border-line bg-card p-3 pr-5 shadow-float sm:left-8">
              <span className="grid size-10 place-items-center rounded-[10px] bg-flame-soft text-flame-ink">
                <BookOpen className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-[12.5px] text-muted">{steps.floatCard.label}</span>
                <span className="block font-display text-[16px] font-medium text-ink">{steps.floatCard.value}</span>
              </span>
            </div>
          </div>
        </Reveal>
        <div>
          <Reveal>
            <div className="flex flex-col items-start gap-3">
              <Eyebrow>{steps.eyebrow}</Eyebrow>
              <h2 id="how-title" className={sectionTitle}>
                {steps.title}
              </h2>
            </div>
          </Reveal>
          <ol className="mt-10 flex flex-col gap-4">
            {steps.items.map((s, i) => (
              <li key={s.step}>
                <Reveal delay={i * 0.04}>
                  <div className="rounded-[var(--radius-card)] border border-line bg-card p-5 shadow-card">
                    <span className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-[7px] bg-azure-soft px-2 text-[12px] font-medium leading-none text-indigo-ink">
                      {s.step}
                    </span>
                    <h3 className="mt-3 font-display text-[18px] font-medium text-ink">{s.title}</h3>
                    <p className="mt-1 text-[14.5px] leading-relaxed text-muted">{s.body}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Dark band                                                           */
/* ------------------------------------------------------------------ */

function Band() {
  return (
    <section className="pb-20 lg:pb-28">
      <Container>
        <Reveal>
          <div className="grid grid-cols-1 overflow-hidden rounded-[var(--radius-panel)] bg-night text-on-dark lg:grid-cols-2">
            <div className="p-8 sm:p-12">
              <div className="flex flex-col items-start gap-3">
                <h2 className="text-balance font-display text-[30px] font-medium leading-[1.12] tracking-[-0.025em] text-white sm:text-[38px]">
                  {band.title}
                </h2>
                <p className="max-w-[620px] text-[15.5px] leading-relaxed text-[#c9c9d1]">{band.lead}</p>
              </div>
              <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {band.points.map((p) => (
                  <li key={p} className="flex items-start gap-2.5 text-[15px] text-[#e4e4e9]">
                    <span className="round mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-flame-strong text-white">
                      <Check className="size-3" aria-hidden />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
              <div className="mt-9 flex flex-wrap gap-3">
                <Button href={band.primary.href} size="lg" arrow>
                  {band.primary.label}
                </Button>
                <Button href={band.secondary.href} size="lg" variant="outline" className="border-white/20 bg-white/5 text-white hover:bg-white/10">
                  {band.secondary.label}
                </Button>
              </div>
            </div>
            <img
              src={images.kids}
              alt="A watercolour painting of animals in an ark on a green sea"
              className="h-full min-h-[280px] w-full object-cover object-[50%_32%]"
            />
          </div>
        </Reveal>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Proof: stats and quotes                                             */
/* ------------------------------------------------------------------ */

function Proof() {
  return (
    <section className="bg-canvas py-20 lg:py-28" aria-labelledby="proof-title">
      <Container>
        <Reveal>
          <div className="flex flex-col items-center gap-3 text-center">
            <Eyebrow>{proof.eyebrow}</Eyebrow>
            <h2 id="proof-title" className={sectionTitle}>
              {proof.title}
            </h2>
          </div>
        </Reveal>
        <ul className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {proof.stats.map((s) => (
            <li key={s.label}>
              <div className="rounded-[var(--radius-card)] border border-line bg-card p-5 text-center shadow-card">
                <p className="font-display text-[32px] font-medium tracking-[-0.03em] text-ink">{s.value}</p>
                <p className="text-[14px] text-muted">{s.label}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-5 columns-1 gap-5 md:columns-2 lg:columns-3 [&>*]:mb-5">
          {proof.quotes.map((q) => (
            <div key={q.name} className="break-inside-avoid">
              <figure className="rounded-[var(--radius-card)] border border-line bg-card p-6 shadow-card">
                <span className="inline-flex items-center gap-0.5 text-[#f5a524]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} />
                  ))}
                </span>
                <blockquote className="mt-3 text-[15.5px] leading-relaxed text-ink">{q.quote}</blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  <img src={q.avatar} alt="" width={40} height={40} className="round shrink-0 rounded-full object-cover" />
                  <span>
                    <span className="block font-display text-[15px] font-medium text-ink">{q.name}</span>
                    <span className="block text-[13px] text-muted">{q.role}</span>
                  </span>
                </figcaption>
              </figure>
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Closing call to action                                              */
/* ------------------------------------------------------------------ */

function Closing() {
  return (
    <section className="py-20 lg:py-24">
      <Container>
        <Reveal>
          <div className="relative overflow-hidden rounded-[var(--radius-panel)] bg-flame-soft px-6 py-16 text-center sm:px-12">
            <div className="grid-dots pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(60%_60%_at_50%_50%,black,transparent)]" />
            <h2 className="relative mx-auto max-w-[640px] text-balance font-display text-[34px] font-medium leading-[1.1] tracking-[-0.025em] text-ink sm:text-[44px]">
              {closing.title}
            </h2>
            <p className="relative mx-auto mt-4 max-w-[480px] text-[16px] text-muted">{closing.lead}</p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <Button href={closing.primary.href} size="lg" arrow>
                {closing.primary.label}
              </Button>
              <Button href={closing.secondary.href} size="lg" variant="outline">
                {closing.secondary.label}
              </Button>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function Home() {
  return (
    <>
      <Hero />
      <Logos />
      <Workspace />
      <Features />
      <HowItWorks />
      <Band />
      <Proof />
      <Closing />
    </>
  )
}
