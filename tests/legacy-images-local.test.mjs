// The old site's own pictures, served from this repo (issue #25, D-128).
//
// Archived pages name them by their address on sluglines.com. When that domain
// points here, each address resolves to `public/`, so a file missing from there
// is a broken picture. MISSING is asserted by exact equality: a new gap fails,
// and so does an entry that has since been filled.

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { parseFragment } from 'parse5'
import { LEGACY_SITE_INVENTORY, getLegacyPageByPath, normalizeLegacyPath } from '../src/lib/legacy-content.ts'
import { classifyLegacyPath } from '../src/lib/legacy-redirects.ts'
import { renderLegacyContentHtml } from '../src/lib/legacy-render.ts'

const PUBLIC = path.join(process.cwd(), 'public')

const MISSING = [
  // Not in the old site's export.
  '/images/Franconia-Springfield.jpg',
  '/images/Landmark-Mall.jpg',
  '/images/Van-Dorn-St.jpg',
  '/images/android-link-300x122.png',
  '/images/iphone-link-300x122.png',
  '/images/media-news-image/Metro_safe_image.jpg',
  '/images/media-news-image/news1.jpg',
  '/images/media-news-image/news2.jpg',
  '/images/media-news-image/news3.jpg',
  '/images/media-news-image/news4.jpg',
  '/images/media-news-image/news5.gif',
  '/images/media-news-image/news6.jpg',
  '/images/media-news-image/news7.jpg',
  '/images/media-news-image/news8.jpg',
  '/images/media-news-image/news9.jpg',
  // Larger maps a page links to, credited to Fairfax County and not yet reviewed by the owner.
  '/wp-content/uploads/2019/11/14th-Street-Slug-Line-at-the-Springfield-Town-Center.jpg',
  '/wp-content/uploads/2019/11/18th-Street-Slug-line-at-the-Springfield-United-Methodist-Church.jpg',
].sort()

const elements = (node) => (node.childNodes ?? []).flatMap((child) => [child, ...elements(child)])

/** Every picture a served archived page shows or links to on the old site's own host. */
function ownPictures() {
  const found = new Set()
  for (const route of LEGACY_SITE_INVENTORY.routes) {
    const pagePath = normalizeLegacyPath(route.path)
    // The home page is hand-written and shows none of the archive's pictures.
    if (pagePath === '/' || classifyLegacyPath(pagePath).kind !== 'render') continue
    for (const node of elements(parseFragment(renderLegacyContentHtml(route)))) {
      for (const { name, value } of node.attrs ?? []) {
        if (name !== 'src' && name !== 'href') continue
        const url = new URL(value, 'https://sluglines.com')
        if (!/^(?:www\.)?sluglines\.com$/.test(url.hostname)) continue
        if (!/^\/(?:wp-content|images)\/.*\.(?:png|jpe?g|gif)$/i.test(url.pathname)) continue
        found.add(decodeURIComponent(url.pathname))
      }
    }
  }
  return [...found].sort()
}

/** Exact-case lookup, so a file that only resolves on Windows still fails. */
function isServed(pathname) {
  let dir = PUBLIC
  return pathname.slice(1).split('/').every((part) => {
    if (!fs.existsSync(dir) || !fs.readdirSync(dir).includes(part)) return false
    dir = path.join(dir, part)
    return true
  })
}

test('every picture of the old site on an archived page is in public/, except the listed gaps', () => {
  const pictures = ownPictures()
  assert.ok(pictures.length > 100, `only ${pictures.length} pictures found; the scan is broken`)
  assert.deepEqual(pictures.filter((picture) => !isServed(picture)), MISSING)
})

test('no published picture carries camera metadata, which can hold a location', () => {
  const root = path.join(PUBLIC, 'wp-content')
  const withExif = fs
    .readdirSync(root, { recursive: true })
    .filter((name) => /\.jpe?g$/i.test(name))
    .filter((name) => fs.readFileSync(path.join(root, name)).includes('Exif\0\0'))
  assert.deepEqual(withExif, [])
})

test('the Metrobus photo credited to WMATA is gone from its page, and the article is not', () => {
  const page = getLegacyPageByPath('/slugging-as-an-alternative-mode-of-transportation-during-the-metrobus-strike/')
  assert.match(page.contentHtml, /Springfield-Metrobus\.png/) // the archive still records it
  const html = renderLegacyContentHtml(page)
  assert.doesNotMatch(html, /Springfield-Metrobus/)
  assert.match(html, /Metrobus services in Northern Virginia are expected to be shutdown/)
})
