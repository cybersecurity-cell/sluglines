import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/**
 * The §10 WCAG AA pass, which rev. 6 §17 still records as "partially open"
 * (issue #35).
 *
 * WHAT THIS ADDS THAT THE EXISTING GATES DO NOT
 * ---------------------------------------------------------------------------
 * `tests/theme-contrast.test.mjs` checks 22 token pairs in both palettes, and
 * the Lighthouse job scores a11y ≥95 on two routes. Both are real, and neither
 * looks at the rendered accessibility tree: contrast tokens can all pass while a
 * `dl` is malformed, a control has no accessible name, or a heading level is
 * skipped. That last class is exactly what bit `SpotQuickFacts` before — it
 * scored `definition-list` and `dlitem` failures with perfectly good contrast.
 *
 * Scoped to `wcag2a` + `wcag2aa`, which is what §10 actually commits to. Running
 * the full ruleset would fail on best-practice findings the spec does not claim,
 * and a gate that fails for reasons nobody agreed to is a gate that gets
 * disabled.
 */

// `/board` and a path no route serves were added for issue #134: `/board`
// painted 1.04:1 text onto the dark shell in every state and nothing here was
// looking, and the default 404 fell through to the same shell before
// `app/not-found.tsx` existed.
//
// The archived app page joined with issue #141, which gave its images and links names. Its
// pictures still come from the old host, so the test does not fetch them: axe
// reads the markup, and `networkidle` must not depend on another server.
const LEGACY_IMAGES = 'https://sluglines.com/**'

const ROUTES = ['/', '/spots', '/spots/Horner-Rd', '/spots/Bobs-Old-Keene-Mill-Rd', '/spots/Landmark-Mall', '/slugging-rules-and-etiquette', '/how-it-works', '/search', '/blog', '/login', '/board', '/dashboard', '/app', '/about-slugging', '/about-us', '/lostfound', '/terms', '/privacy', '/news/2013', '/mobile-app', '/this-page-does-not-exist']

for (const route of ROUTES) {
  test(`${route} has no WCAG A/AA violations`, async ({ page }) => {
    await page.route(LEGACY_IMAGES, (request) => request.abort())
    await page.goto(route, { waitUntil: 'networkidle' })

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()

    // Named in the failure rather than just counted: "3 violations" sends the
    // reader to a report they have to go and find, which is how a11y failures
    // get triaged into never.
    const summary = results.violations
      .map((v) => `${v.id} (${v.impact}) — ${v.help}\n    ${v.nodes.map((n) => n.target.join(' ')).join('\n    ')}`)
      .join('\n')

    expect(results.violations, `${route} has accessibility violations:\n${summary}`).toEqual([])
  })
}

for (const route of ['/app', '/about-us', '/mobile-app']) {
  test(`${route} has exactly one H1`, async ({ page }) => {
    await page.goto(route, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('h1')).toHaveCount(1)
  })
}
