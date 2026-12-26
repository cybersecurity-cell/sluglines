import { createServerClient } from '@supabase/ssr'
import type { CookieOptions } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { reportUnavailable } from '@/lib/observability'

/**
 * Session refresh for page renders — issue #144.
 *
 * A Server Component cannot set cookies, so a session refreshed during a
 * render is lost (see the swallowed throw in `server.ts`). `src/proxy.ts` runs
 * first and can set them, on the request the page reads and on the response the
 * browser keeps.
 *
 * This decides nothing about who the visitor is. Every page and route still
 * makes its own `getUser()` check.
 */

/** The session cookie, whole or in chunks; not the `-code-verifier` beside it. */
const SESSION_COOKIE = /^sb-.+-auth-token(\.\d+)?$/

/**
 * The longest a page waits for auth. Left alone, auth-js retries a failing
 * refresh for up to 30 seconds.
 */
const REFRESH_BUDGET_MS = 3000

interface CookieWrite {
  name: string
  value: string
  options: CookieOptions
}

interface RefreshResult {
  outcome: 'done' | 'outage'
  writes: CookieWrite[]
  headers: Record<string, string>
}

/** `NextResponse.next()`, with the member's session refreshed first if it has expired. */
export async function nextWithFreshSession(request: NextRequest): Promise<NextResponse> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const sessionCookies = request.cookies.getAll().filter(({ name }) => SESSION_COOKIE.test(name))

  if (!url || !key || sessionCookies.length === 0) return NextResponse.next()

  let result: RefreshResult
  try {
    result = await refresh(request, url, key)
  } catch (error) {
    reportUnavailable('proxy.session', 'supabase client unavailable', error)
    return NextResponse.next()
  }

  if (result.outcome === 'outage') {
    reportUnavailable('proxy.session', 'session refresh failed')
    // The page's own client would start the same refresh again and wait up to
    // 30 seconds. Every page already shows a failed auth check as signed out,
    // so show that now. The browser keeps its cookies and the next request
    // tries again. Writes are left alone: they persist their own refresh.
    if (request.method === 'GET' || request.method === 'HEAD') {
      sessionCookies.forEach(({ name }) => request.cookies.delete(name))
      return NextResponse.next({ request })
    }
    return NextResponse.next()
  }

  if (result.writes.length === 0) return NextResponse.next()

  result.writes.forEach(({ name, value }) => request.cookies.set(name, value))
  const response = NextResponse.next({ request })
  result.writes.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
  // `private, no-store` and friends, supplied by @supabase/ssr: a shared cache
  // that kept this response would hand one member's session to another.
  Object.entries(result.headers).forEach(([name, value]) => response.headers.set(name, value))
  return response
}

async function refresh(request: NextRequest, url: string, key: string): Promise<RefreshResult> {
  const result: RefreshResult = { outcome: 'done', writes: [], headers: {} }
  const budget = new AbortController()
  let giveUp = () => {}
  const outage = new Promise<RefreshResult>((resolve) => {
    giveUp = () => {
      budget.abort()
      resolve({ outcome: 'outage', writes: [], headers: {} })
    }
  })
  const timer = setTimeout(() => giveUp(), REFRESH_BUDGET_MS)

  const supabase = createServerClient(url, key, {
    global: {
      /**
       * auth-js signs the member out on any refresh error outside 5xx,
       * including a 429 or a bad API key. Only a 400 means the refresh token
       * itself was rejected, so anything else is reported as a failed fetch,
       * which auth-js treats as "try later". After `giveUp()` the signal is
       * aborted, so no further request leaves here.
       */
      fetch: async (input, init) => {
        const response = await fetch(input, { ...init, signal: budget.signal })
        if (response.ok || response.status === 400) return response
        if (response.status < 500) giveUp()
        throw new Error(`auth answered ${response.status}`)
      },
    },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        result.writes.push(...cookiesToSet)
        Object.assign(result.headers, headers)
      },
    },
  })

  // getSession(), not getUser() or getClaims(): it makes a request only when
  // the token has expired or is about to, and nothing here trusts what it says.
  const attempt = supabase.auth.getSession().then(() => result)

  try {
    return await Promise.race([attempt, outage])
  } finally {
    clearTimeout(timer)
  }
}
