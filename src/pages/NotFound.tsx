import { ArrowLeft, BookOpen, Compass, Music, Sparkles } from 'lucide-react'

import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { Link } from '../lib/router'

export function NotFound() {
  return (
    <Container className="grid min-h-[70vh] place-items-center py-24">
      <div className="flex max-w-[520px] flex-col items-center text-center">
        <span className="round grid size-14 place-items-center rounded-full bg-flame-soft text-flame-ink">
          <Compass className="size-6" aria-hidden />
        </span>
        <p className="mt-5 font-display text-[13px] font-medium uppercase tracking-[0.14em] text-faint">404</p>
        <h1 className="mt-2 text-balance font-display text-[36px] font-medium tracking-[-0.03em] text-ink sm:text-[44px]">This path leads nowhere</h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-muted">
          The page you were looking for is not here. It may have moved, or the link may have a typo. Try one of these instead.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2.5">
          <Button href="/bible" icon={<BookOpen className="size-4" aria-hidden />}>
            Read the Bible
          </Button>
          <Button href="/quizzes" variant="outline" icon={<Sparkles className="size-4" aria-hidden />}>
            Quizzes
          </Button>
          <Button href="/songs" variant="outline" icon={<Music className="size-4" aria-hidden />}>
            Hymns
          </Button>
        </div>
        <Link href="/" className="mt-6 inline-flex items-center gap-1.5 text-[14px] text-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> Back to the home page
        </Link>
      </div>
    </Container>
  )
}
