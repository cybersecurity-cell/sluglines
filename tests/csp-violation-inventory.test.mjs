// What an enforced CSP would block today — issue #33 bullet 2, measured from
// source rather than waited for from a deployment.
//
// #33's second bullet is "CSP in report-only … inventory what it would break",
// and D-48 built the collector that makes a *deployed* report-only period produce
// that inventory. It has produced nothing, and cannot: `sluglines.com` is still
// the WordPress site until the #25 DNS cutover and Vercel Authentication blocks
// every preview (#47), so no browser has ever loaded this app from a URL a
// visitor could reach. Waiting for reports is waiting on two other issues.
//
// Part of the inventory does not need a browser. `img-src 'self' data: blob:` is
// a claim about the markup this app renders, and the markup is in the repository.
// This file computes the violations that claim implies, at the sink that produces
// them, and makes them a gate rather than a note.
//
// IT DOES NOT ASSERT THAT THE VIOLATIONS EXIST. D-55 defect 2 is the warning:
// `tests/how-it-works.test.mjs` had been asserting that three hotlinked
// `sluglines.com/wp-content/` images were PRESENT, which pinned the defect in
// place and made removing it fail a gate. The assertion here is conditional in
// the other direction — *while* off-origin images are rendered and `img-src` does
// not name their hosts, the CSP must not be enforced. It passes today, passes the
// day the images are re-hosted or dropped, and fails only on the one change that
// would break 98 pages: flipping `CSP_REPORT_ONLY` with the inventory open.

import { strict as assert } from 'node:assert'
import { contentSecurityPolicy, securityHeaders } from '../src/lib/security-headers.mjs'
import { getLegacyStaticParams, getLegacyRouteForPath } from '../src/lib/legacy-content.ts'
import { sanitizeLegacyHtml } from '../src/lib/legacy-html.ts'
import { classifyLegacyPath } from '../src/lib/legacy-redirects.ts'

const REPORT_ONLY = 'Content-Security-Policy-Report-Only'

function directivesOf(policy) {
  return Object.fromEntries(
    policy
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const [name, ...sources] = part.split(/\s+/)
        return [name, sources]
      })
  )
}

const directives = directivesOf(contentSecurityPolicy())
const cspKey = securityHeaders().find((header) => /^Content-Security-Policy/.test(header.key)).key

// -----------------------------------------------------------------------------
// The inventory is bounded: `img` is the only resource channel legacy markup has
// -----------------------------------------------------------------------------
// `sanitizeLegacyHtml` drops `script`, `iframe`, `link`, `style`, `object`,
// `embed`, `video`, `audio` and `source` subtrees outright, so archived WordPress
// markup cannot reach `script-src`, `frame-src`, `style-src`, `font-src`,
// `media-src` or `object-src` at all. That is what makes an `img`-only scan a
// complete account of this surface rather than the part that was easy to check.
//
// Asserted rather than read off the allow-list, because the allow-list is in
// another file and a tag moved from DROP_SUBTREE to ALLOWED_TAGS would widen this
// inventory silently.
const RESOURCE_TAGS = ['script', 'iframe', 'link', 'style', 'object', 'embed', 'video', 'audio', 'source']

const probe = sanitizeLegacyHtml(
  `<p>kept</p>` +
    RESOURCE_TAGS.map((tag) => `<${tag} src="https://evil.example/x" href="https://evil.example/x"></${tag}>`).join('')
)

for (const tag of RESOURCE_TAGS) {
  assert.equal(
    new RegExp(`<${tag}[\\s>]`, 'i').test(probe),
    false,
    `<${tag}> must not survive sanitization, or this inventory is incomplete`
  )
}
assert.match(probe, /<p>kept<\/p>/, 'and the prose around them survives')

// -----------------------------------------------------------------------------
// The inventory
// -----------------------------------------------------------------------------
// Measured through the same two functions a request goes through — the route
// resolver and the sanitizer that feeds `dangerouslySetInnerHTML` in
// `LegacyContentPage` — so it is the markup a browser receives, not the markup in
// `legacy-site-content.json`. `internalizeUrl` deliberately leaves
// `sluglines.com/wp-content/` and `/images/` absolute, which is why the host that
// dominates the count is our own legacy origin rather than a third party.
const hostCounts = new Map()
const affectedRoutes = new Set()
let imagesScanned = 0

for (const { legacyPath } of getLegacyStaticParams()) {
  const routePath = `/${legacyPath.join('/')}/`

  // Only the routes the app actually renders. A path the middleware answers with
  // a 301 or the 410 page never renders its archived body, so its images are not
  // part of what enforcement would break.
  if (classifyLegacyPath(routePath).kind !== 'render') continue

  const route = getLegacyRouteForPath(routePath)
  if (!route?.contentHtml) continue

  for (const match of sanitizeLegacyHtml(route.contentHtml).matchAll(/<img[^>]*\ssrc="([^"]*)"/gi)) {
    imagesScanned++
    const src = match[1]
    if (!/^(?:https?:)?\/\//i.test(src)) continue

    const host = src.replace(/^(?:https?:)?\/\//i, '').split('/')[0].toLowerCase()
    hostCounts.set(host, (hostCounts.get(host) ?? 0) + 1)
    affectedRoutes.add(routePath)
  }
}

// -----------------------------------------------------------------------------
// `img-src` must not be widened to make the inventory go away
// -----------------------------------------------------------------------------
// The cheap fix for 18 hosts is `img-src https:`, which permits image loads to
// every host on the internet. An `<img>` the policy permits is a GET the page
// makes with its cookies and a URL an injected attribute controls, so a wildcard
// `img-src` is a data-exfiltration channel in exactly the way a wildcard
// `connect-src` is — slower, and still sufficient.
for (const wildcard of ['https:', 'http:', '*']) {
  assert.equal(
    directives['img-src'].includes(wildcard),
    false,
    `img-src must name real origins, never the ${wildcard} wildcard`
  )
}

const namedHosts = new Set(
  directives['img-src'].filter((source) => /^https?:\/\//i.test(source)).map((source) => new URL(source).host.toLowerCase())
)

const unpermitted = [...hostCounts.keys()].filter((host) => !namedHosts.has(host))

// -----------------------------------------------------------------------------
// The tripwire
// -----------------------------------------------------------------------------
if (unpermitted.length > 0) {
  assert.equal(
    cspKey,
    REPORT_ONLY,
    `${unpermitted.length} host(s) serve <img> on ${affectedRoutes.size} rendered legacy ` +
      `route(s) and img-src names none of them: ${unpermitted.sort().join(', ')}. ` +
      'Enforcing the CSP blocks every one of those images. Re-host them, drop them, or name them in ' +
      'img-src before CSP_REPORT_ONLY becomes false — see Docs/2026-12-12-csp-enforcement-readiness.md.'
  )
}

const summary = [...hostCounts.entries()]
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .map(([host, count]) => `${host}×${count}`)
  .join(' ')

console.log(
  `csp violation inventory: ${imagesScanned} <img> scanned on rendered legacy routes, ` +
    `${[...hostCounts.values()].reduce((a, b) => a + b, 0)} off-origin across ${affectedRoutes.size} route(s); ` +
    `img-src permits ${directives['img-src'].join(' ')}; sent as ${cspKey}` +
    (summary ? `\n  off-origin hosts: ${summary}` : '')
)
