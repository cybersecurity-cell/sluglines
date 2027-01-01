/**
 * Links and dates from the old pickup pages that the directory does not carry
 * (D-140). Not in `locations.ts` for the reason `spot-line-guide.ts` gives:
 * the migrations are generated from that file byte for byte.
 *
 * `tests/spot-maps.test.mjs` checks every entry against the archived pages.
 */

import { findSpotLocation } from './locations.ts'

const MOST_PAGES = '2019-12-03'
const UPDATED: Record<string, string> = {
  '14th-st-and-constitution-ave': '2020-02-01',
  'bobs-old-keene-mill-rd': '2021-05-15',
  'mark-center': '2020-02-01',
  'navy-yard': '2020-03-17',
  'old-hechingers': '2019-12-27',
  rosslyn: '2020-02-01',
  'route-3-gordon-rd': '2020-01-07',
  'state-department': '2019-12-04',
  'the-pentagon': '2021-07-02',
  'tysons-corner': '2020-01-28',
}

/** Live-directory spots the old site had no page for. */
const NO_OLD_PAGE = new Set([
  'vienna-metro-south-knr',
  'fairfax-govt',
  'stringfellow-pnr',
  'herndon-monroe-pnr',
  'cushing-road',
  'east-gate',
  'stone-ridge',
  'foggy-bottom',
])

/** ISO date from the old page's "Last Updated", or `undefined` where there was no page. */
export function oldPageUpdated(slug: string): string | undefined {
  const key = findSpotLocation(slug)?.slug
  return !key || NO_OLD_PAGE.has(key) ? undefined : (UPDATED[key] ?? MOST_PAGES)
}

/** Which spot each line's name linked to. Names are compared through `lineKey`. */
const LINE_SPOTS: Record<string, string> = {
  '14th at commerce dept': '14th-st-at-commerce-dept',
  '14th st at commerce dept': '14th-st-at-commerce-dept',
  '14th st at commerce dept and 18th street': '14th-st-at-commerce-dept',
  '14th st and independence': '14th-st-and-independence',
  '14th street and constitution ave': '14th-st-and-constitution-ave',
  '15th street & new york ave': '15th-st-and-new-york-ave',
  '19th & f st': '19th-st-and-f-st',
  '19th & f street': '19th-st-and-f-st',
  '19th & i st': '19th-st-and-i-st',
  '19th & i street': '19th-st-and-i-st',
  'bobs old keene mill rd': 'bobs-old-keene-mill-rd',
  'crystal city 12th st': 'crystal-city-12th-st',
  'crystal city 12th street': 'crystal-city-12th-st',
  'crystal city 23rd st': 'crystal-city-23rd-st',
  'crystal city 23rd street': 'crystal-city-23rd-st',
  'crystal city and rosslyn': 'rosslyn',
  'cushing road': 'cushing-road',
  'fairfax govt': 'fairfax-govt',
  'franconia springfield': 'franconia-springfield',
  'herndon monroe pnr': 'herndon-monroe-pnr',
  'horner rd': 'horner-rd',
  'landmark mall': 'landmark-mall',
  'lenfant plaza': 'lenfant-plaza',
  'lenfant plaza and navy yard': 'lenfant-plaza',
  'mark center': 'mark-center',
  'navy yard': 'navy-yard',
  'old hechingers': 'old-hechingers',
  pentagon: 'the-pentagon',
  'potomac mills': 'potomac-mills',
  'rolling valley': 'rolling-valley',
  rosslyn: 'rosslyn',
  'route 123': 'route-123',
  'route 17': 'route-17',
  'route 234': 'route-234',
  'route 3 gordon rd': 'route-3-gordon-rd',
  'route 610 mine rd': 'route-610-mine-rd',
  'route 610 staffordboro blvd': 'route-610-staffordboro-blvd',
  'route 630': 'route-630',
  'springfield rolling valley': 'rolling-valley',
  'springfield sydenstricker': 'sydenstricker-rd',
  'stringfellow pnr': 'stringfellow-pnr',
  'tacketts mill': 'tacketts-mill',
  'telegraph rd': 'telegraph-rd',
  'the pentagon': 'the-pentagon',
  'tysons corner': 'tysons-corner',
  'van dorn st': 'van-dorn-st',
  'vienna metro south knr': 'vienna-metro-south-knr',
}

export function lineKey(line: string): string {
  return line
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/\[\s*inactive\s*\]/g, '')
    .replace(/[^a-z0-9&]+/g, ' ')
    .trim()
}

/** `/spots/<routeSlug>` of the place a line goes to, where it is one we have a page for. */
export function lineSpotPath(line: string): string | undefined {
  const key = lineKey(line)
  const location = Object.hasOwn(LINE_SPOTS, key) ? findSpotLocation(LINE_SPOTS[key]) : undefined
  return location && `/spots/${location.routeSlug}`
}

const OMNIRIDE_COMMUTER = 'http://www.prtctransit.org/commuter-bus'
const MARTZ_FARES = 'https://martzgroupva.com/fredericksburg-commuter-ticket-schedules/'
const CRYSTAL_CITY = {
  OmniRide: `${OMNIRIDE_COMMUTER}/schedules/dalecity-pentagon-pm.html`,
  WMATA: 'http://wmata.com/rider_tools/metro_service_status/rail_bus.cfm?#bus',
}

/** Links on the "Public Transportation" lines, by the text the directory shows. */
const TRANSIT: Record<string, Record<string, string>> = {
  'crystal-city-12th-st': CRYSTAL_CITY,
  'crystal-city-23rd-st': CRYSTAL_CITY,
  'horner-rd': {
    'OmniRide – Commuter Bus': `${OMNIRIDE_COMMUTER}/index.html`,
    'OmniLink – Local': 'http://www.prtctransit.org/local-bus/index.html',
    'Slugline from Horner Road to Mark Center': '/docs/Slugline-from-Horner-Road-to-Mark-Center.pdf',
  },
  'mark-center': {
    OmniRide: `${OMNIRIDE_COMMUTER}/mark-center.html`,
    'Slugline from Horner Road to Mark Center': '/docs/Slugline_from_Horner_Road_to_Mark_Center.pdf',
  },
  'navy-yard': {
    Omniride: `${OMNIRIDE_COMMUTER}/schedules/dalecity-navyyard-pm.html`,
    'WMATA – Navy Yard (Green line) and Eastern Market (Blue and Orange lines) Metro Stations': 'http://www.wmata.com',
    'DC Circulator schedules .': 'http://www.dccirculator.com',
  },
  'rolling-valley': {
    'WMATA Metro Bus to the Springfield / Franconia Metro Station': 'http://www.wmata.com/bus/timetables/va/18a-r.pdf',
  },
  'route-208': {
    'Private Transpo provider by Martz Trailways ( http://www.martzgroupva.com )': 'http://www.martzgroupva.com',
  },
  'route-3-gordon-rd': {
    'Martz Virginia': 'http://www.martzgroupva.com/',
    'VRE Station': 'http://www.vre.org/service/stations/fredericksburg/Fredricksburg',
  },
  'route-610-staffordboro-blvd': {
    'Martz Commuter Bus': MARTZ_FARES,
    'Virginia Railway Express': 'http://www.vre.org/',
  },
  'telegraph-rd': { 'OmniRide – Commuter Bus': `${OMNIRIDE_COMMUTER}/schedules/index.html` },
  'tysons-corner': {
    OmniRide: 'http://omniride.com/service/schedules/tysonscorner/',
    'Fairfax Connector – 494 Express – Lorton – Springfield –Tysons ( Bus Tracker )':
      'https://www.fairfaxcounty.gov/connector/sites/connector/files/Assets/Documents/PDF/Route%20PDFs/Route_494_051615_web.pdf',
  },
}
/** The old Mine Road page misspelled its heading, so the directory missed the section. */
const MISSED_TRANSIT: Record<string, { label: string; url: string }[]> = {
  'route-610-mine-rd': [{ label: 'FRED Routes D4 and D6', url: MARTZ_FARES }],
}

export interface TransitLine {
  label: string
  url?: string
}

export function transitLines(slug: string, listed: string[] | undefined): TransitLine[] {
  const key = findSpotLocation(slug)?.slug ?? ''
  if (!listed) return MISSED_TRANSIT[key] ?? []
  return listed.map((label) => {
    const url = TRANSIT[key]?.[label]
    return url ? { label, url } : { label }
  })
}

export const TRANSIT_LINKS = Object.entries(TRANSIT)
