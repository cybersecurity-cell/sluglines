'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ALERT, FIELD, FIELD_HINT, FIELD_LABEL, FORM_LINK, NOTICE, SUBMIT } from '@/components/FormParts'
import TurnstileWidget, { type TurnstileHandle } from '@/components/TurnstileWidget'
import { otpError } from '@/lib/api/otp-http.ts'
import { OTP_RESEND_COOLDOWN_SECONDS, withNext } from '@/lib/domain/auth-return.ts'

interface VerifyFormProps {
  phone: string
  /** The safe return path `/login` carried; honoured after onboarding. */
  next?: string
}

/** A7: same fallback copy as `LoginForm`, same reason — see there. */
const FALLBACK_MESSAGE = otpError('unavailable').error.message

/**
 * `/verify` — the code entry step of rev. 5.3 §8 M2's OTP flow.
 *
 * Calls `POST /api/auth/verify-otp`. On success the route has already set the
 * session cookie (the cookie-bound server client `verify-otp-route.ts` uses),
 * so this component only navigates — it never handles a session token
 * itself. `router.refresh()` before the navigation drops any cached
 * server-rendered shell of `/onboarding` from a previous signed-out visit, so
 * the next render reads the cookie that was just set rather than a stale one.
 *
 * "Resend" re-posts to `/api/auth/send-otp`. The 60s cooldown (D-8) is
 * Supabase Auth's own; it is VISIBLE here as a countdown, with the button
 * offered when it ends (issue #136, D-143), rather than discovered as a `rate_limited` refusal on
 * the second tap, and a resend in flight cannot be tapped again. Two terminal
 * states exist: `rate_limited` on verify locks the code field (Supabase Auth
 * has stopped accepting guesses for this number for a while), and "Wrong
 * number?" is always offered, back to `/login` with `next` intact.
 *
 * A resend is a send, so it carries its own Turnstile token when a site key is
 * configured (issue #120); verifying a code does not need one. The widget is
 * mounted from the start so its token is ready when the cooldown ends.
 */
export default function VerifyForm({ phone, next }: VerifyFormProps) {
  const router = useRouter()
  const [token, setToken] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resent, setResent] = useState(false)
  const [resending, setResending] = useState(false)
  const [lockedOut, setLockedOut] = useState(false)
  const captcha = useRef<TurnstileHandle>(null)
  const tokenField = useRef<HTMLInputElement>(null)
  // Seconds left before a new code is offered again. Starts at the full
  // cooldown: the code was sent the moment `/login` handed off to this page.
  const [cooldown, setCooldown] = useState(OTP_RESEND_COOLDOWN_SECONDS)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  // The pressed button is gone once a new code is sent; the code comes next.
  useEffect(() => {
    if (resent) tokenField.current?.focus()
  }, [resent])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)

    try {
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, token }),
      })

      if (!response.ok) {
        const body = await response.json().catch(() => null)
        setError(body?.error?.message ?? FALLBACK_MESSAGE)
        // Supabase Auth has stopped accepting guesses for this number; a fresh
        // code from `/login` is the only way on, so the field says so.
        if (body?.error?.kind === 'rate_limited') setLockedOut(true)
        setPending(false)
        return
      }

      router.refresh()
      router.push(withNext('/onboarding', next))
    } catch {
      setError(FALLBACK_MESSAGE)
      setPending(false)
    }
  }

  async function handleResend() {
    if (resending || cooldown > 0) return
    setResending(true)
    setError(null)
    setResent(false)

    const check = await captcha.current?.takeToken()
    if (check?.ok === false) {
      setError(check.message)
      setResending(false)
      return
    }

    try {
      const response = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, captchaToken: check?.token }),
      })
      if (response.ok) {
        setResent(true)
        setLockedOut(false)
        setToken('')
        setCooldown(OTP_RESEND_COOLDOWN_SECONDS)
      } else {
        const body = await response.json().catch(() => null)
        setError(body?.error?.message ?? FALLBACK_MESSAGE)
      }
    } catch {
      setError(FALLBACK_MESSAGE)
    } finally {
      captcha.current?.reset()
      setResending(false)
    }
  }

  const resendDisabled = resending || cooldown > 0

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="token" className={FIELD_LABEL}>
          6-digit code
        </label>
        <p className={FIELD_HINT}>
          Sent to {readablePhone(phone)}.{' '}
          <Link href={withNext('/login', next)} className={FORM_LINK}>
            Wrong number?
          </Link>
        </p>
        <input
          id="token"
          ref={tokenField}
          name="token"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          maxLength={6}
          pattern="\d{6}"
          disabled={lockedOut}
          aria-describedby={lockedOut ? 'verify-locked' : undefined}
          value={token}
          onChange={(event) => setToken(event.target.value.replace(/\D/g, ''))}
          className={`${FIELD} h-display mt-3 h-[76px] pl-8 pt-2 text-center text-4xl tracking-[16px] disabled:bg-stone-100`}
        />
      </div>

      {error && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}

      {lockedOut && (
        <p id="verify-locked" className={FIELD_HINT}>
          Too many tries for this number. Ask for a new code when the timer ends, or{' '}
          <Link href={withNext('/login', next)} className={FORM_LINK}>
            start over
          </Link>
          .
        </p>
      )}

      {resent && !error && (
        <p role="status" className={NOTICE}>
          We sent a new code. Use the newest one.
        </p>
      )}

      <button type="submit" disabled={pending || lockedOut || token.length !== 6} className={SUBMIT}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>

      <TurnstileWidget ref={captcha} />

      <div className="text-lg text-slate-700">
        {cooldown > 0 ? (
          <p>
            No text yet? You can ask for a new code in {cooldown} {cooldown === 1 ? 'second' : 'seconds'}.
          </p>
        ) : (
          <p className="flex flex-wrap items-center gap-x-2">
            No text yet?
            <button
              type="button"
              onClick={handleResend}
              disabled={resendDisabled}
              className={`${FORM_LINK} inline-flex min-h-[44px] items-center disabled:text-slate-500 disabled:no-underline`}
            >
              {resending ? 'Sending…' : 'Text me a new code'}
            </button>
          </p>
        )}
      </div>
    </form>
  )
}

/** "(555) 555-0100" for a US number, and any other as it was stored. */
function readablePhone(phone: string): string {
  const us = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(phone)
  return us ? `(${us[1]}) ${us[2]}-${us[3]}` : phone
}
