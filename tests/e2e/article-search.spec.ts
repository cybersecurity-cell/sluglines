import { test, expect } from '@playwright/test'

test('a search from the blog finds an article by a word in its text', async ({ page }) => {
  await page.goto('/blog')
  await page.getByRole('main').getByRole('searchbox', { name: 'Search every article' }).fill('catalytic')
  await page.getByRole('main').getByRole('button', { name: 'Search' }).click()

  await expect(page).toHaveURL(/\/search\?q=catalytic$/)
  await expect(page.getByRole('status')).toHaveText(/^\d+ articles? match(es)?\.$/)
  // "catalytic" is only in this article's text, not its title or summary.
  await expect(page.getByRole('link', { name: 'Tire Theft at Stafford Parking Lot' })).toBeVisible()
})

test('typing keeps the search in the address, and Back returns to it', async ({ page }) => {
  await page.goto('/search')
  await expect(page.getByRole('status')).toHaveText(/^All \d+ articles/)
  await page.getByRole('searchbox').pressSequentially('rosslyn')
  await expect(page.getByRole('searchbox')).toHaveValue('rosslyn')
  await expect(page).toHaveURL(/q=rosslyn$/)

  await page.getByRole('link', { name: /New Slug Pickup Location at Rosslyn/ }).click()
  await expect(page.locator('h1')).toContainText('Rosslyn')
  await page.goBack()
  await expect(page.getByRole('searchbox')).toHaveValue('rosslyn')

  await page.getByRole('contentinfo').getByRole('link', { name: 'Search articles' }).click()
  await expect(page.getByRole('searchbox')).toHaveValue('')
})

test('the footer link starts a new search, even after the box was cleared once', async ({ page }) => {
  await page.goto('/search')
  const box = page.getByRole('searchbox')
  await box.fill('rosslyn')
  await expect(page).toHaveURL(/q=rosslyn$/)
  await box.fill('')
  await expect(page).toHaveURL(/\/search$/)
  await box.fill('tolls')
  await expect(page).toHaveURL(/q=tolls$/)

  await page.getByRole('contentinfo').getByRole('link', { name: 'Search articles' }).click()
  await expect(box).toHaveValue('')
  await expect(page.getByRole('status')).toHaveText(/^All \d+ articles/)
})

test('a failed text download still searches titles, and says so', async ({ page }) => {
  await page.route('**/search/articles.json', (route) => route.abort())
  await page.goto('/search?q=rosslyn')
  await expect(page.getByRole('status')).toContainText('only titles and summaries were searched')
  await expect(page.getByRole('link', { name: /New Slug Pickup Location at Rosslyn/ })).toBeVisible()
})
