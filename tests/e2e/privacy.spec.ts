import { test, expect } from '@playwright/test'

/** `/privacy` at a phone width and a desktop width (issue #144). */
for (const width of [375, 1440]) {
  test(`/privacy fits at ${width}px and is linked from the footer and /login`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })

    await page.goto('/login')
    await page.getByRole('link', { name: 'How we handle your data' }).click()
    await expect(page).toHaveURL(/\/privacy$/)

    const heading = page.locator('h1')
    await expect(heading).toBeVisible()
    await expect(heading).toHaveCSS('color', 'rgb(23, 32, 42)')
    await expect(page.locator('footer').getByRole('link', { name: 'Privacy' })).toBeVisible()

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, 'no sideways scroll').toBeLessThanOrEqual(0)

    const email = await page.locator('main a[href^="mailto:"]').boundingBox()
    expect(email?.height ?? 0).toBeGreaterThanOrEqual(44)
  })
}
