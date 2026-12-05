import { Menu } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '../components/Button'
import { Logo } from '../components/Logo'
import { Sheet } from '../components/Sheet'
import { nav } from '../content'
import { cx } from '../lib/cx'
import { isCurrent, Link, useLocation } from '../lib/router'

/*
  Sticky top bar, matched to the reference: a 104px bar on desktop with the
  wordmark left, the five sections centred in a grid, and two actions right.
  It gains a paper backing and a hairline once the page scrolls. Below lg the
  links move into a side sheet.
*/
export function Nav() {
  const { path } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => setOpen(false), [path])

  return (
    <header
      className={cx(
        'sticky top-0 z-50 transition-[background-color,box-shadow] duration-300',
        scrolled ? 'bg-paper/92 shadow-[0_1px_0_var(--color-line)] backdrop-blur-xl' : 'bg-paper',
      )}
    >
      <div className="mx-auto grid h-[76px] max-w-[1140px] grid-cols-[1fr_auto] items-center px-5 sm:px-8 lg:h-[104px] lg:grid-cols-[1fr_auto_1fr]">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-3">
            {nav.map((n) => (
              <li key={n.label}>
                <Link
                  href={n.href}
                  aria-current={isCurrent(n.href, path) ? 'page' : undefined}
                  className="inline-flex h-10 items-center rounded-[10px] px-3.5 text-[15px] text-ink transition-colors hover:bg-ink/[0.04] focus-visible:outline-2 focus-visible:outline-flame-strong aria-[current=page]:text-flame-ink"
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center justify-end gap-2.5">
          <Button href="/quizzes" variant="outline" size="md" className="max-sm:hidden">
            Take a quiz
          </Button>
          <Button href="/bible/john/1" size="md" className="max-lg:hidden">
            Start reading
          </Button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            className="grid size-11 place-items-center rounded-[10px] border border-line-strong bg-card text-ink focus-visible:outline-2 focus-visible:outline-flame-strong lg:hidden"
          >
            <Menu className="size-5" aria-hidden />
          </button>
        </div>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="Menu">
        <nav aria-label="Mobile" className="flex flex-col">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isCurrent(n.href, path) ? 'page' : undefined}
              className="flex h-14 min-h-12 items-center rounded-[10px] px-3 font-display text-[22px] font-medium text-ink hover:bg-wash focus-visible:outline-2 focus-visible:outline-flame-strong aria-[current=page]:text-flame-ink"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2 pt-8">
          <Button href="/bible/john/1" size="lg" arrow>
            Start reading John
          </Button>
          <Button href="/quizzes" size="lg" variant="outline">
            Take a quiz
          </Button>
        </div>
      </Sheet>
    </header>
  )
}
