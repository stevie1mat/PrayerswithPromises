import { brand } from '../content'
import { cx } from '../lib/cx'
import { Link } from '../lib/router'

/* The Prayers With Promises mark: a shallow oil lamp with a small gold flame. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cx('size-8', className)} aria-hidden>
      <path
        d="M5.6 18.4h20.8l-2.1 5.6a3.6 3.6 0 0 1-3.4 2.3H11.1a3.6 3.6 0 0 1-3.4-2.3l-2.1-5.6Z"
        fill="none"
        stroke="var(--color-flame-strong)"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path d="M25.4 18.4c2.4 0 4.1 1.1 4.1 2.5 0 1.4-1.5 2.4-3.5 2.4" fill="none" stroke="var(--color-flame-strong)" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 15.9c-2.9-2.2-2.2-6.4.8-7.9-.2 2 2.2 2.9 2.2 4.9 0 1.7-1.3 3-3 3Z" fill="var(--color-gold)" />
      <path d="M16 16.9v2" stroke="var(--color-flame-strong)" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  )
}

export function Logo({ className, tone = 'ink' }: { className?: string; tone?: 'ink' | 'white' }) {
  return (
    <Link
      href="/"
      className={cx(
        'inline-flex h-11 items-center gap-2.5 rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flame-strong',
        className,
      )}
      aria-label={`${brand.name} home`}
    >
      <Mark />
      <span className={cx('font-display text-[21px] font-medium leading-tight tracking-[-0.02em]', tone === 'ink' ? 'text-ink' : 'text-on-dark')}>
        Prayers With<br />Promises
      </span>
    </Link>
  )
}
