import { test, expect } from '@playwright/test'

/** The redesign's moving parts — D-141. */

test('the home page search opens the directory already searched', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Where do you start?').fill('Horner')
  await page.getByRole('button', { name: 'Find' }).click()

  await expect(page).toHaveURL(/\/spots\?q=Horner$/)
  await expect(page.getByRole('textbox', { name: 'Search pickup locations' })).toHaveValue('Horner')
  await expect(page.getByRole('link', { name: 'Horner Rd', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Rolling Valley', exact: true })).toHaveCount(0)
})

test('the line lists fold on a phone and always show on a wide screen', async ({ page, isMobile }) => {
  await page.goto('/')
  const lastCard = page.getByRole('link', { name: 'Foggy Bottom', exact: true })
  if (!isMobile) return expect(lastCard).toBeVisible()

  await expect(lastCard).toBeHidden()
  await page.locator('summary', { hasText: 'Afternoon lines' }).last().click()
  await expect(lastCard).toBeVisible()
})

test('the phone menu reaches every page and closes with Escape', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the wide header shows its links directly')
  await page.goto('/')
  const menu = page.locator('#site-menu')
  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  await expect(menu.getByRole('link', { name: 'About slugging' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
})

for (const route of ['/', '/slugging-rules-and-etiquette', '/spots/Rolling-Valley', '/spots/Horner-Rd', '/spots/Landmark-Mall']) {
  test(`${route} loads its pictures and does not scroll sideways`, async ({ page }) => {
    await page.goto(route, { waitUntil: 'networkidle' })
    for (const image of await page.locator('img:visible').all()) {
      await image.scrollIntoViewIfNeeded()
      await expect
        .poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth), { message: (await image.getAttribute('src')) ?? '' })
        .toBeGreaterThan(0)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  })
}
