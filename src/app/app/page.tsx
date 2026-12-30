import Link from 'next/link'
import { Photo, Section, TEXT_LINK, YELLOW_BUTTON } from '@/components/PageParts'
import { buildLegacyMetadata, getLegacyPageByPath } from '@/lib/legacy-content'

const archived = getLegacyPageByPath('/app/')

/** The archived description says the app can be downloaded, which is no longer true. */
const DESCRIPTION =
  'The Sluglines iPhone and Android apps have retired. Check in and find a ride on this website, in any browser.'

export const metadata = archived
  ? {
      ...buildLegacyMetadata(archived),
      description: DESCRIPTION,
      openGraph: { ...buildLegacyMetadata(archived).openGraph, description: DESCRIPTION },
      twitter: { ...buildLegacyMetadata(archived).twitter, description: DESCRIPTION },
    }
  : { title: 'App - Sluglines', description: DESCRIPTION }

const OLD_APP = {
  src: '/images/android-605x1024.png',
  alt: 'The old Sluglines app on a phone, with a large Tap to check in button',
  width: 605,
  height: 1024,
}

const JOBS = [
  {
    title: 'See who is waiting',
    then: 'the number of riders and drivers at a line before you got there.',
    now: 'the counts are on each pickup spot page.',
    href: '/spots',
    linkText: 'Choose a pickup spot',
  },
  {
    title: 'Check in',
    then: 'one tap when you reached the slug line.',
    now: 'use Check in on your spot page after you sign in.',
    href: '/login',
    linkText: 'Sign in',
  },
  {
    title: 'Update the count',
    then: 'tell others how many riders and drivers were waiting.',
    now: 'every check-in is counted, so nobody has to type a number.',
    href: '/how-it-works',
    linkText: 'How slugging works',
  },
]

/** The headlines and links of the archived page. Its press pictures are gone (D-130). */
const PRESS = [
  {
    title: 'New slugline offers rides from the Franconia-Springfield Metro station to L’Enfant Plaza',
    outlet: 'The Washington Post',
    date: 'July 5, 2016',
    href: 'https://www.washingtonpost.com/news/dr-gridlock/wp/2016/07/05/new-slugline-offers-rides-from-the-franconia-springfield-metro-station-to-lenfant-plaza',
  },
  {
    title: 'Metro’s SafeTrack Surge #3 has begun. Here’s how you can avoid it.',
    outlet: 'The Washington Post',
    date: 'July 5, 2016',
    href: 'https://www.washingtonpost.com/news/dr-gridlock/wp/2016/07/05/metros-safetrack-surge-3-starts-tonight-heres-how-you-can-avoid-it',
  },
  {
    title: 'New Slug Line Kicks Off in Vienna',
    outlet: 'NBC Washington',
    date: 'June 8, 2016',
    href: 'https://www.nbcwashington.com/traffic/transit/New-Slug-Line-Kicks-Off-in-Vienna_Washington-DC-382296401.html',
  },
  {
    title: 'Riders Prepare for First Weekday Commute Under Metro’s SafeTrack',
    outlet: 'NBC Washington',
    date: 'June 5, 2016',
    href: 'https://www.nbcwashington.com/news/local/First-Major-Commute-Under-Metro_s-Safetrack_Washington-DC-381927421.html',
  },
  {
    title: '‘Slugging’ an Alternative to Metro During SafeTrack',
    outlet: 'Patch',
    date: 'June 5, 2016',
    href: 'https://patch.com/virginia/vienna/slug-lines-alternative-metro-during-safetrack-0',
  },
  {
    title: 'Effort Begins to Create New Slug Lines in Northern Virginia',
    outlet: 'Press',
    date: 'June 4, 2016',
    href: 'https://goo.gl/OWKNwG',
  },
  {
    title: 'Looking for an alternative to SafeTrack? Try the ‘original ridesharing’ system: Slugging.',
    outlet: 'Press',
    date: 'May 28, 2016',
    href: 'https://goo.gl/jhh7fI',
  },
  {
    title: 'Looking to slug? There’s an app for that',
    outlet: 'WTOP',
    date: 'May 15, 2016',
    href: 'https://wtop.com/dc/2016/05/looking-carpooling-slugging-theres-app/',
  },
  {
    title: 'Slugging, D.C.’s original ride-sharing system, has its own app',
    outlet: 'Mobility Lab',
    date: 'April 27, 2016',
    href: 'https://mobilitylab.org/2016/04/27/sluglining-ride-sharing-app/',
  },
]

export default function AppPage() {
  return (
    <div className="bg-white text-[#17202A]">
      <section className="overflow-hidden bg-[#0B5A3C] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-7 px-4 pt-9 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-12 md:pt-0">
          <div className="md:py-14">
            <h1 className="h-display text-4xl lg:text-6xl">The app has retired. This site does its job.</h1>
            <p className="mt-5 max-w-lg text-lg">
              The old iPhone and Android apps are no longer available. Check in and find a ride here, in any browser,
              with nothing to install.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/spots" className={YELLOW_BUTTON}>
                Find your spot
              </Link>
              <Link
                href="/board"
                className="h-display inline-flex min-h-[52px] items-center justify-center rounded-lg border-2 border-white px-6 pt-1 text-base text-white hover:bg-[#084530]"
              >
                Open the ride board
              </Link>
            </div>
          </div>
          <div className="flex h-[300px] items-start justify-center overflow-hidden md:h-[520px] md:pt-12">
            <Photo picture={OLD_APP} sizes="(min-width: 768px) 360px, 250px" className="h-auto w-[250px] md:w-[360px]" priority />
          </div>
        </div>
      </section>

      <Section pale>
        <h2 className="h-display text-3xl md:text-4xl">What the app did, and where it is now</h2>
        <ul className="mt-8 grid gap-4 md:grid-cols-3 md:gap-7">
          {JOBS.map((job) => (
            <li key={job.title} className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-white p-5 md:p-7">
              <h3 className="h-display text-2xl">{job.title}</h3>
              <p className="text-slate-700">
                <strong className="text-[#17202A]">In the app:</strong> {job.then}
              </p>
              <p className="text-slate-700">
                <strong className="text-[#17202A]">Now:</strong> {job.now}
              </p>
              <Link href={job.href} className={`mt-auto inline-flex min-h-[44px] items-center text-lg ${TEXT_LINK}`}>
                {job.linkText}
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section>
        <h2 className="h-display text-3xl md:text-4xl">In the news, 2016</h2>
        <ul className="mt-8 border-t border-stone-300">
          {PRESS.map((story) => (
            <li key={story.href} className="border-b border-stone-300">
              <a
                href={story.href}
                className="group grid gap-1 py-4 md:grid-cols-[12rem_minmax(0,1fr)_8rem] md:items-baseline md:gap-8"
              >
                <span className="h-display text-base text-[#0B5A3C]">{story.outlet}</span>
                <span className="text-lg font-semibold group-hover:underline">{story.title}</span>
                <span className="text-slate-600 md:text-right">{story.date}</span>
              </a>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  )
}
