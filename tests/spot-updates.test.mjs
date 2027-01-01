// Corrections to the pickup pages from current sources (D-148).
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { SPOT_LOCATIONS, findSpotLocation, isSafeExternalLinkUrl } from '../src/lib/domain/locations.ts'
import { publicLocationFromDirectory, publicLocationFromRow } from '../src/lib/domain/public-location.ts'
import { SPOT_UPDATE_SLUGS, spotUpdate } from '../src/lib/domain/spot-updates.ts'

const rowFor = (spot) => ({
  slug: spot.slug, route_slug: spot.routeSlug, name: spot.name, corridor: spot.corridor, direction: spot.direction,
  county: spot.county, destination: spot.destination, description: spot.description, latitude: spot.latitude,
  longitude: spot.longitude, is_active: spot.active, peak_hours: spot.peakHours ?? null, parking: spot.parking ?? null,
  lines_from: spot.linesFrom ?? null, lines_to: spot.linesTo ?? null, community_url: spot.fbUrl ?? null, notes: spot.notes ?? null,
})

for (const slug of SPOT_UPDATE_SLUGS) {
  const update = spotUpdate(slug)
  const spot = findSpotLocation(slug)
  assert.ok(spot, `${slug}: an update needs a spot`)
  assert.match(update.checkedAt, /^\d{4}-\d{2}-\d{2}$/)
  assert.ok(update.items.length > 0)
  for (const { text, source } of update.items) {
    if (source) assert.ok(isSafeExternalLinkUrl(source.url) && source.label, `${slug}: ${text}`)
    else assert.match(text, /could not confirm/, `${slug}: a claim needs a source`)
  }
  // The live page reads a database row; the fallback reads the directory.
  for (const shown of [publicLocationFromDirectory(spot), publicLocationFromRow(rowFor(spot))]) {
    for (const [field, value] of Object.entries(update.facts ?? {})) assert.deepEqual(shown[field], value, `${slug}: ${field}`)
  }
}

const bobs = publicLocationFromDirectory(findSpotLocation('bobs-old-keene-mill-rd'))
assert.doesNotMatch(bobs.description + bobs.parking, /closed|relocated|Methodist|American Legion/, 'nobody is sent to the old lots')
assert.match(findSpotLocation('bobs-old-keene-mill-rd').description, /closed for construction/, 'the seed data is unchanged')

const plain = SPOT_LOCATIONS.find(({ slug }) => !spotUpdate(slug))
assert.equal(publicLocationFromDirectory(plain).description, plain.description)

assert.match(fs.readFileSync('src/components/SpotDetailLayout.tsx', 'utf8'), /<SpotUpdates slug=\{location\.slug\} \/>/)
assert.match(fs.readFileSync('src/components/SpotUpdates.tsx', 'utf8'), /have not visited the spot/)

console.log('spot updates tests passed')
