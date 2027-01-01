import { test, expect, type Page, type Locator } from '@playwright/test'

/**
 * The §10 palette on the authenticated surface, seen in a real browser.
 *
 * WHAT THIS CAN COVER, AND WHY IT IS ONLY TWO ROUTES
 * ---------------------------------------------------------------------------
 * There is no OTP test-number harness in this CI — `playwright.config.ts`'s own
 * header and `board.spec.ts` both explain why (#24 disabled the ranges that
 * would let a browser drive phone-OTP sign-in) — so a Playwright run here is
 * always signed out, and no credential is invented to pretend otherwise. That
 * leaves exactly two of the four migrated routes reachable:
 *
 *   `/login`    renders its form signed out, by design (rev. 5.3 §7.1 risk 9:
 *               nothing before this route requires a session).
 *   `/dashboard` renders its *signed-out* shape. With no `NEXT_PUBLIC_SUPABASE_*`
 *               credentials `createClient()` throws, which the page treats as
 *               "cannot tell" rather than "signed out" (issue #136), so it
 *               paints with `CheckInStatusPanel` in a no-member state and the
 *               board showing the directory rather than counts. That is the
 *               honest screen for this environment and it is the one a
 *               commuter would see if the aggregates were unreachable.
 *
 * `/verify` redirects to `/login` without the phone cookie and `/onboarding`
 * redirects without a session, so neither has a signed-out shape to look at.
 * Their tokens are covered without a browser, in
 * `tests/authenticated-surface-tokens.test.mjs`.
 *
 * WHAT IT ASSERTS THAT THE SOURCE GATE CANNOT
 * ---------------------------------------------------------------------------
 * Computed colour and computed size. The source gate reads class names; it
 * cannot tell whether Tailwind emitted a rule for `text-[#0B5A3C]`, whether a
 * later utility in the same string wins the cascade, or whether a 44px floor
 * survives the line-height it is actually rendered with. An arbitrary-value
 * utility that Tailwind's content scan misses is a real failure mode here —
 * these are the first authenticated files to use them — and it fails silently
 * as an unstyled element, which only a browser notices.
 *
 * Both Playwright projects run this: the desktop viewport and the Pixel 7 that
 * §10 calls the primary one.
 */

const INK = 'rgb(23, 32, 42)' // #17202A
const ACCENT = 'rgb(11, 90, 60)' // #0B5A3C
const GROUND = 'rgb(250, 250, 248)' // #FAFAF8

/** Every retired sky-* value these screens used to paint, as Chromium reports them. */
const RETIRED = new Set([
  'rgb(240, 249, 255)', // sky-50
  'rgb(224, 242, 254)', // sky-100
  'rgb(186, 230, 253)', // sky-200
  'rgb(125, 211, 252)', // sky-300
  'rgb(2, 132, 199)', // sky-600
  'rgb(3, 105, 161)', // sky-700
  'rgb(7, 89, 133)', // sky-800
  'rgb(12, 74, 110)', // sky-900
  'rgb(2, 6, 23)', // slate-950
])

async function styles(target: Locator, properties: string[]): Promise<Record<string, string>> {
  return target.evaluate((node, props) => {
    const computed = window.getComputedStyle(node as Element)
    return Object.fromEntries(props.map((prop) => [prop, computed.getPropertyValue(prop)]))
  }, properties)
}

/**
 * No element anywhere on the page paints a retired colour, `<body>` included.
 */
async function expectNoRetiredPalette(page: Page, route: string) {
  const found = await page.evaluate(() => {
    const hits: string[] = []
    for (const node of Array.from(document.querySelectorAll('*'))) {
      const computed = window.getComputedStyle(node)
      for (const property of ['color', 'background-color', 'border-top-color', 'border-bottom-color'] as const) {
        hits.push(`${node.tagName.toLowerCase()}|${property}|${computed.getPropertyValue(property)}`)
      }
    }
    return hits
  })

  const leftovers = found.filter((entry) => RETIRED.has(entry.split('|')[2]))
  expect(leftovers, `${route} still paints the retired palette:\n${leftovers.join('\n')}`).toEqual([])
}

test('/login renders the §10 palette and a 44px submit signed out', async ({ page }) => {
  const response = await page.goto('/login', { waitUntil: 'networkidle' })
  expect(response?.status(), '/login must render signed out').toBeLessThan(400)

  // The form is the signed-out shape. If phone auth reported itself off, the
  // page renders `SignInUnavailable` instead and there is no submit to measure —
  // so this asserts which of the two states is on screen before measuring it.
  await expect(page.getByLabel('Phone number')).toBeVisible()

  const heading = page.locator('h1').first()
  await expect(heading).toBeVisible()
  expect((await styles(heading, ['color'])).color, 'the h1 is §10 ink').toBe(INK)

  // The photograph is for wide screens; a phone opens on the form (D-143).
  const wide = (page.viewportSize()?.width ?? 0) >= 1024
  await expect(page.getByRole('img', { name: /yellow Slug Pickup sign/ })).toBeVisible({ visible: wide })

  const submit = page.getByRole('button', { name: 'Text me a code' })
  const button = await styles(submit, ['background-color'])
  expect(button['background-color'], 'the submit is the §10 accent, not sky-700').toBe(ACCENT)

  // §10's 44px floor, measured rather than inferred from a class name.
  const box = await submit.boundingBox()
  expect(box?.height ?? 0, 'the submit meets the 44px target floor').toBeGreaterThanOrEqual(44)

  // The focus ring is the accent too, and focus still lands where it did: the
  // field is reachable by keyboard from the top of the form.
  await page.getByLabel('Phone number').focus()
  await expect(page.getByLabel('Phone number')).toBeFocused()

  await expectNoRetiredPalette(page, '/login')
})

test('/dashboard paints the §10 board in its signed-out state', async ({ page }) => {
  const response = await page.goto('/dashboard', { waitUntil: 'networkidle' })

  // Either honest outcome is acceptable here and the test says so rather than
  // depending on which one this environment produces: with credentials the guard
  // redirects to `/login?next=/dashboard`, without them the page renders its
  // cannot-tell shape. Both are §10-migrated screens, and both are checked.
  expect(response?.status(), '/dashboard must answer').toBeLessThan(400)
  const landed = new URL(page.url()).pathname

  if (landed === '/login') {
    await expect(page.locator('h1').first()).toBeVisible()
    await expectNoRetiredPalette(page, '/dashboard -> /login')
    return
  }

  expect(landed, 'the only other honest landing is the dashboard itself').toBe('/dashboard')

  const heading = page.locator('h1').first()
  await expect(heading).toHaveText('Your dashboard')
  const header = page.locator('main section').first()
  expect((await styles(header, ['background-color']))['background-color'], 'the header is the §10 accent').toBe(ACCENT)

  // Nobody counted here, so there is a list of lines and no numbers at all.
  await expect(page.getByText('live counts are not switched on yet')).toBeVisible()
  await expect(page.getByRole('table')).toHaveCount(0)
  await expect(page.getByText('Riders waiting')).toHaveCount(0)

  // No member data reaches a page that cannot identify a member — the same
  // property `board.spec.ts` asserts for `/board`, and the one that actually
  // matters for an authenticated surface rendered without a session.
  await expect(page.getByRole('button', { name: /check out/i })).toHaveCount(0)

  await expectNoRetiredPalette(page, '/dashboard')
})

/**
 * The header's button and Sign out (D-143). Both depend on the session cookie's
 * name alone, so a made-up cookie is enough and no account is needed. It grants
 * nothing: the pages ask Supabase who the visitor is, and here there is none.
 */
test('the header leads to the dashboard while signed in, and Sign out ends that', async ({ page, context, baseURL }) => {
  const openMenu = async () => {
    const toggle = page.getByRole('button', { name: 'Toggle navigation' })
    if (await toggle.isVisible()) await toggle.click()
  }
  const header = page.getByRole('navigation', { name: 'Main' })

  await context.addCookies([
    { name: 'sb-test-auth-token.0', value: 'x', url: baseURL! },
    { name: 'sb-test-auth-token.1', value: 'x', url: baseURL! },
  ])
  await page.goto('/how-it-works', { waitUntil: 'networkidle' })
  await openMenu()
  await expect(header.getByRole('link', { name: 'Sign in' })).toHaveCount(0)
  await header.getByRole('link', { name: 'Dashboard' }).click()
  await page.waitForURL('**/dashboard')

  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.waitForURL((url) => url.pathname === '/')
  expect((await context.cookies()).filter(({ name }) => name.startsWith('sb-'))).toEqual([])
  await openMenu()
  await expect(header.getByRole('link', { name: 'Sign in' })).toBeVisible()
  await expect(header.getByRole('link', { name: 'Dashboard' })).toHaveCount(0)
})

/**
 * Issue #134: what shows below a page shorter than the screen. `<main>` is
 * `min-h-screen` and paints nothing, so that area is the body's own ground, and
 * the legacy dark shell filled it on all four of these.
 */
for (const route of ['/board', '/login', '/lostfound', '/this-page-does-not-exist']) {
  test(`${route} has the §10 ground below its content, and the black footer`, async ({ page }) => {
    await page.goto(route, { waitUntil: 'networkidle' })

    expect((await styles(page.locator('body'), ['background-color']))['background-color']).toBe(GROUND)
    expect((await styles(page.locator('main'), ['background-color']))['background-color'], '<main> lets it through').toBe('rgba(0, 0, 0, 0)')

    const footer = page.locator('footer')
    expect((await styles(footer, ['background-color']))['background-color']).toBe('rgb(0, 0, 0)')
    expect((await styles(footer.getByRole('heading').first(), ['color'])).color, 'footer headings are white').toBe('rgb(255, 255, 255)')

    await expectNoRetiredPalette(page, route)
  })
}
