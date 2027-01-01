// An archived page renders as many line breaks as the archive holds (issue #211).
//
// `sanitizeLegacyHtml` serialized `<br>` as `<br></br>`, and the HTML parser reads
// that stray end tag as a second `<br>`, so every line break on an archived page
// rendered twice. The count is taken by parsing the rendered markup, not by
// matching `<br>` in the string, because the doubling only exists once a parser
// has read it — `'<br></br>'.match(/<br>/g)` finds one.

import assert from 'node:assert/strict'
import test from 'node:test'
import { parseFragment } from 'parse5'
import { LEGACY_SITE_INVENTORY, getLegacyPageByPath } from '../src/lib/legacy-content.ts'
import { renderLegacyContentHtml } from '../src/lib/legacy-render.ts'

const count = (html, tagName) => {
  const walk = (node) =>
    (node.childNodes ?? []).reduce((n, child) => n + (child.tagName === tagName ? 1 : 0) + walk(child), 0)
  return walk(parseFragment(html))
}

test('every archived route renders its archived number of line breaks', () => {
  const mismatched = LEGACY_SITE_INVENTORY.routes
    .map((route) => ({
      path: route.path,
      archived: count(route.contentHtml, 'br'),
      rendered: count(renderLegacyContentHtml(route), 'br'),
    }))
    .filter((route) => route.archived !== route.rendered)

  assert.deepEqual(mismatched, [])
})

test('/extended-slugging-hours renders 3 line breaks, not 6', () => {
  // The page named in the issue: 3 in the archive, 6 in the browser before the fix.
  const page = getLegacyPageByPath('/extended-slugging-hours/')
  assert.equal(count(page.contentHtml, 'br'), 3)
  assert.equal(count(renderLegacyContentHtml(page), 'br'), 3)
})

test('no archived route serializes an end tag for a void element', () => {
  const offenders = LEGACY_SITE_INVENTORY.routes
    .filter((route) => /<\/(?:br|hr|img|col|wbr)>/i.test(renderLegacyContentHtml(route)))
    .map((route) => route.path)

  assert.deepEqual(offenders, [])
})
