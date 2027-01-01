// M1 public surface wiring — rev. 5.3 §8 M1 route table.
//
// These are structural assertions on the route files. They cannot prove a
// rendered pixel, and they are not pretending to: what they do prove is the
// wiring that a refactor silently undoes — that the public pages read the new
// `locations` table and the public count functions, that they no longer read
// the tables the rebuild dropped, and that the routes §8 names exist.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { COUNTS_FRESHNESS_NOTE } from '../src/lib/domain/public-counts.ts'
import { publicLocationFromDirectory, publicLocationFromRow } from '../src/lib/domain/public-location.ts'
import { SPOT_LOCATIONS, findSpotLocation, isSafeExternalLinkUrl, isShownExternalLinkUrl } from '../src/lib/domain/locations.ts'
import { spotUpdate } from '../src/lib/domain/spot-updates.ts'
import { SPOT_LINE_GUIDE_SLUGS, spotLineGuide } from '../src/lib/domain/spot-line-guide.ts'

const root = process.cwd()
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8')

// --- the §8 M1 route table --------------------------------------------------

for (const routeFile of [
  'src/app/page.tsx',
  'src/app/spots/page.tsx',
  'src/app/spots/[slug]/page.tsx',
  'src/app/lostfound/page.tsx',
  'src/app/[...legacyPath]/page.tsx',
  'src/app/gone/route.ts',
]) {
  assert.equal(fs.existsSync(path.join(root, routeFile)), true, `missing M1 route ${routeFile}`)
}

// --- homepage: hero + live corridor status strip ----------------------------

const homePage = read('src/app/page.tsx')
assert.match(homePage, /SiteHero/)
assert.match(homePage, /CorridorStatusStrip/, '§8 M1: the homepage carries the live corridor status strip')
assert.match(homePage, /getPublicSpotCounts/)
assert.match(homePage, /corridorStatus/)

const hero = read('src/components/SiteHero.tsx')
assert.match(hero, /action="\/spots" method="get"/, 'the hero search goes to the canonical directory route')
assert.equal(/\/slug_pickup/.test(hero), false, 'not at the legacy path')

// --- spot page: the new schema, not the dropped one -------------------------

const spotPage = read('src/app/spots/[slug]/page.tsx')
assert.match(spotPage, /getPublicLocation/)
assert.match(spotPage, /countsForSlug/)
// `spot_status`, `riders`, `drivers` and `alerts` are the counter model D-13
// dropped. A public page reading them renders zeros that look like a quiet line.
for (const droppedTable of ['spot_status', "from('riders')", "from('drivers')", "from('alerts')"]) {
  assert.equal(
    spotPage.includes(droppedTable),
    false,
    `the public spot page must not read ${droppedTable} (dropped by D-13)`
  )
}

// The spot page reads `locations` through `get_public_location`, not with a
// select. The table is RLS-on and its only read policy is `to authenticated`, so
// a direct select returned nothing for anonymous visitors and every public page
// fell through to the committed directory (#72, D-60). Admitting `anon` in a
// policy is refused by sql-lint R5, so the read goes through the same
// `security definer` mechanism 0005 established for the M1 aggregates.
const publicDirectory = read('src/lib/public-directory.ts')
assert.match(publicDirectory, /\.rpc\('get_public_location'/, 'the spot page reads through 0010')
assert.equal(
  /from\('locations'\)/.test(publicDirectory),
  false,
  'a direct select on locations is invisible to anon: it returns zero rows, not an error'
)

const detailLayout = read('src/components/SpotDetailLayout.tsx')
assert.match(detailLayout, /SpotLiveCounts/)
assert.equal(fs.existsSync(path.join(root, 'src/components/SpotLiveModule.tsx')), false,
  'the dropped-schema live module is gone, not merely unused')

// --- the database→directory fallback is a real merge, not a guess -----------

const horner = findSpotLocation('Horner-Rd')
const fallback = publicLocationFromDirectory(horner)

assert.equal(fallback.source, 'directory')
assert.equal(fallback.routeSlug, 'Horner-Rd')
assert.equal(fallback.slug, 'horner-rd')
assert.equal(fallback.isActive, true)
assert.equal(fallback.county, 'Prince William')
// Rewritten from the legacy page in D-59. The old values were a three-item
// paraphrase and an empty `linesTo`; the legacy page names ten destinations.
assert.deepEqual(fallback.linesFrom, [
  '14th Street',
  '18th Street',
  'Crystal City',
  'L’Enfant Plaza and Navy Yard',
  'Mark Center',
  'Rosslyn',
  'The Pentagon',
])
assert.equal(fallback.linesTo.length, 10, 'the legacy page names ten afternoon destinations')
assert.equal(fallback.linesTo[0], 'L’Enfant Plaza')

// The four legacy-only spots publish no coordinates (D-31). The page must carry
// the null through rather than substitute a plausible-looking one.
const springfield = publicLocationFromDirectory(findSpotLocation('springfield-town-center'))
assert.equal(springfield.latitude, null)
assert.equal(springfield.longitude, null)
assert.equal(springfield.isActive, false)
assert.match(detailLayout, /Not published for this spot/)

// Every spot in the directory can be rendered: no field the layout requires is
// missing for any of the 50.
for (const location of SPOT_LOCATIONS) {
  const publicLocation = publicLocationFromDirectory(location)
  assert.equal(typeof publicLocation.name, 'string')
  assert.equal(publicLocation.name.length > 0, true)
  assert.equal(typeof publicLocation.description, 'string')
  assert.equal(Array.isArray(publicLocation.linesFrom), true)
  assert.equal(Array.isArray(publicLocation.linesTo), true)
  assert.equal((publicLocation.latitude === null) === (publicLocation.longitude === null), true,
    `${location.slug}: half a coordinate is a pin off the coast of Africa`)
}

// --- both read paths carry the same transit info and links (D-135) ----------
//
// Active spots answer from the database and inactive ones from the directory.
// The row mapping dropped these two fields, so only inactive spots showed them.
for (const location of SPOT_LOCATIONS) {
  const fromRow = publicLocationFromRow({ slug: location.slug, route_slug: location.routeSlug })
  assert.deepEqual(fromRow.publicTransportation, spotUpdate(location.slug)?.facts?.publicTransportation ?? location.publicTransportation, `${location.slug}: transit`)
  assert.deepEqual(fromRow.externalLinks, location.externalLinks, `${location.slug}: external links`)
  const urls = (location.externalLinks ?? []).map((link) => link.url)
  assert.equal(new Set(urls).size, urls.length, `${location.slug}: a repeated link url is a repeated React key`)
}

assert.equal(isShownExternalLinkUrl('http://76.227.210.32/commuters'), false, 'a bare IP address is not offered')
assert.equal(isShownExternalLinkUrl('javascript:alert(1)'), false)
assert.equal(isShownExternalLinkUrl('https://www.vre.org/'), true)

// --- lines out and lines back are never one list ----------------------------

const spotLines = read('src/components/SpotLines.tsx')
assert.match(detailLayout, /<SpotLines location=\{location\}/)
assert.equal(/Known destinations/.test(detailLayout + spotLines), false, 'the merged list is gone')
assert.match(spotLines, /From \{location\.name\}/)
assert.match(spotLines, /Back to \{location\.name\}, from/)
assert.match(spotLines, /\{formatIsoDate\(updated\)\}/, 'dated instructions show their date')

const legacyRoutes = JSON.parse(read('src/data/legacy-site-content.json')).routes
for (const slug of SPOT_LINE_GUIDE_SLUGS) {
  const guide = spotLineGuide(slug)
  assert.ok(findSpotLocation(slug), `${slug}: a guide needs a spot`)
  const legacyHtml = legacyRoutes.find((route) => route.path === `/slug_pickup/${slug}/`).contentHtml
  const [year, month, day] = guide.lastUpdated.split('-').map(Number)
  const printed = new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric',
  })
  assert.ok(legacyHtml.includes(printed), `${slug}: the date is the legacy page's own (${printed})`)

  const places = [...(guide.areas ?? []), ...(guide.directions ?? []).flatMap((block) => block.places ?? [])]
  for (const { mapUrl } of places) {
    if (!mapUrl) continue
    assert.ok(isSafeExternalLinkUrl(mapUrl), `${slug}: ${mapUrl}`)
    if (mapUrl.includes('goo.gl')) assert.ok(legacyHtml.includes(mapUrl), `${slug}: ${mapUrl} is not on the legacy page`)
  }
}

// Grouping the lines must not lose one the directory lists.
const lenfantLines = spotLineGuide('LEnfant-Plaza').areas.flatMap((area) => area.lines)
assert.deepEqual(lenfantLines, findSpotLocation('lenfant-plaza').linesFrom)
const rosslynAreas = spotLineGuide('rosslyn').areas
assert.deepEqual(rosslynAreas.flatMap((area) => [area.name, ...area.lines]), findSpotLocation('rosslyn').linesFrom)

// --- accessibility: colour is never the only carrier (§10, WCAG 1.4.1) ------

for (const componentFile of ['src/components/CorridorStatusStrip.tsx', 'src/components/SpotLiveCounts.tsx']) {
  const component = read(componentFile)
  assert.match(component, /Riders waiting/, `${componentFile}: the rider count is labelled in text`)
  assert.match(component, /Driver offers/, `${componentFile}: the driver count is labelled in text`)
  assert.match(component, /<dl/, `${componentFile}: counts are a description list, not loose digits`)
  assert.equal(/aria-hidden/.test(component), true, `${componentFile}: decorative icons are hidden from AT`)
}

// The §10 screen-state matrix requires an empty state that proposes the next
// action, and it must be distinguishable from "counts are not switched on yet".
const strip = read('src/components/CorridorStatusStrip.tsx')
assert.match(strip, /Quiet right now/)
assert.match(strip, /not switched on yet/)

// --- freshness: what "live" is allowed to mean on a public page -------------
//
// `/` and `/spots/[slug]` are `force-dynamic`, so a count on either was read on
// the request that rendered it and nothing in the browser is subscribed to
// anything. Both surfaces say so in the same sentence, imported rather than
// re-typed, so neither can drift into promising a feed this code does not have.
// The `unavailable` branch says "not switched on yet" and never claims freshness
// for numbers it does not have.
assert.match(COUNTS_FRESHNESS_NOTE, /page load/, 'the shared sentence names the page load, not a feed')

for (const componentFile of ['src/components/CorridorStatusStrip.tsx', 'src/components/SpotLiveCounts.tsx']) {
  const component = read(componentFile)
  assert.match(component, /COUNTS_FRESHNESS_NOTE/, `${componentFile}: the live branch states how fresh its counts are`)
  assert.equal(
    component.includes(COUNTS_FRESHNESS_NOTE),
    false,
    `${componentFile}: the sentence is imported from lib/domain, not re-typed here`
  )
  assert.match(component, /isLive \?/, `${componentFile}: the claim is made only when the aggregates answered`)
  for (const invented of ['Realtime', 'live feed', 'updates automatically', 'refreshes itself']) {
    assert.equal(component.includes(invented), false, `${componentFile} must not claim "${invented}"`)
  }
}

// The spot page's badge reads "Live counts" — the sentence underneath is what
// stops that from being read as a subscription.
const spotCounts = read('src/components/SpotLiveCounts.tsx')
assert.match(spotCounts, /'Live counts' : 'Counts pending'/, 'the badge still names the two availabilities')
assert.ok(
  spotCounts.indexOf('COUNTS_FRESHNESS_NOTE}</p>') < spotCounts.indexOf('Counts are aggregates.'),
  'the freshness line sits with the numbers, above the privacy note'
)

console.log('public-directory-ui: ok')
