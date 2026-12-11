import { CircleCheck, Cloud, CloudOff, LoaderCircle, LogOut, ShieldCheck, TriangleAlert, UserRound } from 'lucide-react'
import { useState } from 'react'

import { Button } from './Button'
import { Sheet } from './Sheet'
import { useAccount } from '../lib/account'
import { cx } from '../lib/cx'

/*
  Sign-in stays inside the existing header. The trigger opens a side sheet with
  the account state, save status, the explicit guest merge and sign-out.
  Nothing here is required to read the site.
*/

const googleUrl = () => `/api/auth/google/start?return=${encodeURIComponent(typeof window === 'undefined' ? '/' : window.location.pathname + window.location.search)}`

function SaveStateLine({ className }: { className?: string }) {
  const { user, saveState, saveError, pending, retry } = useAccount()
  if (!user) {
    return (
      <span className={cx('inline-flex items-center gap-1.5 text-[12.5px] text-muted', className)}>
        <Cloud className="size-3.5 text-faint" aria-hidden /> Saved on this device
      </span>
    )
  }
  if (saveState === 'error') {
    return (
      <span className={cx('inline-flex flex-wrap items-center gap-2 text-[12.5px] text-bad', className)} role="status">
        <CloudOff className="size-3.5" aria-hidden /> {saveError || 'Not saved.'}
        <button type="button" onClick={retry} className="rounded-[6px] px-1.5 py-0.5 font-medium text-flame-ink underline hover:no-underline">
          Retry
        </button>
      </span>
    )
  }
  if (saveState === 'saving') {
    return (
      <span className={cx('inline-flex items-center gap-1.5 text-[12.5px] text-muted', className)} role="status">
        <LoaderCircle className="size-3.5 animate-spin text-flame-ink" aria-hidden /> Saving…
      </span>
    )
  }
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-[12.5px] text-muted', className)} role="status">
      <CircleCheck className="size-3.5 text-ok" aria-hidden /> Saved to your account{pending ? ` · ${pending} waiting` : ''}
    </span>
  )
}

function Trigger({ onClick, className }: { onClick: () => void; className?: string }) {
  const { user, saveState } = useAccount()
  const initial = user?.name?.trim().charAt(0).toUpperCase() || user?.email.charAt(0).toUpperCase()
  const label = !user ? 'Sign in' : saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Not saved' : 'Account'
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={user ? 'Account and saves' : 'Sign in to save progress'}
      className={cx(
        'inline-flex h-11 items-center gap-2 rounded-[10px] border border-line-strong bg-card px-3 text-[14px] text-ink transition-colors hover:border-[#b9b9c1] hover:bg-wash focus-visible:outline-2 focus-visible:outline-flame-strong',
        className,
      )}
    >
      {user ? (
        initial ? (
          <span className="grid size-6 place-items-center rounded-full bg-flame-soft text-[12px] font-medium text-flame-ink">{initial}</span>
        ) : (
          <UserRound className="size-4" aria-hidden />
        )
      ) : (
        <UserRound className="size-4 text-muted" aria-hidden />
      )}
      <span className={cx('hidden xl:inline', saveState === 'error' && 'text-bad')}>{label}</span>
      {user && saveState !== 'idle' ? (
        <span
          className={cx('size-2 shrink-0 rounded-full', saveState === 'error' ? 'bg-bad' : saveState === 'saving' ? 'bg-flame' : 'bg-ok')}
          aria-hidden
        />
      ) : null}
    </button>
  )
}

export function AccountControl() {
  const [open, setOpen] = useState(false)
  const { configured, loading, user, storageError, guestData, mergeState, mergeError, signOut, mergeGuest, authResult, signingOut, logoutError } = useAccount()

  return (
    <>
      <Trigger onClick={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} title="Your account">
        <div className="flex flex-col gap-5 pb-8">
          {loading ? (
            <div className="flex items-center gap-2 text-[14px] text-muted">
              <LoaderCircle className="size-4 animate-spin" aria-hidden /> Checking sign-in…
            </div>
          ) : user ? (
            <div className="flex items-center gap-3 rounded-[12px] border border-line bg-card p-3.5">
              {user.picture ? (
                <img src={user.picture} alt="" width={40} height={40} className="size-10 rounded-full" referrerPolicy="no-referrer" />
              ) : (
                <span className="grid size-10 place-items-center rounded-full bg-flame-soft text-flame-ink">
                  <UserRound className="size-5" aria-hidden />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-display text-[15px] font-medium text-ink">{user.name || 'Signed in'}</p>
                <p className="truncate text-[12.5px] text-muted">{user.email}</p>
              </div>
            </div>
          ) : null}

          {!loading ? <SaveStateLine className="rounded-[10px] bg-wash px-3 py-2.5" /> : null}

          {storageError ? (
            <div className="rounded-[12px] border border-line bg-wash p-3.5">
              <p className="flex gap-2 text-[13px] leading-relaxed text-body">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-gold-ink" aria-hidden />
                {storageError}
              </p>
            </div>
          ) : null}

          {logoutError ? (
            <div className="rounded-[12px] border border-line bg-card p-3.5" role="alert">
              <p className="flex gap-2 text-[13px] leading-relaxed text-body">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-bad" aria-hidden />
                {logoutError}
              </p>
              <Button variant="outline" size="sm" className="mt-3" loading={signingOut} onClick={() => void signOut()}>
                Retry sign-out
              </Button>
            </div>
          ) : null}

          {!loading && !configured ? (
            <div>
              <h3 className="font-display text-[17px] font-medium text-ink">Save your progress across devices</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
                Google sign-in is optional and is not set up on this site yet. Everything stays free to read, and highlights, notes and
                progress are saved in this browser.
              </p>
            </div>
          ) : null}

          {!loading && configured && !user ? (
            <>
              <div>
                <h3 className="font-display text-[17px] font-medium text-ink">Save across your devices</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
                  Sign in with Google to save Bible highlights, notes, bookmarks, reading progress, plan progress, quiz best scores and
                  your reader preferences to your account. Reading never needs an account.
                </p>
              </div>
              <a
                href={googleUrl()}
                className="inline-flex h-11 items-center justify-center gap-2.5 rounded-[10px] border border-line-strong bg-card px-4 font-display text-[15px] font-medium text-ink shadow-[0_1px_2px_rgb(18_18_20/0.05)] transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-flame-strong"
              >
                <span className="grid size-5 place-items-center rounded-full bg-wash-2 text-[12px] font-semibold text-ink" aria-hidden>
                  G
                </span>
                Continue with Google
              </a>
              <p className="text-[12.5px] leading-relaxed text-muted">
                We ask Google only for your name, email address and profile picture. We never post anything. You can keep using the site
                without signing in.
              </p>
            </>
          ) : null}

          {user && guestData ? (
            <div className="rounded-[12px] border border-line bg-card p-3.5">
              <h3 className="font-display text-[15px] font-medium text-ink">
                {mergeState === 'merged' ? 'Guest progress copied' : 'Bring this device’s progress?'}
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                {mergeState === 'merged'
                  ? 'Your guest highlights, notes, bookmarks and progress are now in your account. The copy in this browser stays separate until you clear it.'
                  : 'This browser has guest highlights, notes or progress. You can copy them into your account. Your guest copy stays separate.'}
              </p>
              {mergeError ? <p className="mt-2 text-[12.5px] text-bad">{mergeError}</p> : null}
              {mergeState !== 'merged' ? (
                <Button variant="soft" size="sm" className="mt-3" loading={mergeState === 'merging'} onClick={() => void mergeGuest()}>
                  Merge guest progress
                </Button>
              ) : null}
            </div>
          ) : null}

          {user ? (
            <div className="mt-auto flex flex-col gap-2.5">
              <p className="flex items-start gap-2 text-[12px] leading-relaxed text-faint">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                Saved items are private to your account. Signing out removes them from this device’s view.
              </p>
              {authResult ? <span className="sr-only">Sign-in result: {authResult.status}</span> : null}
              <Button variant="outline" icon={<LogOut className="size-4" aria-hidden />} loading={signingOut} onClick={() => void signOut()}>
                Sign out
              </Button>
            </div>
          ) : null}

          <p className="border-t border-line pt-4 text-[12px] leading-relaxed text-faint">
            Without an account, your progress stays in this browser. Clearing browser data removes it.
          </p>
        </div>
      </Sheet>
    </>
  )
}
