// The old site's own pictures, served from this repo (issue #25, D-128).
//
// Archived pages name them by their address on sluglines.com. When that domain
// points here, each address resolves to `public/`, so a file missing from there
// is a broken picture.

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { parseFragment } from 'parse5'
import { LEGACY_SITE_INVENTORY, getLegacyPageByPath, normalizeLegacyPath } from '../src/lib/legacy-content.ts'
import { classifyLegacyPath } from '../src/lib/legacy-redirects.ts'
import { renderLegacyContentHtml } from '../src/lib/legacy-render.ts'

const PUBLIC = path.join(process.cwd(), 'public')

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

test('every picture of the old site on an archived page is in public/', () => {
  const pictures = ownPictures()
  assert.ok(pictures.length > 100, `only ${pictures.length} pictures found; the scan is broken`)
  assert.deepEqual(pictures.filter((picture) => !isServed(picture)), [])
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

test('the pictures nothing can serve are gone, and what they linked to is still named (D-130)', () => {
  for (const path of ['/app/', '/mobile-app/']) {
    const html = renderLegacyContentHtml(getLegacyPageByPath(path))
    assert.doesNotMatch(html, /media-news-image|(?:android|iphone)-link/)
    assert.match(html, /<a href="https:\/\/goo\.gl\/o4cpHz"[^>]*>Get it on Google Play<\/a>/)
    assert.match(html, /<a href="https:\/\/goo\.gl\/VB7vNY"[^>]*>Available on the App Store<\/a>/)
    assert.match(html, />New Slug Line Kicks Off in Vienna<\/a>/)
  }
})

test('the two Fairfax County map links go to the county presentation', () => {
  const html = renderLegacyContentHtml(getLegacyPageByPath('/bobs-slug-line-and-parking-relocation-plan/'))
  assert.match(html, /Slug%20Presentation%2011-20-19\.pdf#page=15">14th, L’Enfant/)
  assert.match(html, /Slug%20Presentation%2011-20-19\.pdf#page=14">18th to 23rd street slug line/)
})
