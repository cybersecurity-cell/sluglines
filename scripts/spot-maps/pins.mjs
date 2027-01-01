// Prints the points scripts/spot-maps/draw.py draws, from src/lib/domain/spot-maps.ts.
import { SPOT_MAP_SLUGS, spotPins } from '../../src/lib/domain/spot-maps.ts'

// Wide enough to show the way from the garage to the I-95 Express Lanes, which the page lists turn by turn.
const VIEWS = { 'springfield-town-center': { metres: 1300, centre: [38.7708, -77.1772] } }

const spots = SPOT_MAP_SLUGS.map((slug) => ({
  slug,
  pins: spotPins(slug).map(({ latitude, longitude }, index) => ({ number: index + 1, lat: latitude, lng: longitude })),
  ...VIEWS[slug],
}))
process.stdout.write(`${JSON.stringify(spots)}\n`)
