/**
 * What current sources say about a spot, where the old page is wrong, out of
 * date or silent (D-148).
 *
 * Not in `locations.ts` for the reason `spot-line-guide.ts` gives: the migrations
 * are generated from that file byte for byte. `public-location.ts` lays `facts`
 * over the record, so a database row and the directory are corrected alike.
 *
 * Every item names its source. Nothing here was checked on site, so a spot with
 * an entry is still `needs-review`.
 */

export interface SpotUpdateSource {
  label: string
  url: string
  /** The source's own date, as the page shows it. Absent where the source gives none. */
  dated?: string
}

export interface SpotUpdateItem {
  text: string
  source?: SpotUpdateSource
}

export interface SpotUpdate {
  /** ISO date the sources were read. */
  checkedAt: string
  items: SpotUpdateItem[]
  /** Replaces the old page's text. Only for facts an item above gives the source of. */
  facts?: {
    description?: string
    parking?: string
    linesFrom?: string[]
    publicTransportation?: string[]
  }
  /** The old guide's notes contradict an item above, so the page leaves them out. */
  hidesGuideNotes?: boolean
}

const CHECKED = '2027-01-01'

const SPRINGFIELD_GARAGE: SpotUpdateSource = {
  label: 'Fairfax County',
  url: 'https://www.fairfaxcounty.gov/transportation/projects/springfield-garage/faq',
}
const COUNTY_LOTS: SpotUpdateSource = {
  label: 'Fairfax County',
  url: 'https://www.fairfaxcounty.gov/connector/park-and-ride',
}
const OMNIRIDE_LOTS: SpotUpdateSource = {
  label: 'OmniRide',
  url: 'https://www.omniride.com/services/general-rider-information/commuter-lots/',
}
const COUNT_2025: SpotUpdateSource = {
  label: 'FXBG Advance, on the regional commission’s count',
  url: 'https://www.fxbgadvance.com/p/slugging-report',
  dated: 'September 30, 2025',
}
const slugLines = (path: string, dated: string): SpotUpdateSource => ({
  label: 'slug-lines.org, a volunteer guide',
  url: `https://slug-lines.org/${path}/`,
  dated,
})

const UPDATES: Record<string, SpotUpdate> = {
  'bobs-old-keene-mill-rd': {
    checkedAt: CHECKED,
    items: [
      {
        text: 'The lines leave from the Springfield commuter garage, 7039 Old Keene Mill Rd, which opened in September 2024.',
        source: {
          label: 'Fairfax County',
          url: 'https://www.fairfaxcounty.gov/transportation/projects/springfield-garage',
        },
      },
      {
        text: 'The garage has three slug lines. Line A goes to 18th Street and up, including Foggy Bottom. Line B goes to 14th Street, 7th and D, L’Enfant Plaza, Union Station and Navy Yard. Line C goes to the Pentagon.',
        source: SPRINGFIELD_GARAGE,
      },
      {
        text: 'Springfield Plaza and the Springfield United Methodist Church stopped being commuter lots on October 31, 2024.',
        source: SPRINGFIELD_GARAGE,
      },
    ],
    facts: {
      description:
        'Bob’s lines leave from the Springfield commuter garage at 7039 Old Keene Mill Rd. Inside, look for line A, B or C.',
      parking: 'About 1,000 free spaces in the garage.',
      linesFrom: [
        'Line A: 18th Street and up, including Foggy Bottom',
        'Line B: 14th Street, 7th and D, L’Enfant Plaza, Union Station and Navy Yard',
        'Line C: The Pentagon',
      ],
      publicTransportation: ['Fairfax Connector 321, 322, 393, 396 and 494', 'Metrobus'],
    },
  },
  'springfield-town-center': {
    checkedAt: CHECKED,
    items: [
      {
        text: 'Bob’s lines did not stay here. They leave from the Springfield commuter garage, 7039 Old Keene Mill Rd.',
        source: SPRINGFIELD_GARAGE,
      },
    ],
  },
  'route-17': {
    checkedAt: CHECKED,
    items: [
      {
        text: 'The line stands behind the bus shelter, on the east side of the lot at 627 Warrenton Rd.',
        source: slugLines('about-slugging/inbound-lines/rt-17-fredericksburg', 'March 31, 2025'),
      },
      { text: 'The lot has 1,034 parking spaces.', source: OMNIRIDE_LOTS },
      {
        text: 'More than 100 riders left from here on the morning counted in September 2025, up from 4 a year earlier.',
        source: COUNT_2025,
      },
    ],
    facts: { parking: '1,034 spaces.' },
    hidesGuideNotes: true,
  },
  'horner-rd': {
    checkedAt: CHECKED,
    items: [
      {
        text: 'There are two places to wait. Near the I-95 ramp: the Pentagon, Crystal City and Rosslyn. Near the second bus stop: 14th Street, 18th Street, L’Enfant Plaza and Navy Yard.',
        source: slugLines('about-slugging/inbound-lines/horner-road-telegraph-road', 'March 31, 2025'),
      },
      {
        text: 'The lot is usually full by about 7:00 AM. Telegraph Rd, next to it, has more space.',
        source: OMNIRIDE_LOTS,
      },
    ],
  },
  'route-610-staffordboro-blvd': {
    checkedAt: CHECKED,
    items: [
      {
        text: 'The line stands by the bus shelter in the center of the lot.',
        source: slugLines('about-slugging/inbound-lines/rt-610-staffordboro', 'March 30, 2025'),
      },
      {
        text: '639 riders and 342 cars were counted here on one morning in September 2025.',
        source: COUNT_2025,
      },
    ],
  },
  'the-pentagon': {
    checkedAt: CHECKED,
    items: [
      {
        text: 'The Route 610 (Stafford) line may have moved. In April 2025 it was due to shift west along North Rotary Rd while a security fence was built. We could not find out whether it has moved back, so follow the signs.',
        source: slugLines('2025/04/04/4-4-update-from-whs-tmpo-relocation-of-rt-610', 'April 4, 2025'),
      },
    ],
  },
  '15th-st-and-new-york-ave': {
    checkedAt: CHECKED,
    items: [
      {
        text: 'This line had moved to 14th and G St by February 2025, because of construction. We could not find out whether it has moved back.',
        source: slugLines('about-slugging/outbound-lines/15th-new-york-ave', 'March 31, 2025'),
      },
    ],
  },
  'route-610-mine-rd': {
    checkedAt: CHECKED,
    items: [
      {
        text: 'We could not confirm that a line still runs here. One guide says riders and drivers move here from Staffordboro Blvd after 6:45 AM, but its own list does not mark the line as checked. Ask in a Facebook group before you rely on it.',
        source: slugLines('about-slugging/inbound-lines/rt-610-staffordboro', 'March 30, 2025'),
      },
    ],
  },
  'rolling-valley': {
    checkedAt: CHECKED,
    items: [
      {
        text: 'We could not confirm that a slug line still runs here. Ask in a Facebook group before you rely on it.',
      },
      { text: 'The lot is open, with 664 free spaces and the Fairfax Connector 310 bus.', source: COUNTY_LOTS },
    ],
  },
}

export const SPOT_UPDATE_SLUGS = Object.keys(UPDATES)

export function spotUpdate(slug: string): SpotUpdate | undefined {
  const key = slug.trim().toLowerCase()
  return Object.hasOwn(UPDATES, key) ? UPDATES[key] : undefined
}
