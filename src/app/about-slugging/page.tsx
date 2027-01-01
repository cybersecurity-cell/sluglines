import Link from 'next/link'
import { GREEN_BUTTON, NextStepBand, Photo, PhotoHero, Section, TEXT_LINK, YELLOW_BUTTON } from '@/components/PageParts'
import { buildLegacyMetadata, getLegacyPageByPath } from '@/lib/legacy-content'

const archived = getLegacyPageByPath('/about-slugging/')

export const metadata = archived ? buildLegacyMetadata(archived) : { title: 'About Slugging - Sluglines' }

const SIGN = {
  src: '/images/design/gainesville-pentagon-slugs-sign.jpg',
  alt: 'A blue Pentagon Slugs sign on a covered waiting area at a commuter lot in Gainesville',
  width: 1400,
  height: 1050,
}

const LINE_MAP = {
  src: '/images/design/slug-line-map-2020.jpg',
  alt: 'Sluglines map of morning and afternoon slug pickup spots along I-66, I-395 and I-95',
  width: 1368,
  height: 1671,
}

const HISTORY = [
  {
    year: '1970s',
    title: 'Gas prices soar',
    text: 'The Arab oil embargo brings lower speed limits, more efficient cars and a push to save fuel.',
  },
  {
    year: '1975',
    title: 'Slugging begins',
    text: 'The first HOV lanes open on I-395, the Shirley Highway. Drivers who need riders find them at bus stops.',
  },
  {
    year: '2014',
    title: 'I-95 Express Lanes',
    text: 'Drivers can pay a toll to use the lanes alone, or carry three people and pay nothing.',
  },
  {
    year: '2019',
    title: 'I-395 Express Lanes',
    text: 'The lanes now run eight more miles, toward the Pentagon and Washington, DC.',
  },
]

export default function AboutSluggingPage() {
  return (
    <div className="bg-white text-[#17202A]">
      <PhotoHero
        title="About slugging"
        text="Drivers pick up riders headed the same way. The riders travel free, and the full car gets the driver onto the express lanes without a toll."
        picture={SIGN}
        position="object-[50%_40%]"
      >
        <Link href="/spots" className={YELLOW_BUTTON}>
          Find a pickup spot
        </Link>
      </PhotoHero>

      <Section>
        <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:gap-16">
          <div className="max-w-2xl">
            <h2 className="h-display text-3xl md:text-4xl">Where the name comes from</h2>
            <p className="mt-5 text-lg">
              Bus drivers used to watch for slugs, the fake tokens people tried to pass off as real fare.
            </p>
            <p className="mt-4 text-lg">
              Then drivers began stopping at bus stops to fill their cars. The people waiting there for a free ride,
              not a bus, got the same name.
            </p>
          </div>
          <BusToken />
        </div>
      </Section>

      <Section pale>
        <h2 className="h-display text-3xl md:text-4xl">How it grew</h2>
        <ol className="mt-8 grid gap-x-8 md:grid-cols-2 md:gap-y-10 lg:grid-cols-4">
          {HISTORY.map((step) => (
            <li
              key={step.year}
              className="grid grid-cols-[4.75rem_minmax(0,1fr)] gap-x-4 border-t-2 border-[#0B5A3C] py-5 md:block md:border-t-[6px] md:pb-0"
            >
              <span className="h-display text-2xl text-[#0B5A3C] md:text-4xl">{step.year}</span>
              <div>
                <h3 className="h-display text-xl md:mt-2 md:text-2xl">{step.title}</h3>
                <p className="mt-2 text-slate-700">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section>
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
          <div>
            <h2 className="h-display text-3xl md:text-4xl">Where the lines run</h2>
            <p className="mt-5 text-lg">
              Slug lines follow I-95, I-395 and I-66. Red stops are morning pickups in Virginia. Yellow stops are
              afternoon pickups on the way home.
            </p>
            <p className="mt-4 text-lg">
              In 2020, Sluglines put the number of commuters who slug along I-95 at about 10,000.
            </p>
            <Link href="/spots" className={`mt-7 ${GREEN_BUTTON}`}>
              See every pickup spot
            </Link>
            <p className="mt-6 text-slate-700">
              Map from January 2020. Some lines have moved or stopped since.{' '}
              <a href="/wp-content/uploads/2020/01/Slug-Pickup-Locations.jpg" className={TEXT_LINK}>
                Open the full map
              </a>
            </p>
          </div>
          <Photo
            picture={LINE_MAP}
            sizes="(min-width: 1152px) 660px, (min-width: 1024px) 60vw, 100vw"
            className="h-auto w-full rounded-lg border border-stone-200"
          />
        </div>
      </Section>

      <NextStepBand
        title="First time slugging?"
        text="Read the rules before your first ride."
        href="/slugging-rules-and-etiquette"
        linkText="Read the rules"
      />
    </div>
  )
}

/** The kind of token a "slug" was a fake of. */
function BusToken() {
  return (
    <svg
      role="img"
      aria-label="Drawing of a brass bus token with a square hole"
      viewBox="0 0 200 200"
      className="mx-auto h-48 w-48 md:h-64 md:w-64"
    >
      <path fillRule="evenodd" fill="#C79A2B" d="M100 4a96 96 0 1 0 0 192a96 96 0 0 0 0-192zM78 78h44v44h-44z" />
      <circle cx="100" cy="100" r="84" fill="none" stroke="#8A6512" strokeWidth="3" />
      <rect x="72" y="72" width="56" height="56" fill="none" stroke="#8A6512" strokeWidth="3" />
      <path id="token-top" d="M34 100a66 66 0 0 1 132 0" fill="none" />
      <path id="token-bottom" d="M22 100a78 78 0 0 0 156 0" fill="none" />
      <g className="h-display" fill="#4A3505" fontSize="19" letterSpacing="2" textAnchor="middle">
        <text>
          <textPath href="#token-top" startOffset="50%">
            BUS TOKEN
          </textPath>
        </text>
        <text>
          <textPath href="#token-bottom" startOffset="50%">
            GOOD FOR ONE FARE
          </textPath>
        </text>
      </g>
    </svg>
  )
}
