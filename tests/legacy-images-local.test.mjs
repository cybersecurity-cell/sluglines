// The old site's own pictures and PDFs, served from this repo (issue #25, D-128,
// D-131).
//
// Archived pages name them by their address on sluglines.com. When that domain
// points here, each address resolves to `public/`, so a file missing from there
// is a broken picture or a dead link.

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { parseFragment } from 'parse5'
import { SPOT_LOCATIONS } from '../src/lib/domain/locations.ts'
import { LEGACY_SITE_INVENTORY, getLegacyPageByPath, normalizeLegacyPath } from '../src/lib/legacy-content.ts'
import { classifyLegacyPath } from '../src/lib/legacy-redirects.ts'
import { renderLegacyContentHtml } from '../src/lib/legacy-render.ts'

const PUBLIC = path.join(process.cwd(), 'public')

const elements = (node) => (node.childNodes ?? []).flatMap((child) => [child, ...elements(child)])

// These pages have their own component and show none of their archived content.
const HAND_WRITTEN = new Set(['/', '/slugging-rules-and-etiquette/'].map(normalizeLegacyPath))

const PICTURE = /^\/(?:wp-content|images)\/.*\.(?:png|jpe?g|gif)$/i
const PDF = /\.pdf$/i

/** The decoded path of a URL on the old site's own host, or null for any other host. */
function ownPath(value) {
  const url = new URL(value, 'https://sluglines.com')
  return /^(?:www\.)?sluglines\.com$/.test(url.hostname) ? decodeURIComponent(url.pathname) : null
}

/** Every matching file a served archived page shows or links to on the old site's own host. */
function ownFiles(pattern) {
  const found = new Set()
  for (const route of LEGACY_SITE_INVENTORY.routes) {
    const pagePath = normalizeLegacyPath(route.path)
    if (HAND_WRITTEN.has(pagePath) || classifyLegacyPath(pagePath).kind !== 'render') continue
    for (const node of elements(parseFragment(renderLegacyContentHtml(route)))) {
      for (const { name, value } of node.attrs ?? []) {
        if (name !== 'src' && name !== 'href') continue
        const file = ownPath(value)
        if (file && pattern.test(file)) found.add(file)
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
  const pictures = ownFiles(PICTURE)
  assert.ok(pictures.length > 100, `only ${pictures.length} pictures found; the scan is broken`)
  assert.deepEqual(pictures.filter((picture) => !isServed(picture)), [])
})

test('every PDF of the old site a page links to is in public/ (D-131, D-132)', () => {
  const linkedFromSpots = SPOT_LOCATIONS.flatMap((spot) => spot.externalLinks ?? [])
    .map((link) => ownPath(link.url))
    .filter((file) => file && PDF.test(file))
  assert.deepEqual(linkedFromSpots, ['/a/wp-content/uploads/2016/08/Navy-Yard1.pdf'])
  const pdfs = [...ownFiles(PDF), ...linkedFromSpots]
  assert.deepEqual(pdfs.filter((pdf) => !isServed(pdf)), [])
  assert.equal(pdfs.length, 9)
})

test('the two PDFs found nowhere are no longer linked, and their words stay (D-132)', () => {
  for (const [page, words] of [
    ['/metro-shutdown-2019/', 'New Sluglines to DC Starting May 27th 2019 (Flyer)'],
    ['/metroshutdown-2019/', 'New Sluglines to DC Starting May 27th 2019 (Flyer)'],
    ['/new-sluglines-along-i-66-corridor-to-assist-drivers-to-avoid-the-outrageous-i-66-tolls/', 'there are five morning pickup locations along'],
  ]) {
    const html = renderLegacyContentHtml(getLegacyPageByPath(page))
    assert.doesNotMatch(html, /Slugging-Options\.pdf|I-66-Sluglines\.pdf/)
    assert.ok(html.includes(words), `${page} lost its words`)
  }
})

test('no published PDF names the person who made it', () => {
  const pdfs = fs.readdirSync(PUBLIC, { recursive: true }).filter((name) => PDF.test(name))
  assert.equal(pdfs.length, 9)
  const named = pdfs.filter((name) => /\/Author\b|<dc:creator>/.test(fs.readFileSync(path.join(PUBLIC, name), 'latin1')))
  assert.deepEqual(named, [])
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
