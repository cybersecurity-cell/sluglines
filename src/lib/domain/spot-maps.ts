/**
 * Where riders stand at each spot, and the street map that shows it (D-140).
 *
 * The old site marked its lines on Google aerials, which are not ours to
 * publish, and linked each line at the big lots to its own point on Google Maps.
 * `scripts/spot-maps/draw.py` draws `public/spots/maps/<slug>.svg` from the
 * points here and open map data. Change a point here, then redraw the map.
 *
 * Coordinates are the old site's own. The two exceptions say so.
 */

import { SPOT_LOCATIONS, findSpotLocation } from './locations.ts'

export interface SpotPin {
  latitude: number
  longitude: number
  /** The line that stands here, as `linesFrom` or the line guide names it. */
  line?: string
}

const pin = (latitude: number, longitude: number, line?: string): SpotPin => ({
  latitude,
  longitude,
  ...(line ? { line } : {}),
})

/** Spots whose old page gave a point per line, or a better point than the directory's. */
const PINS: Record<string, SpotPin[]> = {
  'dale-city': [
    pin(38.64691, -77.34148, 'Crystal City'),
    pin(38.64661, -77.34146, 'Rosslyn'),
    pin(38.6467, -77.34124, 'The Pentagon'),
  ],
  'horner-rd': [
    pin(38.65879, -77.28342, '14th Street'),
    pin(38.65881, -77.28381, '18th Street'),
    pin(38.65848, -77.28048, 'Crystal City'),
    pin(38.6589, -77.28262, 'L’Enfant Plaza and Navy Yard'),
    pin(38.6585, -77.28069, 'Mark Center'),
    pin(38.65845, -77.28026, 'Rosslyn'),
    pin(38.65849584, -77.2809562, 'The Pentagon'),
  ],
  'montclair-fire-station': [pin(38.62619, -77.34815)],
  // The directory's own coordinates are 2 km away; the old picture agrees with this one.
  'montclair-northgate': [pin(38.607, -77.33501)],
  'old-hechingers': [pin(38.67434, -77.25566)],
  'route-234': [
    pin(38.577, -77.31567, '14th Street and L’Enfant Plaza'),
    pin(38.57711, -77.3155, 'Crystal City'),
    pin(38.57722, -77.31531, 'Rosslyn'),
    pin(38.57689, -77.31585, 'The Pentagon'),
  ],
  'tacketts-mill': [
    pin(38.67582, -77.27604, 'Crystal City and Rosslyn'),
    pin(38.67576, -77.27665, 'The Pentagon'),
  ],
  'telegraph-rd': [
    pin(38.65827, -77.28856, '14th Street'),
    pin(38.65843, -77.2884, '18th Street'),
    pin(38.6579, -77.28894, 'Crystal City'),
    pin(38.65815, -77.28868, 'L’Enfant Plaza and Navy Yard'),
    pin(38.658, -77.28882, 'Rosslyn'),
    pin(38.65779, -77.28903, 'The Pentagon'),
  ],
  rosslyn: [
    pin(38.894944, -77.069333, 'North Kent Street'),
    pin(38.898092, -77.071726, 'Lee Highway service road'),
  ],
  'the-pentagon': [
    pin(38.8680768, -77.0524506, 'North Rotary Road'),
    pin(
      38.866812,
      -77.056054,
      'S Fern Street between S Rotary Rd and Army Navy Dr, under the I-395 overpass (I-66 lines)'
    ),
  ],
  // Not from the old site's coordinates: it gave a place, and the open map gives the point.
  'springfield-town-center': [pin(38.77237, -77.17302)], // Frontier Garage
  'state-department': [pin(38.89534, -77.04669)], // Virginia Ave and 21st St NW, from the old flyer
}

/** Spots with no map, and what the page says instead. */
const NO_MAP: Record<string, string> = {
  'route-630':
    'The old picture marked the line at the corner of Courthouse Rd and Austin Ridge Dr. The interchange has been rebuilt since, so check where the lot is now before you go.',
  'landmark-mall': 'The old page marked a bus stop at the mall and gave no exact point.',
  'van-dorn-st': 'The old page named the Metro station and gave no exact point.',
}

export function noMapReason(slug: string): string | undefined {
  const key = slug.trim().toLowerCase()
  return Object.hasOwn(NO_MAP, key) ? NO_MAP[key] : undefined
}

/** The points on the spot's map; more than one are numbered in this order. */
export function spotPins(slug: string): SpotPin[] {
  const key = slug.trim().toLowerCase()
  if (Object.hasOwn(PINS, key)) return PINS[key]
  const location = findSpotLocation(key)
  return location && location.latitude !== null && location.longitude !== null
    ? [pin(location.latitude, location.longitude)]
    : []
}

export function hasSpotMap(slug: string): boolean {
  return !noMapReason(slug) && spotPins(slug).length > 0
}

export const SPOT_MAP_SLUGS = SPOT_LOCATIONS.map(({ slug }) => slug).filter(hasSpotMap)

export const SPOT_MAP_SIZE = { width: 720, height: 540 }

export function spotMapSrc(slug: string): string {
  return `/spots/maps/${slug.trim().toLowerCase()}.svg`
}

export function directionsUrl({ latitude, longitude }: SpotPin): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`
}

/** The map number of a line, counted from 1, or `undefined` where the map has one point. */
export function pinForLine(slug: string, line: string): { number: number; pin: SpotPin } | undefined {
  const pins = spotPins(slug)
  if (pins.length < 2) return undefined
  const index = pins.findIndex((each) => each.line === line)
  return index < 0 ? undefined : { number: index + 1, pin: pins[index] }
}
