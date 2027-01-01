import { test, expect } from '@playwright/test'

/**
 * No page a visitor can reach from the home page links to `/wp-login.php`, the
 * WordPress sign-in URL this site answers with a 410 (issue #190).
 *
 * `tests/legacy-login-links.test.mjs` checks the archive's own renderer; this
 * follows the served links, so it also covers the nav, the footer, the live
 * pages and any archived page reached through an alias.
 */
test('no page reachable from the home page links to /wp-login.php', async ({ request }, testInfo) => {
  // Served HTML is the same at every viewport, so one project crawls it.
  test.skip(testInfo.project.name !== 'desktop-chromium', 'viewport-independent')
  test.setTimeout(120_000)

  const seen = new Set(['/'])
  const offenders: string[] = []
  let rendered = 0

  for (let frontier = ['/']; frontier.length > 0; ) {
    const next: string[] = []
    const visit = async (path: string) => {
      const response = await request.get(path)
      if (!response.ok() || !response.headers()['content-type']?.includes('text/html')) return
      rendered += 1

      for (const [, href] of Array.from((await response.text()).matchAll(/<a\b[^>]*?\shref="([^"]*)"/g))) {
        if (/wp-login/i.test(href)) offenders.push(`${path} -> ${href}`)
        if (!href.startsWith('/') || href.startsWith('//')) continue
        const target = href.split(/[?#]/)[0]
        if (seen.has(target) || target.startsWith('/api/')) continue
        seen.add(target)
        next.push(target)
      }
    }

    for (let i = 0; i < frontier.length; i += 12) {
      await Promise.all(frontier.slice(i, i + 12).map(visit))
    }
    frontier = next
  }

  // A crawl that reached almost nothing would pass for the wrong reason.
  expect(rendered).toBeGreaterThan(100)
  expect(offenders).toEqual([])
})

test('Sign in on /app opens the sign-in page', async ({ page }) => {
  await page.goto('/app', { waitUntil: 'domcontentloaded' })
  await page.locator('main').getByRole('link', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('/wp-login.php still answers 410', async ({ request }) => {
  expect((await request.get('/wp-login.php')).status()).toBe(410)
})
