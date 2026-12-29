/**
 * Where each line stands at a spot, and the step-by-step directions the legacy
 * page published for it (Docs/DECISIONS.md D-135).
 *
 * A module of its own rather than more fields in `locations.ts`: that file feeds
 * `0009` and `0013`, both compared byte-for-byte, and this text has no column.
 *
 * Every entry carries `lastUpdated`, the date printed on the legacy page. These
 * are instructions, so the page must show how old they are (D-58).
 */

export interface LineArea {
  name: string
  mapUrl?: string
  lines: string[]
}

export interface GuidePlace {
  name: string
  address?: string
  mapUrl?: string
}

export interface GuideDirections {
  title: string
  /** Paragraphs for the reader named, or `steps` for a numbered route. */
  paragraphs?: string[]
  steps?: string[]
  places?: GuidePlace[]
}

export interface SpotLineGuide {
  /** ISO date from the legacy page's own "Last Updated". */
  lastUpdated: string
  /**
   * Lines grouped by where they queue. Replaces the flat "lines from" list,
   * which had the area names mixed in with the destinations.
   */
  areas?: LineArea[]
  notes?: string[]
  directions?: GuideDirections[]
}

const RETURN_PLACES: GuidePlace[] = [
  { name: 'L’Enfant', address: '801 D St SW, DC 20024', mapUrl: 'https://goo.gl/maps/NpEynE2uW5YFn1339' },
  { name: '14th & Madison Ave', address: '1400 Constitution Ave NW, DC 20560', mapUrl: 'https://goo.gl/maps/diCfJ3K2TwUGU8Qh8' },
  { name: '19th & F Street', address: '514 19th St NW, DC 20052', mapUrl: 'https://goo.gl/maps/CvEqyKX5Drvc1BXUA' },
]

const RETURN_INTRO =
  'Drivers and riders: these are existing slug pickup locations for lines going to west Springfield (west of I-95). When you get to the top of the line, call for your location or have a sign for it. People are friendly and will be happy to help.'

const GUIDES: Record<string, SpotLineGuide> = {
  'the-pentagon': {
    lastUpdated: '2021-07-02',
    areas: [
      {
        name: 'North Rotary Road',
        mapUrl: 'https://goo.gl/maps/oMAvMjCXFAp',
        lines: ['Horner Rd', 'Montclair / Route 234', 'Tacketts Mill', 'Springfield: Sydenstricker', 'Springfield: Rolling Valley'],
      },
      {
        name: 'Fern Street',
        mapUrl: 'https://goo.gl/maps/DXUfHEEtADT2',
        lines: ['Route 3 – Gordon Rd', 'Route 17', 'Route 610 (Stafford)', 'Route 630'],
      },
      {
        name: 'S Fern Street between S Rotary Rd and Army Navy Dr, under the I-395 overpass (I-66 lines)',
        mapUrl: 'https://google.com/maps/?q=38.866812,-77.056054',
        lines: ['Vienna Metro South KnR', 'Fairfax Govt', 'Stringfellow PnR', 'Herndon-Monroe PnR', 'University Boulevard'],
      },
    ],
    notes: [
      'With the tolls on I-95, commuters show up between 2:00 PM and 7:30 PM. After peak hours, riders wait at the carpool staging area near the intersection of S. Fern Rd and S. Rotary Rd. with signs to their destinations.',
      'Tackett’s Mill/Lorton VRE and Montclair/Rt 234 slug stations will be combined into one consolidated station.',
      'Horner Road/Potomac Mills will be moved up to the former Montclair/Rt 234 slug station.',
      'Taxi Drop-off Loop is now repurposed as slug vehicle queuing for the Horner Rd/Potomac Mills slug location.',
      'There is no change to the Burke/Springfield slug station. 610 Mine Road, 610 Stafford, Route 3 and Route 17 slug stations remain open and operational at their current locations along North Rotary Road and Fern Street.',
      'Please follow signage when entering the parking lot.',
    ],
  },
  rosslyn: {
    lastUpdated: '2020-02-01',
    areas: [
      { name: 'North Kent Street', mapUrl: 'https://www.google.com/maps/dir/?api=1&destination=38.894944,-77.069333', lines: ['Bobs (Old Keene Mill Rd)', 'Rolling Valley'] },
      {
        name: 'Lee Highway service road',
        mapUrl: 'https://www.google.com/maps/dir/?api=1&destination=38.898092,-77.071726',
        lines: ['Horner Rd', 'Potomac Mills [ Inactive ]', 'Old Hechingers [ Inactive ]', 'Stafford'],
      },
    ],
    notes: [
      'Lee Highway service road peaks at 4:30 PM, North Kent Street at 4:45–5:15 PM.',
      'Parking issues on N. Kent Street or on the service lanes: call 703-558-2222, or report them at https://police.arlingtonva.us/traffic-enforcement-request/',
    ],
  },
  'lenfant-plaza': {
    lastUpdated: '2019-12-03',
    areas: [
      {
        name: '801 D St SW, on both sides of the GSA building entrance (I-95 lines)',
        mapUrl: 'https://goo.gl/maps/Ws77JsyxJdU2',
        lines: [
          'Bobs (Old Keene Mill Rd)',
          'Rolling Valley',
          'Horner Rd',
          'Route 610 – Staffordboro Blvd',
          'Route 610 – Mine Rd',
          'Franconia – Springfield [ Inactive ]',
          'Telegraph Rd',
          'Landmark Mall [ Inactive ]',
          'Van Dorn St [ Inactive ]',
        ],
      },
      {
        name: '679 D St SW, opposite the 5A Fairfax County bus stop (I-66 lines)',
        mapUrl: 'https://goo.gl/5RtKVF',
        lines: ['Vienna Metro South KnR', 'Fairfax Govt', 'Stringfellow PnR', 'Herndon-Monroe PnR', 'Cushing Road'],
      },
    ],
    notes: ['All I-66 riders share the same line. Check for destinations before getting in a car.'],
  },
  'franconia-springfield': {
    lastUpdated: '2019-12-03',
    directions: [
      {
        title: 'Morning, from Franconia-Springfield',
        paragraphs: [
          'Drivers: pick up two or more riders at Franconia-Springfield Metro KnR. Switch your EZ-Pass Flex to HOV and drive for free on the Express Lanes. Proceed to Franconia-Springfield Pkwy to get on the HOV lanes. Drop riders off at L’Enfant, 14th or 18th Street, or an agreed location.',
          'Riders: line up at Franconia-Springfield Metro KnR and get dropped off at a metro station to continue your commute via metro.',
        ],
        places: [{ name: 'Franconia-Springfield Metro KnR', mapUrl: 'https://goo.gl/maps/TA9BRM7MuHJC4V5R7' }],
      },
      { title: 'Afternoon, to Franconia-Springfield', paragraphs: [RETURN_INTRO], places: RETURN_PLACES },
    ],
  },
  'van-dorn-st': {
    lastUpdated: '2019-12-03',
    directions: [
      {
        title: 'Morning, from Van Dorn St',
        paragraphs: [
          'Drivers: pick up two or more riders at Van Dorn Metro PnR. Switch your EZ-Pass Flex to HOV and drive for free on the Express Lanes. Proceed to I-495 W. Take the I-395 N HOV lanes to Washington DC. Drop riders off at L’Enfant, 14th or 18th Street, or an agreed location.',
          'Riders: line up at Van Dorn Metro PnR and get dropped off at a metro station to continue your commute via metro.',
        ],
        places: [{ name: 'Van Dorn Metro PnR', mapUrl: 'https://goo.gl/maps/RVhBTcxphcoKc6oN8' }],
      },
      {
        title: 'Afternoon, to Van Dorn St',
        paragraphs: [RETURN_INTRO, 'Drivers: get on the HOV lanes and exit at Seminary Road to head to Van Dorn Metro.'],
        places: RETURN_PLACES,
      },
    ],
  },
  'landmark-mall': {
    lastUpdated: '2019-12-03',
    directions: [
      {
        title: 'Morning, from Landmark Mall',
        paragraphs: [
          'Drivers: pick up riders at the bus stop near Suntrust Bank. Proceed to Seminary Road, to the I-395 HOV lanes. Drop riders off at L’Enfant, 14th or 18th Street, or an agreed location.',
          'Riders: line up at the bus stop near Suntrust Bank and get dropped off at a metro station to continue your commute via metro.',
        ],
        places: [
          {
            name: 'Bus stop near Suntrust Bank',
            address: '5701B Duke St, Alexandria, VA 22304',
            mapUrl: 'https://goo.gl/maps/Gac1ufdFFhRzj4KQ6',
          },
        ],
      },
      { title: 'Afternoon, to Landmark Mall', paragraphs: [RETURN_INTRO], places: RETURN_PLACES },
    ],
  },
  'springfield-town-center': {
    lastUpdated: '2019-12-03',
    directions: [
      {
        title: 'From the Frontier Garage to the I-95 Express Lanes',
        places: [
          {
            name: 'Frontier Garage',
            address: '6724 Spring Mall Drive, Springfield, VA 22150',
            mapUrl: 'https://goo.gl/maps/7QqFsdjLGbMJ3F4N9',
          },
        ],
        steps: [
          'Pick up slugs at the Frontier Garage',
          'Exit the parking lot, head southwest',
          'Turn left toward Spring Mall Dr',
          'Turn right onto Frontier Dr',
          'Turn right onto the VA-289 W ramp',
          'Merge onto VA-289/Franconia-Springfield Pkwy',
          'Turn right onto the I-95 N Express Lanes ramp',
        ],
      },
    ],
  },
  '14th-st-and-constitution-ave': {
    lastUpdated: '2020-02-01',
    notes: [
      'Parking issues: text DC311 (32311). More at https://ouc.dc.gov/page/text-dc311-makes-311-easy. They are also very responsive on Twitter: https://twitter.com/311DCgov',
    ],
  },
  '15th-st-and-new-york-ave': {
    lastUpdated: '2019-12-03',
    areas: [
      { name: 'I-95 lines', lines: ['Horner Rd', 'Potomac Mills', 'Old Hechingers', 'Tacketts Mill', 'Telegraph Rd'] },
      {
        name: 'I-66 lines',
        lines: ['Vienna Metro South KnR', 'Fairfax Govt', 'Stringfellow PnR', 'Herndon-Monroe PnR', 'Cushing Road'],
      },
    ],
    notes: ['All I-66 riders share the same line. Check for destinations before getting in a car.'],
  },
  '19th-st-and-f-st': {
    lastUpdated: '2019-12-03',
    directions: [
      {
        title: 'Where the line forms',
        places: [{ name: 'The George Washington University – Mitchell Hall', mapUrl: 'https://goo.gl/maps/pcxWsRbptiv' }],
      },
    ],
  },
  'bobs-old-keene-mill-rd': {
    lastUpdated: '2021-05-15',
    directions: [
      {
        title: 'History',
        paragraphs: [
          'Bob’s is one of the oldest slugging lots, believed to have run since 1975 to the Pentagon. It has easy access to the I-95/I-395 HOV lanes. The lot has gone by many names: Old Keene Mill, Springfield Plaza, Springfield Mall, Long John Silver’s and Chi Chi’s. There is a steady flow of drivers and riders, so it moves commuters quickly.',
        ],
      },
    ],
  },
  'navy-yard': {
    lastUpdated: '2020-03-17',
    directions: [
      { title: 'Where slugs line up', places: [{ name: '300 M Street SE, Washington DC 20003', mapUrl: 'http://goo.gl/uz95EL' }] },
    ],
  },
  'potomac-mills': {
    lastUpdated: '2019-12-03',
    notes: ['The old picture marked the line on Potomac Mills Circle, beside the bus stop near the Costco gas station.'],
  },
  'route-123': {
    lastUpdated: '2019-12-03',
    notes: ['Rides are available from 6:00 AM to 9:40 AM. The peak is 6:20 AM to 8:15 AM.'],
  },
  'route-17': {
    lastUpdated: '2019-12-03',
    notes: ['The old picture marked the line at the lot’s entrance from Warrenton Rd.'],
  },
  'route-208': {
    lastUpdated: '2019-12-03',
    notes: ['The old picture marked the line at the north end of the lot.'],
  },
  'route-610-mine-rd': {
    lastUpdated: '2019-12-03',
    notes: ['The old picture marked the line at the entrance to the lot from Mine Rd.'],
  },
  'telegraph-rd': {
    lastUpdated: '2019-12-03',
    notes: [
      'There are no separate afternoon lines for Telegraph Rd. Riders line up with Horner Rd, and some drivers drop riders at Telegraph Rd on request.',
    ],
  },
}

export const SPOT_LINE_GUIDE_SLUGS = Object.keys(GUIDES)

export function spotLineGuide(slug: string): SpotLineGuide | undefined {
  const key = slug.trim().toLowerCase()
  return Object.hasOwn(GUIDES, key) ? GUIDES[key] : undefined
}
