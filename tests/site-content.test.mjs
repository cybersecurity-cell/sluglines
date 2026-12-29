import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { MORE_NAV, PRIMARY_NAV } from '../src/lib/site-content.ts'

// The header the owner approved (D-141).
assert.deepEqual(PRIMARY_NAV.map((item) => item.label), ['Pickup spots', 'How it works', 'Rules', 'News', 'Ride board'])
assert.equal(PRIMARY_NAV.find((item) => item.label === 'Ride board')?.href, '/board')
assert.equal(PRIMARY_NAV.find((item) => item.label === 'Pickup spots')?.href, '/spots')

const all = [...PRIMARY_NAV, ...MORE_NAV].map((item) => item.href)
// Nothing the old menu reached fell out of the menus.
for (const href of ['/app', '/blog', '/news', '/about-slugging', '/about-us', '/lostfound']) {
  assert.ok(all.includes(href), `${href} is in neither menu`)
}
assert.equal(new Set(all).size, all.length, 'no page is listed twice')
assert.equal(all.some((href) => href.startsWith('/forum')), false)

// The phone menu and the footer list the same pages.
const layout = fs.readFileSync('src/app/layout.tsx', 'utf8')
for (const href of all) assert.ok(layout.includes(`href: '${href}'`), `${href} is missing from the footer`)
