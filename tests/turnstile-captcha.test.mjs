// Cloudflare Turnstile on OTP send — issue #120.
//
// The browser half (`src/lib/turnstile.ts`) and the token parser are plain
// modules, so they run here for real against a fake `turnstile`. The route
// handler and the two forms cannot be imported under bare Node, so their wiring
// is asserted on source, as `auth-otp-routes.test.mjs` does; the forms are also
// driven in a browser by `tests/e2e/turnstile.spec.ts`.
//
// Every key below is one of Cloudflare's published test site keys. No real key
// belongs in this repository's tests.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { parseCaptchaToken } from '../src/lib/api/captcha-token.ts'
import { classifySendError, otpError, otpStatus } from '../src/lib/api/otp-http.ts'
import { contentSecurityPolicy } from '../src/lib/security-headers.mjs'
import { TOKEN_MESSAGES, TURNSTILE_SCRIPT_URL, createTurnstileController } from '../src/lib/turnstile.ts'

const root = process.cwd()
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8')

const TEST_KEY_PASSES = '1x00000000000000000000AA'

// -----------------------------------------------------------------------------
// 1. The widget lifecycle
// -----------------------------------------------------------------------------
function harness({ load, tokenWaitMs = 20 } = {}) {
  const calls = { render: [], reset: [], remove: [] }
  const statuses = []
  const api = {
    render: (container, options) => {
      calls.render.push({ container, options })
      return 'widget-1'
    },
    reset: (id) => calls.reset.push(id),
    remove: (id) => calls.remove.push(id),
  }
  const controller = createTurnstileController({
    siteKey: TEST_KEY_PASSES,
    container: {},
    size: 'flexible',
    onStatus: (status) => statuses.push(status),
    load: load ? () => load(api) : async () => api,
    tokenWaitMs,
  })
  return { controller, calls, statuses, fire: (name, ...args) => calls.render[0].options[name](...args) }
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

{
  const { controller, calls, statuses, fire } = harness()
  await settle()
  assert.equal(calls.render.length, 1, 'one widget is rendered')
  assert.equal(calls.render[0].options.sitekey, TEST_KEY_PASSES)
  assert.deepEqual(statuses, ['loading', 'checking'])

  // A submit that beats the check waits for it: no second press for a normal user.
  const early = controller.takeToken()
  fire('callback', 'token-a')
  assert.deepEqual(await early, { ok: true, token: 'token-a' })

  // Single use: the same token is never handed out twice.
  assert.deepEqual(await controller.takeToken(), { ok: false, message: TOKEN_MESSAGES.slow })

  controller.reset()
  assert.deepEqual(calls.reset, ['widget-1'], 'an attempt is followed by a fresh check')
  fire('callback', 'token-b')
  assert.deepEqual(await controller.takeToken(), { ok: true, token: 'token-b' })
}
{
  // Reset discards a token that was never used, and so does expiry.
  const { controller, fire } = harness()
  await settle()
  fire('callback', 'stale')
  controller.reset()
  assert.equal((await controller.takeToken()).ok, false, 'reset drops the held token')
  fire('callback', 'expiring')
  fire('expired-callback')
  assert.equal((await controller.takeToken()).ok, false, 'an expired token is never sent')
  fire('callback', 'refreshed')
  assert.deepEqual(await controller.takeToken(), { ok: true, token: 'refreshed' })
}
{
  // Interaction needed: say so now rather than after the wait.
  const { controller, statuses, fire } = harness({ tokenWaitMs: 60_000 })
  await settle()
  const waiting = controller.takeToken()
  fire('before-interactive-callback')
  assert.deepEqual(await waiting, { ok: false, message: TOKEN_MESSAGES.interactive })
  assert.equal(statuses.at(-1), 'interactive')
  fire('callback', 'ticked')
  assert.deepEqual(await controller.takeToken(), { ok: true, token: 'ticked' })
}
{
  // A failed check answers at once, tells Turnstile it was handled, and recovers.
  const { controller, statuses, fire } = harness({ tokenWaitMs: 60_000 })
  await settle()
  assert.equal(fire('error-callback', '300010'), true)
  assert.equal(statuses.at(-1), 'failed')
  assert.deepEqual(await controller.takeToken(), { ok: false, message: TOKEN_MESSAGES.failed })
  controller.reset()
  fire('callback', 'recovered')
  assert.deepEqual(await controller.takeToken(), { ok: true, token: 'recovered' })
}
{
  // A blocked script fails, and retry fetches it again.
  let attempts = 0
  const { controller, calls, statuses } = harness({
    load: async (api) => {
      attempts += 1
      if (attempts === 1) throw new Error('blocked')
      return api
    },
  })
  await settle()
  assert.equal(statuses.at(-1), 'failed')
  assert.deepEqual(await controller.takeToken(), { ok: false, message: TOKEN_MESSAGES.failed })
  controller.reset()
  await settle()
  assert.equal(attempts, 2)
  assert.equal(calls.render.length, 1, 'the retry renders the widget')
}
{
  // Leaving the page removes the widget, and a script that lands late renders nothing.
  const mounted = harness()
  await settle()
  mounted.controller.destroy()
  assert.deepEqual(mounted.calls.remove, ['widget-1'])

  const late = harness()
  late.controller.destroy()
  await settle()
  assert.equal(late.calls.render.length, 0)
}

// -----------------------------------------------------------------------------
// 2. The server forwards a token; it never judges one
// -----------------------------------------------------------------------------
assert.equal(parseCaptchaToken({ phone: '+1', captchaToken: ' abc ' }), 'abc')
for (const body of [null, [], 'abc', {}, { captchaToken: '' }, { captchaToken: 7 }, { captchaToken: 'x'.repeat(2049) }]) {
  assert.equal(parseCaptchaToken(body), undefined, `${JSON.stringify(body)?.slice(0, 40)} carries no token`)
}

const sendHandler = read('src/lib/api/send-otp-route.ts')
assert.match(
  sendHandler,
  /captchaToken === undefined \? \{ phone \} : \{ phone, options: \{ captchaToken \} \}/,
  'the token reaches Supabase as options.captchaToken, and without one the call is unchanged'
)
assert.equal(/siteverify|TURNSTILE_SECRET/i.test(sendHandler), false, 'Supabase Auth is the only verifier')

// A refused check is its own message, not "Enter a valid phone number."
assert.equal(classifySendError({ status: 400, code: 'captcha_failed' }), 'captcha_failed')
assert.equal(otpStatus('captcha_failed'), 400)
assert.match(otpError('captcha_failed').error.message, /security check/)

// -----------------------------------------------------------------------------
// 3. Every path that sends a code carries a token and resets the widget
// -----------------------------------------------------------------------------
const componentDir = path.join(root, 'src/components')
const senders = fs
  .readdirSync(componentDir)
  .filter((name) => /fetch\('\/api\/auth\/send-otp'/.test(fs.readFileSync(path.join(componentDir, name), 'utf8')))
assert.deepEqual(senders, ['LoginForm.tsx', 'VerifyForm.tsx'], 'a new sender must carry a token too')

for (const name of senders) {
  const source = read(`src/components/${name}`)
  assert.match(source, /<TurnstileWidget ref=\{captcha\} \/>/, `${name}: renders the widget`)
  assert.match(source, /JSON\.stringify\(\{ phone, captchaToken: check\?\.token \}\)/, `${name}: sends the token`)
  assert.match(source, /captcha\.current\?\.reset\(\)/, `${name}: resets after an attempt`)
}

// -----------------------------------------------------------------------------
// 4. The CSP names Cloudflare only when the widget is on, and only where needed
// -----------------------------------------------------------------------------
const savedKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
const realWarn = console.warn
console.warn = () => {} // the unset Supabase URL warning belongs to security-headers.test.mjs
try {
  const directivesNaming = () =>
    contentSecurityPolicy()
      .split('; ')
      .filter((directive) => directive.split(' ').some((source) => source === 'https://challenges.cloudflare.com'))

  delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  assert.deepEqual(directivesNaming(), [], 'no key: the policy is unchanged')

  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = TEST_KEY_PASSES
  assert.deepEqual(directivesNaming(), [
    'frame-src https://challenges.cloudflare.com',
    "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
  ])
} finally {
  console.warn = realWarn
  if (savedKey === undefined) delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  else process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = savedKey
}
assert.equal(new URL(TURNSTILE_SCRIPT_URL).origin, 'https://challenges.cloudflare.com')

console.log('turnstile captcha: ok')
