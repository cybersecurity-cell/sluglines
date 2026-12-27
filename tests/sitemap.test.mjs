// `/sitemap.xml` and `/robots.txt` — Docs/DECISIONS.md D-126.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { SPOT_LOCATIONS } from '../src/lib/domain/locations.ts'
import { LEGACY_SITE_INVENTORY } from '../src/lib/legacy-content.ts'
import { classifyLegacyPath } from '../src/lib/legacy-redirects.ts'
import { SITE_ORIGIN, sitemapPaths } from '../src/lib/sitemap-paths.ts'
import { CANONICAL_HOSTS } from '../src/lib/robots-guard.ts'

const root = process.cwd()
const paths = sitemapPaths()

assert.ok(CANONICAL_HOSTS.has(new URL(SITE_ORIGIN).hostname), 'the sitemap names a host the robots guard lets in')
assert.equal(new Set(paths).size, paths.length, 'no path is listed twice')

for (const listed of paths) {
  assert.match(listed, /^\/([^?#]*[^/?#])?$/, `${listed} would be redirected to its slash-less form`)
  assert.equal(classifyLegacyPath(listed).kind, 'render', `${listed} is redirected or gone`)
}

for (const spot of SPOT_LOCATIONS) {
  assert.ok(paths.includes(`/spots/${spot.routeSlug}`), `${spot.routeSlug} is missing`)
}

for (const page of ['/', '/spots', '/board', '/lostfound', '/how-it-works', '/app', '/about-us', '/blog']) {
  assert.ok(paths.includes(page), `${page} is missing`)
}

for (const page of ['/login', '/verify', '/onboarding', '/dashboard', '/gone', '/home', '/mobile-app']) {
  assert.ok(!paths.includes(page), `${page} should not be listed`)
}

// Every archived page is either listed or left out on purpose: a crawl error, or
// one of the seven named in sitemap-paths.ts.
const unlisted = LEGACY_SITE_INVENTORY.routes
  .filter((route) => classifyLegacyPath(route.path).kind === 'render' && !route.fetchError)
  .map((route) => route.path.replace(/(.)\/$/, '$1'))
  .filter((legacyPath) => !paths.includes(legacyPath))
assert.equal(unlisted.length, 7, `unexpectedly left out: ${unlisted.join(', ')}`)

// A robots.txt that blocked pages on the test hosts would hide the noindex header
// that keeps those hosts out of search results.
const robots = fs.readFileSync(path.join(root, 'src/app/robots.ts'), 'utf8')
assert.match(robots, /disallow: '\/api\/'/)
assert.match(robots, /sitemap: `\$\{SITE_ORIGIN\}\/sitemap\.xml`/)

console.log(`sitemap: ${paths.length} paths, all assertions passed`)
