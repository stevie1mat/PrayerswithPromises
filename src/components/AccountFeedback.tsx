import { useEffect, useRef } from 'react'

import { useToast } from './Toast'
import { useAccount } from '../lib/account'

/*
  Two small, polite notices:
  - the result of a Google sign-in redirect
  - a save failure with an immediate Retry, and a quiet success after it
*/

export function AuthNotice() {
  const { authResult, clearAuthResult, signIn } = useAccount()
  const toast = useToast()
  const shown = useRef<string | null>(null)

  useEffect(() => {
    if (!authResult) return
    const key = `${authResult.status}:${authResult.reason ?? ''}`
    if (shown.current === key) return
    shown.current = key
    if (authResult.status === 'ok') {
      toast('Signed in with Google. Your progress now saves to your account.')
    } else {
      const reason = authResult.reason
      const message =
        reason === 'link'
          ? 'Sign in with your email and password first, then choose Connect Google in your account. Both methods must use the same email.'
          : reason === 'cancelled'
          ? 'Sign-in was cancelled. You can keep using the site without an account.'
          : reason === 'state'
            ? 'The sign-in attempt expired. Please try again.'
            : reason === 'unconfigured'
              ? 'Google sign-in is not set up on this site yet. Your progress stays in this browser.'
              : 'Google sign-in did not finish. Please try again.'
      toast(message, reason === 'unconfigured' || reason === 'cancelled' || reason === 'link' ? undefined : { action: { label: 'Try again', run: signIn } })
    }
    clearAuthResult()
  }, [authResult, clearAuthResult, signIn, toast])

  return null
}

export function SaveNotifier() {
  const { user, saveState, saveError, retry } = useAccount()
  const toast = useToast()
  const previous = useRef(saveState)

  useEffect(() => {
    const before = previous.current
    previous.current = saveState
    if (!user) return
    if (saveState === 'error' && before !== 'error') {
      toast(saveError || 'Could not save to your account.', { action: { label: 'Retry', run: retry } })
    }
    if (saveState === 'saved' && before === 'error') {
      toast('Saved to your account.')
    }
  }, [saveState, saveError, user, toast, retry])

  return null
}
