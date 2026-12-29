// The spot maps and the details restored from the old pickup pages (D-140).
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { SPOT_LOCATIONS, findSpotLocation } from '../src/lib/domain/locations.ts'
import { spotLineGuide } from '../src/lib/domain/spot-line-guide.ts'
import { SPOT_MAP_SLUGS, directionsUrl, hasSpotMap, noMapReason, pinForLine, spotPins } from '../src/lib/domain/spot-maps.ts'
import { TRANSIT_LINKS, lineKey, lineSpotPath, oldPageUpdated, transitLines } from '../src/lib/domain/spot-old-page.ts'
import { legacyHtmlToText } from '../src/lib/legacy-html.ts'

const routes = JSON.parse(fs.readFileSync('src/data/legacy-site-content.json', 'utf8')).routes
const oldPages = new Map(
  routes
    .filter(({ path }) => /^\/slug_pickup\/[^/]+\/$/.test(path))
    .map(({ path, contentHtml }) => [path.split('/')[2], contentHtml.split('id="comments"')[0]])
)

test('every spot has a map file, or says why it has none', () => {
  const files = fs.readdirSync('public/spots/maps').sort()
  assert.deepEqual(files, SPOT_MAP_SLUGS.map((slug) => `${slug}.svg`).sort())
  for (const { slug } of SPOT_LOCATIONS) assert.ok(hasSpotMap(slug) || noMapReason(slug), `${slug} has neither`)
  for (const file of files) {
    const svg = fs.readFileSync(`public/spots/maps/${file}`, 'utf8')
    assert.match(svg, /^<svg [^>]*viewBox="0 0 720 540"/, file)
    assert.doesNotMatch(svg, /<script|<image|href="http|NaN/, `${file} must stand alone`)
    const numbers = (svg.match(/r="20" fill="#2E7D46"/g) ?? []).length
    const pins = spotPins(file.replace('.svg', '')).length
    assert.equal(numbers, pins > 1 ? pins : 0, `${file} was not redrawn after its pins changed`)
  }
})

test('each line stands where the old page put it', () => {
  for (const [slug, html] of oldPages) {
    const old = [...html.matchAll(/maps\/dir\/\?api=1(?:&amp;|&#038;|&)destination=([-\d.]+,[-\d.]+)/g)].map((match) => match[1])
    if (old.length === 0) continue
    const ours = spotPins(slug).map(({ latitude, longitude }) => `${latitude},${longitude}`)
    assert.deepEqual(ours, old, slug)
    assert.ok(directionsUrl(spotPins(slug)[0]).endsWith(old[0]))
  }
})

test('every numbered place is named in the list beside the map', () => {
  for (const { slug, linesFrom = [] } of SPOT_LOCATIONS) {
    const pins = spotPins(slug)
    if (pins.length < 2) continue
    const shown = [...linesFrom, ...(spotLineGuide(slug)?.areas ?? []).map(({ name }) => name)]
    pins.forEach(({ line }, index) => {
      assert.ok(shown.includes(line), `${slug}: nothing on the page is called ${line}`)
      assert.equal(pinForLine(slug, line).number, index + 1)
    })
  }
})

test('line names link to the spot they linked to on the old site', () => {
  let checked = 0
  for (const html of oldPages.values()) {
    for (const [, target, words] of html.matchAll(/<a [^>]*href="\/slug-pickup\/([^"/]+)\/?"[^>]*>([\s\S]*?)<\/a>/g)) {
      const spot = findSpotLocation(target)
      const path = lineSpotPath(legacyHtmlToText(words))
      if (!spot || !path) continue
      assert.equal(path, `/spots/${spot.routeSlug}`, words)
      checked += 1
    }
  }
  assert.ok(checked > 150, `only ${checked} links compared`)
  assert.equal(lineKey('Tackett’s Mill [ Inactive ]'), 'tacketts mill')
  assert.equal(lineSpotPath('18th Street'), undefined)
})

test('dates and transit links are the old page’s own', () => {
  for (const [slug, html] of oldPages) {
    const printed = new Date(`${oldPageUpdated(slug)}T00:00:00Z`).toLocaleDateString('en-US', {
      timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric',
    })
    assert.ok(html.includes(`<span><span>${printed} @`), `${slug}: ${printed}`)
  }
  assert.equal(SPOT_LOCATIONS.filter(({ slug }) => oldPageUpdated(slug)).length, oldPages.size)

  for (const [slug, links] of TRANSIT_LINKS) {
    const listed = findSpotLocation(slug).publicTransportation
    for (const [label, url] of Object.entries(links)) {
      assert.ok(listed.includes(label), `${slug}: ${label} is not listed`)
      assert.ok(oldPages.get(slug).includes(`"${url}"`), `${slug}: ${url}`)
    }
    assert.equal(transitLines(slug, listed).filter(({ url }) => url).length, Object.keys(links).length)
  }
})
