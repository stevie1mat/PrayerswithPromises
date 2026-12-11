import { ArrowLeft, Check, Quote, RotateCcw, Trophy, X } from 'lucide-react'
import { useState } from 'react'

import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { Progress } from '../components/Progress'
import { Link } from '../lib/router'
import { quizBySlug, toneClasses } from '../content'
import { importedQuizBySlug } from '../imported/quiz-bank'
import { quizCards } from '../library'
import { read, write } from '../lib/storage'

type Best = { score: number; total: number }

/** Long quizzes are played in rounds so one sitting stays reasonable. */
const ROUND = 10

export function QuizPage({ slug }: { slug?: string }) {
  const quiz = slug ? (quizBySlug(slug) ?? importedQuizBySlug(slug)) : undefined

  if (!quiz) {
    return (
      <Container className="py-24">
        <EmptyState
          icon={<Trophy aria-hidden />}
          title="That quiz does not exist"
          body="It may have been renamed. The full list is a click away."
          action={<Button href="/quizzes">All quizzes</Button>}
        />
      </Container>
    )
  }

  return <Player key={quiz.slug} slug={quiz.slug} />
}

function Player({ slug }: { slug: string }) {
  const quiz = (quizBySlug(slug) ?? importedQuizBySlug(slug))!
  const total = quiz.questions.length
  const roundSize = total > ROUND ? ROUND : total
  const roundCount = Math.ceil(total / roundSize)
  const imported = Boolean(importedQuizBySlug(slug)) && !quizBySlug(slug)

  const [round, setRound] = useState(0)
  const start = round * roundSize
  const items = quiz.questions.slice(start, start + roundSize)
  const bestKey = roundCount > 1 ? `quiz-best:${quiz.slug}:${round + 1}` : `quiz-best:${quiz.slug}`
  const [best, setBest] = useState<Best | null>(() => read<Best | null>(bestKey, null))

  const [answers, setAnswers] = useState<(number | null)[]>(() => quiz.questions.map(() => null))
  const [index, setIndex] = useState(0)
  const [finished, setFinished] = useState(false)

  const question = items[index]
  const chosen = answers[start + index]
  const answered = chosen !== null
  const correct = chosen === question.answer
  const score = items.filter((_, i) => answers[start + i] === items[i].answer).length
  const tone = toneClasses[quiz.tone]
  const minutes = roundCount > 1 ? Math.max(1, Math.round(items.length * 0.5)) : quiz.minutes

  const choose = (option: number) => {
    if (answered) return
    setAnswers((prev) => prev.map((a, i) => (i === start + index ? option : a)))
  }

  const goRound = (next: number) => {
    const key = roundCount > 1 ? `quiz-best:${quiz.slug}:${next + 1}` : `quiz-best:${quiz.slug}`
    setRound(next)
    setIndex(0)
    setFinished(false)
    setBest(read<Best | null>(key, null))
  }

  const next = () => {
    if (index < items.length - 1) {
      setIndex(index + 1)
      return
    }
    setFinished(true)
    if (!best || score > best.score) {
      const value = { score, total: items.length }
      write(bestKey, value)
      setBest(value)
    }
  }

  const restart = () => {
    setAnswers((prev) => prev.map((a, i) => (i >= start && i < start + items.length ? null : a)))
    setIndex(0)
    setFinished(false)
  }

  if (finished) {
    const pct = Math.round((score / items.length) * 100)
    const verdict =
      pct === 100
        ? 'Perfect. You know this one cold.'
        : pct >= 75
          ? 'Strong work. A chapter or two and it is all yours.'
          : pct >= 50
            ? 'A good start. The references below will fill in the gaps.'
            : 'Plenty to discover. Read the passages and come back — this is not an exam.'
    const order = quizCards.findIndex((q) => q.slug === quiz.slug)
    const nextQuiz = quizCards[(order + 1) % quizCards.length]
    const moreRounds = round < roundCount - 1

    return (
      <Container className="max-w-[760px] py-14 sm:py-20">
        <div className="overflow-hidden rounded-[20px] border border-line bg-card shadow-card">
          <div className={`px-6 py-10 text-center sm:px-10 ${tone.panel}`}>
            <ScoreRing score={score} total={items.length} ink={tone.ink} />
            <h1 className="mt-5 font-display text-[30px] font-medium tracking-[-0.03em] text-ink sm:text-[36px]">{verdict}</h1>
            <p className="mt-1.5 text-[14px] text-body/70">
              {quiz.title}
              {roundCount > 1 ? ` · round ${round + 1} of ${roundCount}` : ''} · {score} of {items.length} correct
              {best ? ` · best ${best.score}/${best.total}` : ''}
            </p>
          </div>

          <div className="p-6 sm:p-8">
            <h2 className="font-display text-[13px] font-medium uppercase tracking-[0.14em] text-faint">Your answers</h2>
            <ol className="mt-4 flex flex-col divide-y divide-line">
              {items.map((q, i) => {
                const given = answers[start + i]
                const right = given === q.answer
                return (
                  <li key={q.q} className="flex gap-3 py-3.5">
                    <span className={`round mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${right ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad'}`}>
                      {right ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14.5px] font-medium text-ink">{q.q}</span>
                      {!right && given !== null ? <span className="mt-0.5 block text-[13px] text-bad">You said: {q.options[given]}</span> : null}
                      <span className="mt-0.5 block text-[13px] text-muted">
                        Answer: {q.options[q.answer]} {q.ref ? <span className="text-faint">· {q.ref}</span> : null}
                      </span>
                      {q.note ? <span className="mt-0.5 block text-[13px] leading-relaxed text-muted">{q.note}</span> : null}
                    </span>
                  </li>
                )
              })}
            </ol>

            <div className="mt-6 flex flex-wrap gap-2.5">
              {moreRounds ? (
                <Button onClick={() => goRound(round + 1)} arrow>
                  Round {round + 2}
                </Button>
              ) : null}
              <Button onClick={restart} icon={<RotateCcw className="size-4" aria-hidden />}>
                Try again
              </Button>
              <Button href={`/quizzes/${nextQuiz.slug}`} variant="outline" arrow>
                Next: {nextQuiz.title}
              </Button>
              <Button href="/quizzes" variant="ghost">
                All quizzes
              </Button>
            </div>
          </div>
        </div>
      </Container>
    )
  }

  return (
    <Container className="max-w-[760px] py-10 sm:py-14">
      <div className="flex items-center justify-between gap-4">
        <Link href="/quizzes" className="inline-flex items-center gap-1.5 text-[13.5px] text-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> All quizzes
        </Link>
        <p className="text-[12.5px] text-faint">
          {quiz.category} · {quiz.level}
          {best ? ` · best ${best.score}/${best.total}` : ''}
        </p>
      </div>

      {roundCount > 1 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-line bg-wash px-4 py-3">
          <p className="text-[12.5px] text-muted">
            Round {round + 1} of {roundCount} · questions {start + 1}–{start + items.length} of {total}
          </p>
          <label className="inline-flex items-center gap-2 text-[12.5px] text-muted">
            <span>Jump to</span>
            <select
              value={round}
              onChange={(e) => goRound(Number(e.target.value))}
              className="h-9 rounded-[8px] border border-line-strong bg-card px-2 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-flame-strong"
            >
              {Array.from({ length: roundCount }, (_, i) => (
                <option key={i} value={i}>
                  Round {i + 1}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}

      <div className="mt-6">
        <Progress value={index + (answered ? 1 : 0)} max={items.length} label={`Question ${index + 1} of ${items.length}`} />
        <div className="mt-2 flex items-center justify-between text-[12.5px] text-faint">
          <span>
            Question {index + 1} of {items.length}
          </span>
          <span>{answered ? (correct ? 'Correct' : 'Not quite') : `${minutes} min`}</span>
        </div>
      </div>

      <div className="mt-8 rounded-[18px] border border-line bg-card p-6 shadow-card sm:p-9">
        <p className={`inline-flex items-center gap-2 text-[11.5px] font-medium uppercase tracking-[0.14em] ${tone.ink}`}>
          <Trophy className="size-3.5" aria-hidden /> {quiz.title}
        </p>
        <h1 className="mt-3 text-balance font-display text-[26px] font-medium leading-[1.2] tracking-[-0.025em] text-ink sm:text-[31px]">{question.q}</h1>

        <div className="mt-6 flex flex-col gap-2.5" role="group" aria-label="Answers">
          {question.options.map((option, i) => {
            const isChosen = chosen === i
            const isAnswer = i === question.answer
            const state = !answered ? 'idle' : isAnswer ? 'right' : isChosen ? 'wrong' : 'dim'
            return (
              <button
                key={option}
                type="button"
                onClick={() => choose(i)}
                disabled={answered}
                className={[
                  'flex items-center gap-3.5 rounded-[12px] border px-4 py-3.5 text-left transition-colors duration-150',
                  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-flame-strong',
                  state === 'idle' && 'border-line bg-paper hover:border-flame-strong hover:bg-flame-soft/50',
                  state === 'right' && 'border-ok/40 bg-ok-soft',
                  state === 'wrong' && 'border-bad/40 bg-bad-soft',
                  state === 'dim' && 'border-line bg-paper opacity-60',
                  answered && 'cursor-default',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span
                  className={[
                    'round grid size-7 shrink-0 place-items-center rounded-full border font-display text-[12.5px] font-medium',
                    state === 'right' ? 'border-ok/30 bg-ok text-white' : state === 'wrong' ? 'border-bad/30 bg-bad text-white' : 'border-line-strong bg-card text-muted',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {state === 'right' ? <Check className="size-3.5" aria-hidden /> : state === 'wrong' ? <X className="size-3.5" aria-hidden /> : String.fromCharCode(65 + i)}
                </span>
                <span className="text-[15px] leading-snug text-ink">{option}</span>
              </button>
            )
          })}
        </div>

        <div aria-live="polite">
          {answered ? (
            <div className={`mt-6 rounded-[12px] border p-4 ${correct ? 'border-ok/25 bg-ok-soft/60' : 'border-bad/25 bg-bad-soft/50'}`}>
              <p className={`flex items-center gap-2 text-[13.5px] font-medium ${correct ? 'text-ok' : 'text-bad'}`}>
                {correct ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
                {correct ? 'That is right.' : 'Not quite.'}
                {question.ref ? <span className="font-normal text-muted">Reference: {question.ref}</span> : null}
              </p>
              {question.note ? (
                <p className="mt-2 flex gap-2 text-[14px] leading-relaxed text-body">
                  <Quote className="mt-0.5 size-3.5 shrink-0 text-faint" aria-hidden />
                  {question.note}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-6 flex items-center justify-between gap-4">
          <p className="text-[12.5px] text-faint">Choose one answer to continue.</p>
          <Button onClick={next} disabled={!answered} arrow>
            {index === items.length - 1 ? 'See results' : 'Next question'}
          </Button>
        </div>
      </div>

      {imported ? (
        <p className="mt-6 text-center text-[12.5px] leading-relaxed text-faint">
          Questions and explanations come from our original Bible quiz archive. Quoted Scripture there may follow a modern
          translation; every reference opens the King James Version.
        </p>
      ) : null}

      <p className="mt-6 flex items-center justify-center gap-2 text-[12px] text-faint">
        <Trophy className="size-3.5" aria-hidden /> Your best score is kept on this device, and in your account when you sign in.
      </p>
    </Container>
  )
}

function ScoreRing({ score, total, ink }: { score: number; total: number; ink: string }) {
  const pct = total === 0 ? 0 : score / total
  const circumference = 2 * Math.PI * 42
  return (
    <div className="relative mx-auto size-[112px]">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="6" className="text-white/60" />
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
          className={ink}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="font-display text-[30px] font-medium leading-none text-ink">
          {score}
          <span className="text-[18px] text-muted">/{total}</span>
        </span>
      </div>
    </div>
  )
}
