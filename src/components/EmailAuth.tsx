import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from './Button'
import { useAccount } from '../lib/account'
import { allowSignIn } from '../lib/storage'

type Mode = 'login' | 'register' | 'forgot' | 'complete'
const inputClass = 'mt-1.5 h-12 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[16px] text-ink focus:outline-2 focus:outline-flame-strong'

export function EmailAuth() {
  const { user, google, email: emailReady, emailDelivery, googleLinked, hasPassword, reload } = useAccount()
  const [mode, setMode] = useState<Mode>('login')
  const [token, setToken] = useState('')
  const [purpose, setPurpose] = useState('register')
  const [address, setAddress] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const id = useId()

  useEffect(() => {
    const readLink = () => {
      const hash = new URLSearchParams(window.location.hash.slice(1))
      if ((hash.get('action') === 'register' || hash.get('action') === 'reset') && hash.has('token')) {
        setToken(hash.get('token') || '')
        setPurpose(hash.get('action')!)
        setMode('complete')
        setError(''); setMessage(''); setPassword(''); setConfirmation('')
        // Keep bearer tokens out of the visible address bar and subsequent history.
        window.history.replaceState(null, '', window.location.pathname + window.location.search)
      }
    }
    readLink()
    window.addEventListener('hashchange', readLink)
    return () => window.removeEventListener('hashchange', readLink)
  }, [])

  function switchMode(next: Mode) {
    setMode(next); setPassword(''); setConfirmation(''); setError(''); setMessage('')
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setError(''); setMessage('')
    if (mode === 'complete' && password !== confirmation) { setError('The passwords do not match.'); return }
    setBusy(true)
    try {
      // Obtain a fresh CSRF cookie, including after recovery rotated cookies.
      const session = await fetch('/api/auth/session', { cache: 'no-store' })
      if (!session.ok) throw new Error('Sign-in is temporarily unavailable. Please try again.')
      const info = await session.json() as { csrfToken?: string }
      if (!info.csrfToken) throw new Error('Enable cookies for this site, then try again.')
      const path = mode === 'complete' ? 'complete' : mode === 'forgot' ? 'forgot' : mode === 'register' ? 'register' : 'login'
      const response = await fetch(`/api/auth/email/${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': info.csrfToken },
        body: JSON.stringify(mode === 'complete' ? { token, password } : { email: user?.email || address, ...(mode === 'register' ? { name } : { password }) }),
      })
      const data = await response.json() as { error?: string; message?: string; reset?: boolean }
      if (!response.ok) throw new Error(data.error || 'Please try again.')
      setPassword(''); setConfirmation('')
      if (mode === 'login' || mode === 'complete') {
        allowSignIn()
        await reload()
        setToken(''); setMode('login')
      }
      setMessage(data.message || 'You’re signed in.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check your connection and try again.')
    } finally { setBusy(false) }
  }

  if (user && mode !== 'complete') return <div className="grid gap-3 border-t border-line pt-4">
    <h3 className="font-display text-[17px] text-ink">Sign-in methods</h3>
    <p className="text-[13.5px] text-muted">{hasPassword ? 'Email and password are enabled.' : 'Add a password by verifying your account email.'}{googleLinked ? ' Google is connected.' : ''}</p>
    {!hasPassword && emailReady ? <Button variant="outline" loading={busy} onClick={() => { setMode('register'); setAddress(user.email) }}>Add an email password</Button> : null}
    {mode === 'register' && !hasPassword ? <form onSubmit={submit} className="grid gap-3"><p className="text-[13px] text-muted">{emailDelivery ? `We’ll send a verification link to ${user.email}. Open it to choose your password.` : 'Email delivery is temporarily unavailable. Please try again later.'}</p><Button type="submit" loading={busy} disabled={!emailDelivery}>Send verification email</Button></form> : null}
    {google && !googleLinked ? <a href="/api/auth/google/start?link=1&return=%2Faccount" onClick={() => allowSignIn()} className="text-[14px] text-flame-ink underline">Connect Google to this account</a> : null}
    {error ? <p role="alert" className="text-[13px] text-bad">{error}</p> : null}
    {message ? <p role="status" className="text-[13px] text-ok">{message}</p> : null}
  </div>

  return <div className="grid gap-4">
    <div>
      <h3 className="font-display text-[21px] font-medium text-ink">{mode === 'complete' ? purpose === 'reset' ? 'Choose a new password' : 'Verify email and choose a password' : mode === 'register' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Welcome back'}</h3>
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{mode === 'register' ? 'We’ll email a link to verify your address and choose your password.' : mode === 'complete' ? 'Use a unique passphrase of 15–128 characters. Spaces are welcome.' : mode === 'forgot' ? 'Enter your account email to request a reset link.' : 'Sign in to keep your notes and reading progress across devices. Reading is always free.'}</p>
    </div>
    {mode === 'login' && google ? <>
      <a href={`/api/auth/google/start?return=${encodeURIComponent(window.location.pathname + window.location.search)}`} onClick={() => allowSignIn()} className="inline-flex h-12 items-center justify-center gap-2 rounded-[10px] border border-line-strong bg-card font-display text-[15px] text-ink hover:bg-wash"><span aria-hidden className="font-semibold">G</span> Continue with Google</a>
      {emailReady ? <p className="text-center text-[12px] text-faint">or use your email</p> : null}
    </> : null}
    {emailReady || mode === 'complete' ? <form onSubmit={submit} className="grid gap-4" aria-label={mode === 'complete' ? 'Choose password' : mode === 'register' ? 'Register with email' : mode === 'forgot' ? 'Request password reset' : 'Sign in with email'}>
      {mode === 'register' ? <label htmlFor={`${id}-name`} className="text-[14px] text-body">Name <span className="text-faint">(optional)</span><input id={`${id}-name`} autoComplete="name" maxLength={120} value={name} onChange={e => setName(e.target.value)} className={inputClass} /></label> : null}
      {mode !== 'complete' ? <label htmlFor={`${id}-email`} className="text-[14px] text-body">Email address<input id={`${id}-email`} type="email" inputMode="email" autoComplete="email" required maxLength={254} value={address} onChange={e => setAddress(e.target.value)} className={inputClass} /></label> : null}
      {mode === 'login' || mode === 'complete' ? <label htmlFor={`${id}-password`} className="text-[14px] text-body">{mode === 'complete' ? 'New password' : 'Password'}<input id={`${id}-password`} type="password" autoComplete={mode === 'complete' ? 'new-password' : 'current-password'} required minLength={mode === 'complete' ? 15 : undefined} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} className={inputClass} /></label> : null}
      {mode === 'complete' ? <label htmlFor={`${id}-confirm`} className="text-[14px] text-body">Confirm password<input id={`${id}-confirm`} type="password" autoComplete="new-password" required minLength={15} maxLength={128} value={confirmation} onChange={e => setConfirmation(e.target.value)} className={inputClass} /></label> : null}
      {error ? <p role="alert" className="text-[13px] leading-relaxed text-bad">{error}</p> : null}
      {message ? <p role="status" className="text-[13px] leading-relaxed text-ok">{message}</p> : null}
      {!emailDelivery && (mode === 'register' || mode === 'forgot') ? <p role="status" className="text-[13px] leading-relaxed text-muted">Email delivery is temporarily unavailable. You can still sign in with an existing email/password account{google ? ' or continue with Google' : ''}.</p> : null}
      <Button type="submit" loading={busy} disabled={!emailDelivery && (mode === 'register' || mode === 'forgot')}>{mode === 'complete' ? purpose === 'reset' ? 'Update password' : 'Verify and create account' : mode === 'register' ? 'Send verification email' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}</Button>
    </form> : <p className="text-[13px] text-muted">Email sign-in is temporarily unavailable. {google ? 'You can continue with Google.' : 'Please try again later.'}</p>}
    <div className="flex flex-wrap gap-x-4 gap-y-2 text-[13.5px] text-flame-ink">
      {mode !== 'login' ? <button type="button" disabled={busy} onClick={() => switchMode('login')} className="underline">Back to sign in</button> : null}
      {mode === 'login' && emailReady ? <><button type="button" onClick={() => switchMode('register')} className="underline">Create account</button><button type="button" onClick={() => switchMode('forgot')} className="underline">Forgot password?</button></> : null}
      {mode === 'complete' && emailReady ? <button type="button" disabled={busy} onClick={() => switchMode(purpose === 'reset' ? 'forgot' : 'register')} className="underline">Request a new link</button> : null}
    </div>
    <p className="text-[12px] leading-relaxed text-faint">By using an account, you agree to our <a href="/terms" className="underline">Terms</a> and <a href="/privacy" className="underline">Privacy policy</a>. You can use all core content without signing in.</p>
  </div>
}
