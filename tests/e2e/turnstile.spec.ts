import { test, expect, type Page } from '@playwright/test'

/**
 * The Turnstile check on `/login` and `/verify`, in a browser — issue #120.
 *
 * HOW THE KEY GETS IN. The suite's one build has no site key, which is what the
 * other specs need. Next leaves an unset `NEXT_PUBLIC_*` as a read of
 * `process.env` in the browser bundle, and its polyfill defers to an existing
 * `window.process`, so an init script can supply one. The form is reached through
 * the footer link, not `goto`: a client-side navigation has no server HTML to
 * disagree with. If a Next upgrade changes that, these tests fail loudly.
 *
 * WHAT IS FAKED. Cloudflare's script, because Turnstile detects automated
 * browsers and CI should not depend on a third party, and `send-otp`, because
 * nothing here may send an SMS. The key is Cloudflare's published test key.
 */

const TEST_SITE_KEY = '1x00000000000000000000AA'

const FAKE_TURNSTILE = `
  let issued = 0
  window.turnstile = {
    render(el, options) {
      window.__options = options
      const frame = document.createElement('div')
      frame.dataset.testid = 'widget'
      // Inline-level inside a block wrapper, like the real widget: that is what
      // lets a line box add height below it.
      frame.style.cssText = 'display:inline-block;width:150px;height:' + (options.size === 'compact' ? '140px' : '65px')
      el.append(document.createElement('div'))
      el.lastElementChild.append(frame)
      if (!window.__hold) setTimeout(() => options.callback('token-' + ++issued), 50)
      return 'w'
    },
    reset() { setTimeout(() => window.__options.callback('token-' + ++issued), 50) },
    remove() {},
  }
`

interface OpenOptions {
  script?: 'ok' | 'blocked'
  /** Keep the check running: the fake issues no token by itself. */
  hold?: boolean
  /** Deliver the script only once this resolves. */
  arrives?: Promise<void>
}

async function openLogin(page: Page, { script = 'ok', hold = false, arrives }: OpenOptions = {}) {
  const state = { script }
  await page.route('https://challenges.cloudflare.com/**', async (route) => {
    await arrives
    if (state.script === 'ok') await route.fulfill({ contentType: 'text/javascript', body: FAKE_TURNSTILE })
    else await route.abort()
  })
  await page.addInitScript(
    ([key, held]) => {
      Object.assign(window, { process: { env: { NEXT_PUBLIC_TURNSTILE_SITE_KEY: key } }, __hold: held })
    },
    [TEST_SITE_KEY, hold] as const
  )
  // `networkidle` so the page has hydrated and the link navigates in place.
  await page.goto('/how-it-works', { waitUntil: 'networkidle' })
  await page.locator('footer a[href="/login"]').click()
  await expect(page.getByLabel('Phone number')).toBeVisible()
  return state
}

/** Records each send-otp body and answers with the queued statuses, then 200. */
async function captureSends(page: Page, failures: number[] = []) {
  const bodies: Record<string, unknown>[] = []
  await page.route('**/api/auth/send-otp', (route) => {
    bodies.push(route.request().postDataJSON())
    const status = failures.shift() ?? 200
    return route.fulfill({
      status,
      json: status === 200 ? { ok: true } : { error: { kind: 'captcha_failed', message: 'Refused.' } },
    })
  })
  return bodies
}

test('without a site key there is no widget and the request is unchanged', async ({ page }) => {
  const bodies = await captureSends(page, [400])
  await page.goto('/login')
  await page.getByLabel('Phone number').fill('5555550100')
  await page.getByRole('button', { name: 'Text me a code' }).click()
  await expect(page.getByText('Refused.')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Security check' })).toHaveCount(0)
  expect(bodies).toEqual([{ phone: '5555550100' }])
})

test('one press sends the token, and a retry sends a fresh one', async ({ page }) => {
  const bodies = await captureSends(page, [400, 400])
  await openLogin(page)
  await page.getByLabel('Phone number').fill('5555550100')
  await page.getByRole('button', { name: 'Text me a code' }).click()
  await expect(page.getByText('Refused.')).toBeVisible()
  await page.getByRole('button', { name: 'Text me a code' }).click()
  await expect.poll(() => bodies.map((body) => body.captchaToken)).toEqual(['token-1', 'token-2'])
})

test('a resend carries its own token', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'sl_otp_phone', value: '+15555550100', url: baseURL! }])
  const bodies = await captureSends(page)
  await openLogin(page)
  await page.clock.install()
  await page.getByLabel('Phone number').fill('5555550100')
  await page.getByRole('button', { name: 'Text me a code' }).click()
  await page.waitForURL('**/verify')
  const resend = page.getByRole('button', { name: 'Text me a new code' })
  await expect(page.getByText(/ask for a new code in \d+ seconds?\./)).toBeVisible()
  await expect(resend).toHaveCount(0)
  for (let second = 0; second < 61; second += 1) await page.clock.runFor(1000)
  await expect(resend).toBeEnabled()
  await resend.click()
  await page.clock.runFor(1000)
  await expect(page.getByText('We sent a new code.')).toBeVisible()
  await expect(page.getByLabel('6-digit code'), 'the button is gone, so focus moves to the code').toBeFocused()
  expect(bodies).toHaveLength(2)
  expect(bodies[1].captchaToken).toMatch(/^token-/)
})

test('a blocked script says so, sends nothing, and can be retried by keyboard', async ({ page }) => {
  const bodies = await captureSends(page, [400])
  const state = await openLogin(page, { script: 'blocked' })
  const retry = page.getByRole('button', { name: 'Retry check' })
  await expect(retry).toBeVisible()
  expect((await retry.boundingBox())!.height).toBeGreaterThanOrEqual(44)

  await page.getByLabel('Phone number').fill('5555550100')
  await page.getByRole('button', { name: 'Text me a code' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'content blocker' })).toBeVisible()
  expect(bodies).toEqual([])

  state.script = 'ok'
  await page.getByLabel('Phone number').focus()
  await page.keyboard.press('Tab')
  await expect(retry).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('group', { name: 'Security check' })).toBeFocused()
  await expect(page.getByTestId('widget')).toBeVisible()
  await page.getByRole('button', { name: 'Text me a code' }).click()
  await expect.poll(() => bodies.length).toBe(1)
})

test('a check that needs the visitor is announced and explained', async ({ page }) => {
  const bodies = await captureSends(page)
  await openLogin(page, { hold: true })
  await expect(page.getByTestId('widget')).toBeVisible()
  await page.evaluate(() => {
    const { __options } = window as unknown as { __options: Record<string, () => void> }
    __options['before-interactive-callback']()
  })
  await expect(page.getByRole('status').filter({ hasText: 'Tick its checkbox' })).toBeAttached()
  await page.getByLabel('Phone number').fill('5555550100')
  await page.getByRole('button', { name: 'Text me a code' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Complete the security check' })).toBeVisible()
  expect(bodies).toEqual([])
})

for (const width of [375, 320]) {
  test(`nothing moves or overflows at ${width}px while the check loads`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    let release = () => {}
    const arrives = new Promise<void>((resolve) => (release = resolve))
    await openLogin(page, { hold: true, arrives })

    const submit = page.getByRole('button', { name: 'Text me a code' })
    await expect(page.getByText('Loading security check…')).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, 0))
    const before = await submit.boundingBox()
    release()
    await expect(page.getByTestId('widget')).toBeVisible()
    expect(await submit.boundingBox()).toEqual(before)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
}
