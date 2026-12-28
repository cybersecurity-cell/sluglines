// What LegacyContentPage corrects so an archived page can be read without seeing
// it (issue #141): one H1 per page, and names for the images and links on /app.
// tests/e2e/accessibility.spec.ts runs axe over the served /app.

import assert from 'node:assert/strict'
import test from 'node:test'
import { parseFragment } from 'parse5'
import { LEGACY_SITE_INVENTORY, getLegacyPageByPath } from '../src/lib/legacy-content.ts'
import { renderLegacyContentHtml } from '../src/lib/legacy-render.ts'

const attr = (node, name) => node.attrs?.find((each) => each.name === name)?.value
const text = (node) => node.value ?? (node.childNodes ?? []).map(text).join('')
const find = (node, tagName) =>
  (node.childNodes ?? []).flatMap((child) => [...(child.tagName === tagName ? [child] : []), ...find(child, tagName)])
const render = (path) => parseFragment(renderLegacyContentHtml(getLegacyPageByPath(path)))

test('no archived body renders an H1: the page title is the only one', () => {
  const offenders = LEGACY_SITE_INVENTORY.routes
    .filter((page) => /<h1\b/i.test(renderLegacyContentHtml(page)))
    .map((page) => page.path)
  assert.deepEqual(offenders, [])
})

test('a demoted title keeps its words and its size', () => {
  const [title] = find(render('/about-us/'), 'h2')
  assert.equal(text(title).trim(), 'About Us')
  assert.equal(attr(title, 'class'), 'text-[2rem]!')
})

for (const path of ['/app/', '/mobile-app/']) {
  test(`every image and link on ${path} has a name`, () => {
    const body = render(path)
    const images = find(body, 'img')
    assert.equal(images.length, 1) // eleven more were removed in D-130
    assert.deepEqual(images.filter((image) => !attr(image, 'alt')?.trim()).map((image) => attr(image, 'src')), [])

    const unnamed = find(body, 'a').filter(
      (link) => !text(link).trim() && !find(link, 'img').some((image) => attr(image, 'alt'))
    )
    assert.deepEqual(unnamed.map((link) => attr(link, 'href')), [])
  })
}

test('a press thumbnail is named by the headline that shares its link', () => {
  const page = {
    ...getLegacyPageByPath('/app/'),
    contentHtml: '<a href="/x/"><img src="/y.jpg"></a><h2><a href="/x/">New Slug Line Kicks Off in Vienna</a></h2>',
  }
  const [thumbnail] = find(parseFragment(renderLegacyContentHtml(page)), 'img')
  assert.equal(attr(thumbnail, 'alt'), 'New Slug Line Kicks Off in Vienna')
})

test('an image nothing on its page describes is left alone, not guessed at', () => {
  const page = { ...getLegacyPageByPath('/app/'), contentHtml: '<a href="/x/"><img src="/y.jpg"></a><p>Words</p>' }
  assert.equal(attr(find(parseFragment(renderLegacyContentHtml(page)), 'img')[0], 'alt'), undefined)
})
