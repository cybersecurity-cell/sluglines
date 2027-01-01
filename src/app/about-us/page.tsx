import { NextStepBand, Photo, PhotoHero, Section } from '@/components/PageParts'
import { CONTACT_EMAIL } from '@/lib/contact'
import { buildLegacyMetadata, getLegacyPageByPath } from '@/lib/legacy-content'

const archived = getLegacyPageByPath('/about-us/')

export const metadata = archived ? buildLegacyMetadata(archived) : { title: 'About Us - Sluglines' }

const LINE = {
  src: '/images/design/slug-line-vienna.jpg',
  alt: 'Riders waiting at a yellow Slug Pickup sign in Vienna as a car pulls up',
  width: 1024,
  height: 768,
}

const TRAFFIC = {
  src: '/images/design/i-395-traffic.jpg',
  alt: 'Heavy traffic on I-395 beside a Seminary Rd exit sign',
  width: 1024,
  height: 450,
}

const SIGNS = [
  {
    picture: {
      src: '/images/design/pentagon-slug-lane-sign.jpg',
      alt: 'A green Slug Lane Pickup Only sign beside the Pentagon',
      width: 696,
      height: 431,
    },
    position: 'object-center',
    title: 'The Pentagon',
    text: 'The first to put up slug pickup signs.',
  },
  {
    picture: {
      src: '/images/design/14th-and-new-york-slug-sign.jpg',
      alt: 'An orange Slug Pickup sign at 14th Street and New York Avenue',
      width: 1000,
      height: 750,
    },
    position: 'object-[60%_60%]',
    title: '14th St and New York Ave',
    text: 'DC installed these signs in 2011.',
  },
  {
    picture: {
      src: '/images/design/rosslyn-slug-signs.jpg',
      alt: 'Signs for the Fredericksburg and Stafford slug lines in Rosslyn',
      width: 1000,
      height: 750,
    },
    position: 'object-[45%_20%]',
    title: 'Rosslyn',
    text: 'Arlington followed, with signs for Prince William and Stafford.',
  },
]

const CONTACTS = [
  { label: 'Email', text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
  { label: 'Facebook', text: 'facebook.com/sluglines', href: 'https://facebook.com/sluglines' },
  { label: 'Twitter / X', text: '@sluglines', href: 'https://twitter.com/sluglines' },
  { label: 'YouTube', text: 'youtube.com/sluglines', href: 'https://www.youtube.com/sluglines' },
]

export default function AboutUsPage() {
  return (
    <div className="bg-white text-[#17202A]">
      <PhotoHero
        title="A site for commuters, by commuters"
        text="Sluglines helps drivers and riders find each other, so the lines move faster for everyone."
        picture={LINE}
        position="object-[50%_60%]"
      />

      <Section>
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="h-display text-3xl md:text-4xl">Why we started</h2>
            <p className="mt-5 text-lg">
              After nearly a decade of commuting, we were fed up with rising gas prices, tolls and slower traffic.
              “There must be something better than this,” we thought.
            </p>
            <p className="mt-4 text-lg">
              There was. Slugging gives riders a free trip and gives drivers the HOV lanes. But we could not find one
              place online where drivers and riders could connect beforehand and cut the wait.
            </p>
            <p className="mt-4 text-lg">
              So we built Sluglines, named for the long lines of commuters waiting at the pickup spots.
            </p>
          </div>
          <Photo
            picture={TRAFFIC}
            sizes="(min-width: 1152px) 530px, (min-width: 1024px) 50vw, 100vw"
            className="h-auto w-full rounded-lg"
          />
        </div>
      </Section>

      <Section pale>
        <h2 className="h-display text-3xl md:text-4xl">Signs make the lines work</h2>
        <p className="mt-3 max-w-3xl text-lg">
          A sign shows riders where to stand, and helps drivers stop there without getting a ticket. We have asked
          Virginia and DC for more of them.
        </p>
        <div className="mt-8 grid gap-7 md:grid-cols-3 md:gap-8">
          {SIGNS.map((sign) => (
            <figure key={sign.title}>
              <Photo
                picture={sign.picture}
                sizes="(min-width: 1152px) 360px, (min-width: 768px) 33vw, 100vw"
                className={`h-60 w-full rounded-lg object-cover ${sign.position}`}
              />
              <figcaption>
                <h3 className="h-display mt-4 text-xl md:text-2xl">{sign.title}</h3>
                <p className="mt-1 text-slate-700">{sign.text}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <Section>
        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
          <div>
            <h2 className="h-display text-3xl md:text-4xl">Talk to us</h2>
            <p className="mt-4 text-lg">
              Tell us how your commute could be better, or report a line that has moved.
            </p>
          </div>
          <ul className="border-t border-stone-300">
            {CONTACTS.map((contact) => (
              <li key={contact.label} className="border-b border-stone-300">
                <a
                  href={contact.href}
                  className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4 hover:bg-[#F2F5F2]"
                >
                  <span className="h-display text-xl">{contact.label}</span>
                  <span className="text-lg text-[#0B5A3C] underline underline-offset-4 [overflow-wrap:anywhere]">
                    {contact.text}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <NextStepBand
        title="Left something in a car?"
        text="Start with the lost and found page."
        href="/lostfound"
        linkText="Lost and found"
      />
    </div>
  )
}
