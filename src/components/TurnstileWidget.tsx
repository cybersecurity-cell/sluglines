'use client'

import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { Ref } from 'react'
import {
  TOKEN_MESSAGES,
  TURNSTILE_SITE_KEY,
  createTurnstileController,
  type TokenResult,
  type TurnstileController,
  type TurnstileStatus,
} from '@/lib/turnstile.ts'

export interface TurnstileHandle {
  takeToken(): Promise<TokenResult>
  reset(): void
}

/**
 * The security check on `/login` and `/verify` — issue #120. Renders nothing
 * without `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, and then the form's `ref` stays null.
 *
 * The box is sized before Cloudflare's script arrives, so nothing below it moves:
 * 65px for the `flexible` widget. That widget cannot go under 300px wide, so on
 * a viewport too narrow for it (300px plus the page's 16px gutters) both the box
 * and the widget switch to `compact`, 140px tall. The breakpoint is written twice
 * and must match.
 *
 * Loading and failure text sits inside the same box. Anything Cloudflare needs
 * from the visitor happens in its own iframe, which is keyboard reachable; the
 * live region announces it, because a screen reader is not told when an iframe's
 * content changes.
 */
const NARROW_VIEWPORT = '(max-width: 331px)'

export default function TurnstileWidget({ ref }: { ref?: Ref<TurnstileHandle> }) {
  if (TURNSTILE_SITE_KEY === '') return null
  return <Widget handleRef={ref} />
}

function Widget({ handleRef }: { handleRef?: Ref<TurnstileHandle> }) {
  const groupRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<TurnstileController | null>(null)
  const [status, setStatus] = useState<TurnstileStatus>('loading')

  useEffect(() => {
    if (containerRef.current === null) return
    const controller = createTurnstileController({
      siteKey: TURNSTILE_SITE_KEY,
      container: containerRef.current,
      size: window.matchMedia(NARROW_VIEWPORT).matches ? 'compact' : 'flexible',
      onStatus: setStatus,
    })
    controllerRef.current = controller
    return () => {
      controllerRef.current = null
      controller.destroy()
    }
  }, [])

  useImperativeHandle(
    handleRef,
    () => ({
      takeToken: () =>
        controllerRef.current?.takeToken() ?? Promise.resolve({ ok: false, message: TOKEN_MESSAGES.slow }),
      reset: () => controllerRef.current?.reset(),
    }),
    []
  )

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label="Security check"
      tabIndex={-1}
      className="relative min-h-[65px] max-[331px]:min-h-[140px]"
    >
      {/* `leading-[0]`: the widget is inline-level, and a normal line box adds about
          7px under it, which would push the button down when it arrives. */}
      <div ref={containerRef} className={status === 'failed' ? 'invisible leading-[0]' : 'leading-[0]'} />

      {(status === 'loading' || status === 'failed') && (
        <div className="absolute inset-0 flex items-center justify-between gap-3 rounded-lg border border-stone-300 bg-white px-3 text-sm text-slate-700">
          <span>{status === 'loading' ? 'Loading security check…' : "The security check didn't finish."}</span>
          {status === 'failed' && (
            <button
              type="button"
              onClick={() => {
                // The button is about to disappear; keep keyboard focus here.
                groupRef.current?.focus()
                controllerRef.current?.reset()
              }}
              className="min-h-[44px] shrink-0 font-bold text-[#0B5A3C] underline-offset-2 hover:text-[#084530] hover:underline"
            >
              Retry check
            </button>
          )}
        </div>
      )}

      <p role="status" className="sr-only">
        {status === 'interactive' && 'The security check needs you. Tick its checkbox to continue.'}
        {status === 'failed' && "The security check didn't finish. Use Retry check to run it again."}
      </p>
    </div>
  )
}
