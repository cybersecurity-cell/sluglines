/**
 * The paths `/sitemap.xml` lists — Docs/DECISIONS.md D-126.
 *
 * Derived from the same data that serves the pages, so a new spot or a changed
 * redirect reaches the sitemap by itself. A path is listed only if it answers 200
 * without a redirect: no trailing slash (Next 308s those away), and nothing
 * `classifyLegacyPath` redirects or answers 410.
 */

import { SPOT_LOCATIONS } from './domain/locations.ts'
import { LEGACY_SITE_INVENTORY } from './legacy-content.ts'
import { classifyLegacyPath } from './legacy-redirects.ts'

export const SITE_ORIGIN = 'https://sluglines.com'

/** Public pages this app added. `/login` and the signed-in pages stay out. */
const APP_PATHS = ['/', '/spots', '/board', '/lostfound', '/how-it-works', '/slugging-rules', '/search']

/** Archived pages that still open but should not be offered to a search engine. */
const UNLISTED_ARCHIVE_PATHS = new Set([
  // Second copies of a page that is listed.
  '/home',
  '/metroshutdown-2019',
  '/mobile-app',
  // The old theme's sample text, or a heading with nothing under it.
  '/petition-form',
  '/portfolio-item/chinese-pond',
  '/resources',
  '/testimonials',
])

export function sitemapPaths(): string[] {
  const archived = LEGACY_SITE_INVENTORY.routes
    // `fetchError` marks a page the crawl could not read; it has no content.
    .filter((route) => !route.fetchError && classifyLegacyPath(route.path).kind === 'render')
    .map((route) => route.path.replace(/(.)\/$/, '$1'))
    .filter((path) => !UNLISTED_ARCHIVE_PATHS.has(path))

  const spots = SPOT_LOCATIONS.map((spot) => `/spots/${spot.routeSlug}`)

  return Array.from(new Set([...APP_PATHS, ...spots, ...archived]))
}
