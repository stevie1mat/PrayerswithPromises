import { ChevronDown, Menu } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { AccountControl } from '../components/AccountControl'
import { Button } from '../components/Button'
import { Logo } from '../components/Logo'
import { Sheet } from '../components/Sheet'
import { brand, nav, studyNav } from '../content'
import { cx } from '../lib/cx'
import { isCurrent, Link, useLocation } from '../lib/router'

/*
  Sticky top bar. Six primary destinations fit: Read, Topics, Plans, a Study
  menu (books, dictionary, quizzes, hymns), Devotions and Kids. Below lg the
  links move into a side sheet with every section listed flat.
*/
export function Nav() {
  const { path } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [study, setStudy] = useState(false)
  const studyRef = useRef<HTMLLIElement>(null)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    setOpen(false)
    setStudy(false)
  }, [path])

  useEffect(() => {
    if (!study) return
    const down = (e: PointerEvent) => {
      if (!studyRef.current?.contains(e.target as Node)) setStudy(false)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStudy(false)
    }
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('keydown', key)
    }
  }, [study])

  const linkClass =
    'inline-flex h-10 items-center rounded-[10px] px-3.5 text-[15px] text-ink transition-colors hover:bg-ink/[0.04] focus-visible:outline-2 focus-visible:outline-flame-strong aria-[current=page]:text-flame-ink'

  const mobile = [...nav.slice(0, 3), ...studyNav, ...nav.slice(3)]
  const studyActive = studyNav.some((s) => isCurrent(s.href, path))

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
          <ul className="flex items-center gap-1">
            {nav.slice(0, 3).map((n) => (
              <li key={n.href}>
                <Link href={n.href} aria-current={isCurrent(n.href, path) ? 'page' : undefined} className={linkClass}>
                  {n.label}
                </Link>
              </li>
            ))}
            <li ref={studyRef} className="relative">
              <button
                type="button"
                aria-expanded={study}
                aria-haspopup="true"
                onClick={() => setStudy((v) => !v)}
                className={cx(linkClass, 'gap-1.5', studyActive && 'text-flame-ink')}
              >
                Study
                <ChevronDown className={cx('size-3.5 text-faint transition-transform', study && 'rotate-180')} aria-hidden />
              </button>
              {study ? (
                <div className="absolute left-1/2 top-full mt-1 w-[290px] -translate-x-1/2 rounded-[14px] border border-line bg-card p-1.5 shadow-pop">
                  {studyNav.map((s) => (
                    <Link
                      key={s.href}
                      href={s.href}
                      aria-current={isCurrent(s.href, path) ? 'page' : undefined}
                      className="block rounded-[9px] px-3 py-2.5 transition-colors hover:bg-wash aria-[current=page]:bg-flame-soft"
                    >
                      <span className="block font-display text-[14.5px] font-medium text-ink">{s.label}</span>
                      <span className="mt-0.5 block text-[12px] text-faint">{s.blurb}</span>
                    </Link>
                  ))}
                </div>
              ) : null}
            </li>
            {nav.slice(3).map((n) => (
              <li key={n.href}>
                <Link href={n.href} aria-current={isCurrent(n.href, path) ? 'page' : undefined} className={linkClass}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center justify-end gap-2.5">
          <AccountControl />
          <Button href="/read" size="md" className="max-lg:hidden">
            Read Bible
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
          {mobile.map((n) => (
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
          <Button href="/account" variant="outline" onClick={() => setOpen(false)}>Your account</Button>
          <Button href="/read" size="lg" arrow>
            Start reading
          </Button>
          <Button href={brand.youtube} size="lg" variant="outline">
            Visit our YouTube channel
          </Button>
          <Button href="/plans" size="lg" variant="outline">
            Find a reading plan
          </Button>
        </div>
      </Sheet>
    </header>
  )
}
