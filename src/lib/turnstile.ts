/**
 * Cloudflare Turnstile, browser half — issue #120.
 *
 * What this does: loads Cloudflare's script, runs one widget, and hands out its
 * token exactly once per attempt. What it does not do: decide whether a token is
 * good. Supabase Auth verifies it (`options.captchaToken` in
 * `api/send-otp-route.ts`) with a secret that lives only in its dashboard.
 *
 * No React and no JSX here, so `tests/turnstile-captcha.test.mjs` can drive the
 * whole lifecycle — expiry, failure, single use — with a fake `turnstile`.
 *
 * The site key is public by design. It is inlined at BUILD time, so setting it in
 * Vercel does nothing until the next deployment. Unset means no widget, no
 * script, and the same request body as before this file existed.
 */

export const TURNSTILE_SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '').trim()

/** Must be this exact URL: Cloudflare does not support proxying or caching it. */
export const TURNSTILE_SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

/** How long a submit waits for a check that is still running. */
const TOKEN_WAIT_MS = 10_000
/** How long the script may take before it is treated as blocked. */
const SCRIPT_LOAD_MS = 15_000

export type TurnstileStatus =
  /** The script is still downloading; nothing is on screen yet. */
  | 'loading'
  /** The widget is on screen and working, or its token has been spent. */
  | 'checking'
  /** Cloudflare wants the visitor to tick the box. */
  | 'interactive'
  | 'ready'
  | 'failed'

export type TokenResult =
  | { readonly ok: true; readonly token: string }
  | { readonly ok: false; readonly message: string }

export const TOKEN_MESSAGES = {
  interactive: 'Complete the security check, then try again.',
  slow: 'The security check is still running. Wait a moment, then try again.',
  failed: "The security check didn't finish. Check your connection or pause any content blocker, then retry the check.",
} as const

export interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string | null | undefined
  reset(widgetId: string): void
  remove(widgetId: string): void
}

export interface TurnstileControllerOptions {
  readonly siteKey: string
  readonly container: HTMLElement
  readonly size: 'flexible' | 'compact'
  readonly onStatus: (status: TurnstileStatus) => void
  readonly load?: () => Promise<TurnstileApi>
  readonly tokenWaitMs?: number
}

export interface TurnstileController {
  /** Hands over the current token, waiting for a check in progress. Each token is returned once. */
  takeToken(): Promise<TokenResult>
  /** Starts a fresh check. Call after every attempt: a token is spent once it is sent. */
  reset(): void
  destroy(): void
}

export function createTurnstileController({
  siteKey,
  container,
  size,
  onStatus,
  load = loadTurnstile,
  tokenWaitMs = TOKEN_WAIT_MS,
}: TurnstileControllerOptions): TurnstileController {
  let api: TurnstileApi | null = null
  let widgetId: string | null = null
  let token: string | null = null
  let status: TurnstileStatus = 'loading'
  let destroyed = false
  const waiters = new Set<() => void>()

  function update(next: TurnstileStatus, nextToken: string | null = null) {
    if (destroyed) return
    status = next
    token = nextToken
    onStatus(next)
    Array.from(waiters).forEach((wake) => wake())
  }

  async function start() {
    update('loading')
    try {
      api = await load()
      if (destroyed) return
      update('checking')
      widgetId =
        api.render(container, {
          sitekey: siteKey,
          size,
          theme: 'light',
          // The token travels in the JSON body, so no hidden form field is needed.
          'response-field': false,
          callback: (value: string) => update('ready', value),
          'before-interactive-callback': () => update('interactive'),
          'after-interactive-callback': () => {
            if (status === 'interactive') update('checking')
          },
          // Turnstile refreshes an expired token and a timed-out challenge by
          // itself (`refresh-expired`/`refresh-timeout` default to `auto`); all
          // this has to do is stop offering the dead token.
          'expired-callback': () => update('checking'),
          'timeout-callback': () => update('checking'),
          'unsupported-callback': () => update('failed'),
          'error-callback': () => {
            update('failed')
            return true // handled: Turnstile then does not also log it to the console
          },
        }) ?? null
      if (widgetId === null) update('failed')
    } catch {
      update('failed')
    }
  }

  function current(): TokenResult | null {
    if (token !== null) {
      const taken = { ok: true, token } as const
      token = null
      return taken
    }
    if (status === 'failed') return { ok: false, message: TOKEN_MESSAGES.failed }
    if (status === 'interactive') return { ok: false, message: TOKEN_MESSAGES.interactive }
    return null
  }

  void start()

  return {
    takeToken() {
      const immediate = current()
      if (immediate !== null) return Promise.resolve(immediate)

      return new Promise((resolve) => {
        const finish = (result: TokenResult) => {
          clearTimeout(timer)
          waiters.delete(wake)
          resolve(result)
        }
        const wake = () => {
          const result = current()
          if (result !== null) finish(result)
        }
        const timer = setTimeout(() => finish({ ok: false, message: TOKEN_MESSAGES.slow }), tokenWaitMs)
        waiters.add(wake)
      })
    },

    reset() {
      if (destroyed) return
      if (api === null || widgetId === null) {
        // Nothing to reset if the script never arrived; fetch it again.
        if (status === 'failed') void start()
        return
      }
      update('checking')
      api.reset(widgetId)
    },

    destroy() {
      destroyed = true
      token = null
      if (api !== null && widgetId !== null) api.remove(widgetId)
    },
  }
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

let pendingLoad: Promise<TurnstileApi> | null = null

/** One script tag per page load, shared by every widget; a failed load can be retried. */
function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (pendingLoad !== null) return pendingLoad

  pendingLoad = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      clearTimeout(timer)
      script.remove()
      pendingLoad = null
      reject(new Error('Turnstile did not load'))
    }
    const timer = setTimeout(fail, SCRIPT_LOAD_MS)
    script.src = TURNSTILE_SCRIPT_URL
    script.async = true
    script.onerror = fail
    script.onload = () => {
      if (!window.turnstile) return fail()
      clearTimeout(timer)
      resolve(window.turnstile)
    }
    document.head.appendChild(script)
  })
  return pendingLoad
}
