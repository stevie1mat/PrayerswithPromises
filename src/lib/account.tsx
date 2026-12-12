import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { getJson } from './api'
import {
  CROSS_TAB_EVENT,
  type AccountUser,
  type SaveState,
  type SaveStatus,
  type StoredItem,
  allowSignIn,
  beginSession,
  endSession,
  flush,
  guestHasData,
  hydrate,
  mergeSession,
  retrySave,
  sameGeneration,
  sessionGeneration,
  signOutSession,
  subscribeAuth,
  subscribeSaves,
} from './storage'

/*
  Optional Google accounts. The provider loads the session and, when signed
  in, the account records. Boot failures never block the site: the visitor
  simply stays in guest mode and keeps local progress.

  Every async step checks a run id and the storage session generation, so a
  slow response from an old session cannot sign someone back in, refill the
  cache or change the save status of the current account.
*/

type MergeState = 'idle' | 'merging' | 'merged' | 'error'
type AuthResult = { status: 'ok' | 'error'; reason?: string } | null

type AccountValue = {
  configured: boolean
  google: boolean
  email: boolean
  emailDelivery: boolean
  googleLinked: boolean
  hasPassword: boolean
  loading: boolean
  user: AccountUser | null
  storageError: string
  saveState: SaveState
  saveError: string
  pending: number
  guestData: boolean
  mergeState: MergeState
  mergeError: string
  authResult: AuthResult
  signingOut: boolean
  logoutError: string
  signIn: () => void
  signOut: () => Promise<void>
  retry: () => void
  reload: () => Promise<void>
  mergeGuest: () => Promise<void>
  clearAuthResult: () => void
}

const Ctx = createContext<AccountValue | null>(null)

export function useAccount(): AccountValue {
  const value = useContext(Ctx)
  if (!value) throw new Error('useAccount must be used inside AccountProvider')
  return value
}

type SessionResponse = { google?: boolean; email?: boolean; emailDelivery?: boolean; googleLinked?: boolean; hasPassword?: boolean; configured: boolean; user: AccountUser | null; csrfToken: string | null; storage: boolean; unavailable?: boolean }

export function AccountProvider({ children }: { children: ReactNode }) {
  const [configured, setConfigured] = useState(false)
  const [methods, setMethods] = useState({ google: false, email: false, emailDelivery: false, googleLinked: false, hasPassword: false })
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<AccountUser | null>(null)
  const [storageError, setStorageError] = useState('')
  const [save, setSave] = useState<SaveStatus>({ state: 'idle', error: '', pending: 0 })
  const [guestData, setGuestData] = useState(false)
  const [mergeState, setMergeState] = useState<MergeState>('idle')
  const [mergeError, setMergeError] = useState('')
  const [authResult, setAuthResult] = useState<AuthResult>(null)
  const [signingOut, setSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const booted = useRef(false)
  const run = useRef(0)

  const boot = useCallback(async (options?: { silent?: boolean }) => {
    const id = ++run.current
    const startedGeneration = sessionGeneration()
    if (!options?.silent) {
      setLoading(true)
      setStorageError('')
    }
    const response = await getJson<SessionResponse>('/api/auth/session')
    if (id !== run.current || !sameGeneration(startedGeneration)) return
    if (!response.ok) {
      setConfigured(false)
      setStorageError('Account sign-in could not be checked. The site still works and your progress stays in this browser.')
      setGuestData(guestHasData())
      setLoading(false)
      return
    }
    const data = response.data
    setConfigured(Boolean(data.configured))
    setMethods({ google: Boolean(data.google), email: Boolean(data.email), emailDelivery: Boolean(data.emailDelivery), googleLinked: Boolean(data.googleLinked), hasPassword: Boolean(data.hasPassword) })
    if (data.user && data.csrfToken) {
      const gen = beginSession(data.user, data.csrfToken)
      if (gen === null) {
        // A failed sign-out is still in effect: stay signed out here.
        setUser(null)
        setGuestData(guestHasData())
        setLoading(false)
        return
      }
      setUser(data.user)
      const state = await getJson<{ items: StoredItem[] }>('/api/account/state')
      if (id !== run.current || !sameGeneration(gen)) return
      if (state.ok) {
        hydrate(gen, state.data.items)
        setStorageError('')
      } else if (state.status === 401) {
        endSession()
        setUser(null)
        setStorageError('Your sign-in ended. Sign in again to use your account.')
      } else {
        setStorageError('Your account could not be loaded yet. Retry, or keep using this device.')
      }
    } else {
      endSession()
      setUser(null)
      if (data.unavailable) setStorageError('Account storage is not available right now. The site still works and your progress stays in this browser.')
    }
    setGuestData(guestHasData())
    setLoading(false)
  }, [])

  useEffect(() => {
    if (booted.current) return
    booted.current = true
    // Read the sign-in result before clearing the query string.
    const params = new URLSearchParams(window.location.search)
    const auth = params.get('auth')
    if (auth === 'ok' || auth === 'error') {
      setAuthResult({ status: auth, reason: params.get('reason') ?? undefined })
      params.delete('auth')
      params.delete('reason')
      const query = params.toString()
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`)
    }
    void boot()
  }, [boot])

  useEffect(() => subscribeSaves(setSave), [])

  useEffect(
    () =>
      subscribeAuth((next) => {
        setUser(next)
        if (!next) setGuestData(guestHasData())
      }),
    [],
  )

  /* Another tab signed in or out: re-check the shared cookie quietly. */
  useEffect(() => {
    const onCrossTab = () => void boot({ silent: true })
    window.addEventListener(CROSS_TAB_EVENT, onCrossTab)
    return () => window.removeEventListener(CROSS_TAB_EVENT, onCrossTab)
  }, [boot])

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flush()
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onHide)
    }
  }, [])

  const signIn = useCallback(() => {
    // An explicit sign-in replaces any earlier failed sign-out.
    allowSignIn()
    const target = `${window.location.pathname}${window.location.search}`
    window.location.href = `/api/auth/google/start?return=${encodeURIComponent(target)}`
  }, [])

  const signOut = useCallback(async () => {
    // Invalidate session checks before clearing the account, even if logout
    // succeeds and lifts the sign-in block before an old response arrives.
    run.current += 1
    setLoading(false)
    setSigningOut(true)
    setLogoutError('')
    // The account view is hidden before the request finishes; the result of
    // the server call is reported instead of being assumed.
    const result = await signOutSession()
    setSigningOut(false)
    if (!result.ok) setLogoutError(result.error)
    else setLogoutError('')
    setStorageError('')
    setMergeState('idle')
    setMergeError('')
    setGuestData(guestHasData())
  }, [])

  const retry = useCallback(() => {
    setStorageError('')
    retrySave()
    // A reload of the same account keeps pending edits and merges the state
    // around them; it never starts a fresh, empty session.
    void boot({ silent: true })
  }, [boot])

  const mergeGuest = useCallback(async () => {
    setMergeState('merging')
    setMergeError('')
    const result = await mergeSession()
    if (result.stale) {
      setMergeState('idle')
      return
    }
    if (!result.ok) {
      setMergeState('error')
      setMergeError(result.error || 'Could not merge. Check your connection and try again.')
      return
    }
    setMergeState('merged')
  }, [])

  const value = useMemo<AccountValue>(
    () => ({
      configured,
      ...methods,
      loading,
      user,
      storageError,
      saveState: save.state,
      saveError: save.error,
      pending: save.pending,
      guestData,
      mergeState,
      mergeError,
      authResult,
      signingOut,
      logoutError,
      signIn,
      signOut,
      retry,
      reload: () => boot({ silent: true }),
      mergeGuest,
      clearAuthResult: () => setAuthResult(null),
    }),
    [
      configured,
      methods,
      loading,
      user,
      storageError,
      save,
      guestData,
      mergeState,
      mergeError,
      authResult,
      signingOut,
      logoutError,
      signIn,
      signOut,
      retry,
      boot,
      mergeGuest,
    ],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** Kept for callers that only need the current generation. */
export { sessionGeneration }
