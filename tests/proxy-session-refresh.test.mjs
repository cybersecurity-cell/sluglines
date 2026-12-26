// Session refresh on reads — issue #144.
//
// A Server Component cannot write cookies, so an expired session refreshed
// while rendering a page is thrown away. `src/proxy.ts` is the only code that
// runs before a page render and can still set a cookie. This suite runs the
// real proxy, and the real `@supabase/ssr` client inside it, against a fake
// auth server on loopback. No Supabase project is contacted and every token
// below is made up.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import http from 'node:http'
import { registerHooks } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()

// Next resolves these two for the app; plain Node needs telling.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'next/server') return nextResolve('next/server.js', context)
    if (specifier.startsWith('@/')) {
      const base = path.join(root, 'src', specifier.slice(2))
      return nextResolve(pathToFileURL(fs.existsSync(base) ? base : `${base}.ts`).href, context)
    }
    return nextResolve(specifier, context)
  },
})

// --- the fake auth server ----------------------------------------------------

const REFRESHED = 'fake-refreshed-refresh-token'
let authCalls = []
let respond

const user = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated' }
const nowSeconds = () => Math.floor(Date.now() / 1000)
const json = (res, status, body) => {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}
const grantNewSession = (res) =>
  json(res, 200, {
    access_token: 'fake-refreshed-access-token',
    refresh_token: REFRESHED,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: nowSeconds() + 3600,
    user,
  })

const server = http.createServer((req, res) => {
  authCalls.push(`${req.method} ${req.url}`)
  respond(res)
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const authUrl = `http://127.0.0.1:${server.address().port}`

process.env.NEXT_PUBLIC_SUPABASE_URL = authUrl
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'fake-anon-key'

// The outage cases log one line each through lib/observability; keep them here.
let logged = []
console.error = (line) => logged.push(String(line))

const { NextRequest } = await import('next/server.js')
const { proxy } = await import('../src/proxy.ts')

// --- helpers -----------------------------------------------------------------

const COOKIE = 'sb-127-auth-token'

function sessionCookie(expiresInSeconds, padding = '') {
  const session = {
    access_token: `fake-old-access-token${padding}`,
    refresh_token: 'fake-old-refresh-token',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: nowSeconds() + expiresInSeconds,
    user,
  }
  return `base64-${Buffer.from(JSON.stringify(session)).toString('base64url')}`
}

const decode = (value) => JSON.parse(Buffer.from(value.replace(/^base64-/, ''), 'base64url').toString())

async function visit(pathname, { cookies = {}, method = 'GET', host = 'sluglines.com', auth = grantNewSession } = {}) {
  authCalls = []
  logged = []
  respond = auth
  const cookie = Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join('; ')
  const started = Date.now()
  const response = await proxy(
    new NextRequest(`https://sluglines.com${pathname}`, { method, headers: { host, ...(cookie ? { cookie } : {}) } })
  )
  return { response, elapsed: Date.now() - started }
}

/** What the page render will see as its Cookie header; null when the proxy left it alone. */
const forwardedCookies = (response) => response.headers.get('x-middleware-request-cookie')
const passedThrough = (response) => response.headers.get('x-middleware-next') === '1'

const expired = () => ({ [COOKIE]: sessionCookie(-3600), theme: 'dark' })

// --- an expired session is refreshed on a read, and the result is kept ---------

{
  const { response } = await visit('/dashboard', { cookies: expired() })

  assert.deepEqual(authCalls, ['POST /auth/v1/token?grant_type=refresh_token'], 'an expired session is refreshed once')
  assert.ok(passedThrough(response), 'the page still renders')

  const set = response.cookies.get(COOKIE)
  assert.ok(set?.value, 'the refreshed session must reach the browser')
  assert.equal(decode(set.value).refresh_token, REFRESHED)
  assert.equal(set.path, '/')
  assert.ok(set.maxAge > 0, 'the refreshed cookie outlives the tab')

  const forwarded = forwardedCookies(response)
  assert.ok(forwarded?.includes(set.value), 'the page being rendered must see the refreshed session too')
  assert.ok(forwarded.includes('theme=dark'), 'unrelated cookies are forwarded untouched')

  // A shared cache holding this response would sign the next visitor in as this one.
  assert.match(response.headers.get('cache-control') ?? '', /private/)
  assert.match(response.headers.get('cache-control') ?? '', /no-store/)
  assert.equal(response.headers.get('x-robots-tag'), null, 'the canonical host is still indexable')
}

{
  const { response } = await visit('/dashboard', { cookies: expired(), host: 'sluglines.org' })
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow', 'the robots guard survives a refresh')
  assert.ok(response.cookies.get(COOKIE)?.value)
}

// A session too big for one cookie is split; the stale pieces must go.
{
  const value = sessionCookie(-3600, 'x'.repeat(4000))
  const chunks = { [`${COOKIE}.0`]: value.slice(0, 3180), [`${COOKIE}.1`]: value.slice(3180) }
  const { response } = await visit('/', { cookies: chunks })
  assert.equal(authCalls.length, 1, 'a chunked session cookie is recognised')
  assert.equal(decode(response.cookies.get(COOKIE).value).refresh_token, REFRESHED)
  assert.equal(response.cookies.get(`${COOKIE}.1`)?.maxAge, 0, 'a leftover chunk is expired')
}

// --- no call when there is nothing to refresh -----------------------------------

for (const [who, cookies] of [
  ['a visitor with no cookies', {}],
  ['a visitor with unrelated cookies', { theme: 'dark' }],
  ['a visitor midway through sign-in', { [`${COOKIE}-code-verifier`]: 'fake' }],
  ['a member whose session is current', { [COOKIE]: sessionCookie(3600) }],
]) {
  const { response } = await visit('/', { cookies })
  assert.deepEqual(authCalls, [], `${who} must not cost an auth call`)
  assert.ok(passedThrough(response))
  assert.equal(response.headers.get('set-cookie'), null, `${who} gets no cookie`)
  assert.equal(response.headers.get('cache-control'), null, `${who} leaves page caching alone`)
}

// --- redirects and the 410 are unchanged, and never wait on auth ----------------

{
  const { response } = await visit('/forum', { cookies: expired() })
  assert.deepEqual(authCalls, [], 'a legacy redirect must not call auth')
  assert.equal(response.status, 301)
  assert.equal(response.headers.get('location'), 'https://sluglines.com/lostfound')
  assert.equal(response.headers.get('set-cookie'), null)
}

{
  const { response } = await visit('/wp-login.php', { cookies: expired(), host: 'sluglines.org' })
  assert.deepEqual(authCalls, [], 'a retired URL must not call auth')
  assert.equal(
    response.headers.get('x-middleware-rewrite'),
    'https://sluglines.com/gone?from=%2Fwp-login.php',
    'the 410 is still a rewrite to /gone'
  )
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow')
  assert.equal(response.headers.get('set-cookie'), null)
}

// --- a session the auth server rejects is cleared --------------------------------

{
  const { response } = await visit('/', {
    cookies: expired(),
    auth: (res) => json(res, 400, { code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' }),
  })
  assert.ok(passedThrough(response))
  assert.equal(response.cookies.get(COOKIE)?.maxAge, 0, 'a dead session is not retried on every page forever')
  assert.match(response.headers.get('cache-control') ?? '', /no-store/)
}

// --- an auth outage costs a few seconds at most, and never the session -----------

for (const [outage, auth, maxCalls] of [
  ['answers 503', (res) => json(res, 503, { msg: 'down' }), 10],
  ['never answers', () => {}, 1],
  // auth-js itself would treat both of these as proof the session is dead.
  ['rate-limits us', (res) => json(res, 429, { msg: 'slow down' }), 1],
  ['refuses our key', (res) => json(res, 401, { msg: 'bad key' }), 1],
]) {
  const { response, elapsed } = await visit('/', { cookies: expired(), auth })
  assert.ok(passedThrough(response), `auth ${outage}: the page still renders`)
  assert.ok(elapsed < 5000, `auth ${outage}: the page waited ${elapsed} ms`)
  assert.ok(authCalls.length >= 1 && authCalls.length <= maxCalls, `auth ${outage}: ${authCalls.length} calls`)
  assert.equal(response.headers.get('set-cookie'), null, `auth ${outage}: the member stays signed in`)

  // The page's own Supabase client would repeat the refresh, for up to 30 s.
  assert.equal(forwardedCookies(response), 'theme=dark', `auth ${outage}: this one render is anonymous`)

  assert.equal(logged.length, 1, `auth ${outage}: one log line`)
  assert.equal(JSON.parse(logged[0]).scope, 'proxy.session')
  assert.equal(logged[0].includes('fake-old'), false, 'no token is logged')
}

// A write keeps its cookies: it can refresh and persist for itself, and must not
// be turned into an anonymous one.
{
  const { response } = await visit('/board', {
    cookies: expired(),
    method: 'POST',
    auth: (res) => json(res, 429, { msg: 'slow down' }),
  })
  assert.ok(passedThrough(response))
  assert.equal((forwardedCookies(response) ?? COOKIE).includes(COOKIE), true)
}

// --- Supabase unconfigured or misconfigured --------------------------------------

for (const url of [undefined, 'not a url']) {
  if (url === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL
  else process.env.NEXT_PUBLIC_SUPABASE_URL = url
  const { response } = await visit('/', { cookies: expired() })
  assert.ok(passedThrough(response), `the page renders with NEXT_PUBLIC_SUPABASE_URL=${url}`)
  assert.deepEqual(authCalls, [])
  assert.equal(response.headers.get('set-cookie'), null)
}

server.closeAllConnections()
server.close()
console.log('proxy-session-refresh: ok')
// auth-js may still be sleeping between retries it can no longer send.
process.exit(0)
