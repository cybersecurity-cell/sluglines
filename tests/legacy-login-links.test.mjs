// No archived page may link to /wp-login.php (issue #190).
//
// WordPress's sign-in page is a deliberate 410 here, but the archive still holds
// its links: a LOGIN button, REGISTER, and three "Connect with" links under the
// comment form of most posts. LegacyContentPage renders them all, so this checks
// what it renders, for every route it can serve. tests/e2e/dead-login-links.spec.ts
// follows the real links from the home page.

import assert from 'node:assert/strict'
import test from 'node:test'
import { ARCHIVED_CONTACT_EMAIL, CONTACT_EMAIL } from '../src/lib/contact.ts'
import { PLUGIN_CODE, LEGACY_SITE_INVENTORY, getLegacyRouteForPath, getLegacyStaticParams } from '../src/lib/legacy-content.ts'
import { classifyLegacyPath } from '../src/lib/legacy-redirects.ts'
import { legacyHtmlToText, sanitizeLegacyHtml } from '../src/lib/legacy-html.ts'
import { getLegacyHeadings, getLegacyPrimaryCtas, renderLegacyContentHtml, resolveLegacyHref } from '../src/lib/legacy-render.ts'

const pages = new Map(LEGACY_SITE_INVENTORY.routes.map((route) => [route.path, route]))
for (const { legacyPath } of getLegacyStaticParams()) {
  const path = `/${legacyPath.join('/')}/`
  const page = getLegacyRouteForPath(path)
  if (page) pages.set(path, page) // otherwise the catch-all answers 404
}

const hrefsOf = (html) => [...html.matchAll(/href="([^"]*)"/g)].map((match) => match[1])

test('no archived page renders a link to /wp-login.php', () => {
  const offenders = []
  for (const [path, page] of pages) {
    const hrefs = [
      ...getLegacyPrimaryCtas(page).map((cta) => cta.href),
      ...hrefsOf(renderLegacyContentHtml(page)),
    ]
    if (hrefs.some((href) => /wp-login/i.test(href))) offenders.push(path)
  }
  assert.deepEqual(offenders, [])
})

test('no archived page shows the address that has no mailbox yet (D-134)', () => {
  for (const [path, page] of pages) {
    const shown = JSON.stringify(getLegacyPrimaryCtas(page)) + renderLegacyContentHtml(page)
    assert.ok(!shown.toLowerCase().includes(ARCHIVED_CONTACT_EMAIL), `${path} still shows it`)
  }
  assert.ok(renderLegacyContentHtml(pages.get('/about-us/')).includes(`href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`))
})

test('LOGIN on /app opens /login', () => {
  assert.deepEqual(
    getLegacyPrimaryCtas(pages.get('/app/')).map(({ text, href }) => [text, href]),
    [['SLUG PICKUP', '/slug_pickup/'], ['BLOG', '/blog/'], ['NEWS', '/news/'], ['LOGIN', '/login']]
  )
})

test('only WordPress sign-in links are retargeted', () => {
  assert.equal(resolveLegacyHref('/wp-login.php'), '/login')
  assert.equal(resolveLegacyHref('https://sluglines.com/wp-login.php'), '/login')
  assert.equal(resolveLegacyHref('/wp-login.php?action=register'), null)
  for (const href of ['/', '/app/', '#respond', 'mailto:a@b.com', 'https://example.com/wp-login.php']) {
    assert.equal(resolveLegacyHref(href), href)
  }
})

// D-130 took the pictures that nothing can serve off these two. A press thumbnail
// repeated its headline's link, so one of each pair is left; a store badge became
// the words it showed.
const APP_PAGES = new Set(['/app/', '/mobile-app/'])
// Three redirected spot pages link each picture to itself; the link goes with it.
const LINK_TO_REMOVED = /\/images\/(?:Franconia-Springfield|Landmark-Mall|Van-Dorn-St)\.jpg$/
const BADGE_WORDS = / (?:Get it on Google Play|Available on the App Store)(?= )/g

const ARTICLE_LINK = /<a href="https:[^"]+"[^>]*>Read the full article on [\w.]+<\/a>/
// The comment form ends with its hidden spam field's label, a delta. A comment's Reply link led to it (D-139).
const COMMENT_FORM = /<div id="respond">[\s\S]*?Δ<\/p>\s*<\/div>/
const REPLY_LINK = /<a [^>]*href="[^"]*#comment-\d+"[^>]*>Reply<\/a>/g
const MAP_LINK = /<a href="https:\/\/www\.google\.com\/maps\/d\/viewer\?mid=[^"]+"[^>]*>Open this article’s map in Google Maps<\/a>/

test('the archive keeps its words and every other link', () => {
  for (const [path, page] of pages) {
    const before = sanitizeLegacyHtml(page.contentHtml).replace(PLUGIN_CODE, '').replace(COMMENT_FORM, '').replace(REPLY_LINK, '')
    // Links standing in for an embedded map (D-137) or plugin code (D-139) are the only additions.
    const after = renderLegacyContentHtml(page).replace(MAP_LINK, '').replace(ARTICLE_LINK, '')
    const isApp = APP_PAGES.has(path)
    const words = legacyHtmlToText(after)
    assert.equal(isApp ? words.replace(BADGE_WORDS, '') : words, legacyHtmlToText(before).replaceAll(ARCHIVED_CONTACT_EMAIL, CONTACT_EMAIL), `${path} lost or gained text`)

    const links = (hrefs) => (isApp ? [...new Set(hrefs)].sort() : hrefs)
    assert.deepEqual(
      links(hrefsOf(after)),
      links(hrefsOf(before).map(resolveLegacyHref).filter((href) => href !== null && !LINK_TO_REMOVED.test(href))),
      `${path} changed another link`
    )
  }
})

test('no old article shows the comment form, and readers\' comments stay (D-139)', () => {
  let comments = 0
  for (const [path, page] of pages) {
    const html = renderLegacyContentHtml(page)
    assert.ok(!/id="respond"|>Reply<|will not be published/.test(html), `${path} still shows the form`)
    assert.ok(!getLegacyHeadings(page).some(({ text }) => /Leave a Reply/.test(text)), `${path} still lists the form`)
    comments += [...html.matchAll(/<li id="comment-\d+"/g)].length
  }
  assert.ok(comments >= 114, `only ${comments} comments left`)
})

test('/wp-login.php itself is still gone', () => {
  assert.equal(classifyLegacyPath('/wp-login.php').kind, 'gone')
})
