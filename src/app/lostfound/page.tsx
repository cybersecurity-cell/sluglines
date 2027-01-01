import Link from 'next/link'
import type { ReactNode } from 'react'
import { Photo, PhotoHero, Section, TEXT_LINK, YELLOW_BUTTON } from '@/components/PageParts'

export const metadata = {
  title: 'Lost & Found - Sluglines',
  description:
    'Left something in a slug line carpool, or found something in your car? How to get it back to its owner.',
}

const FACEBOOK = 'https://facebook.com/sluglines'

const KEYS = {
  src: '/images/design/lost-keys.jpg',
  alt: 'A set of house and car keys left behind in a slug line car',
  width: 1400,
  height: 1050,
}

const SHELTER = {
  src: '/images/design/gainesville-slug-shelter.jpg',
  alt: 'Covered slug pickup shelters at a commuter lot',
  width: 1024,
  height: 768,
}

const FACEBOOK_LINK = (
  <a href={FACEBOOK} className={TEXT_LINK}>
    Sluglines Facebook page
  </a>
)

const LOST_STEPS = [
  <>Post on the {FACEBOOK_LINK}.</>,
  <>
    Post in your line’s own group too. The link is on{' '}
    <Link href="/spots" className={TEXT_LINK}>
      your pickup spot page
    </Link>
    .
  </>,
  'Say which line you took, the day and time, and what kind of car it was.',
  'Keep one detail to yourself, so you can check that the finder has the right item.',
]

const FOUND_STEPS = [
  'Check the back seat and the floor after each ride.',
  <>Post on the {FACEBOOK_LINK} with the line, the day and the time.</>,
  'Leave out one detail and ask the owner to describe it.',
  'Leave a note at the lot where you picked the rider up.',
]

/**
 * `/lostfound` — the landing target of the legacy forum 301s.
 *
 * M5 owns the board (rev. 5.3 §8 M5). Its schema and write path
 * (`0016_lostfound_schema.sql`, `0017_lostfound_functions.sql`) are both
 * `APPLIED: production`, but no UI reads or writes them, so the last section
 * says that nobody can post here yet. Until then the page gives the two things
 * that do work: the Facebook page and the line's own group.
 *
 * L&F was the last legacy board in use: 116 topics, the newest five months old
 * on 2026-12-28. None of it is migrated into the new schema.
 */
export default function LostFoundPage() {
  return (
    <div className="bg-white text-[#17202A]">
      <PhotoHero
        title="Lost and found"
        text="Left something in a carpool, or found something in your car? Here is how to get it back to its owner."
        picture={KEYS}
        position="object-center"
      >
        <a href={FACEBOOK} className={YELLOW_BUTTON}>
          Post on Facebook
        </a>
      </PhotoHero>

      <Section pale>
        <h2 className="h-display text-3xl md:text-4xl">What to do now</h2>
        <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:gap-8">
          <StepCard title="I lost something" color="bg-[#0B5A3C]" steps={LOST_STEPS} />
          <StepCard title="I found something" color="bg-[#2C5282]" steps={FOUND_STEPS} />
        </div>
      </Section>

      <Section>
        <div className="grid items-center gap-7 lg:grid-cols-2 lg:gap-16">
          <Photo
            picture={SHELTER}
            sizes="(min-width: 1152px) 530px, (min-width: 1024px) 50vw, 100vw"
            className="h-56 w-full rounded-lg object-cover lg:h-80"
          />
          <div>
            <h2 className="h-display text-3xl md:text-4xl">Keys on the back seat</h2>
            <p className="mt-4 text-lg">
              In 2018 a driver’s children spotted a set of keys on the back seat. She sent us a message, we shared it,
              and she left a note at the lot where she had picked the rider up.
            </p>
            <Link
              href="/how-commuters-lookout-for-each-other"
              className={`mt-3 inline-flex min-h-[44px] items-center text-lg ${TEXT_LINK}`}
            >
              Read the story
            </Link>
          </div>
        </div>
      </Section>

      <section className="bg-[#F7D417]">
        <div className="mx-auto max-w-6xl px-4 py-10 md:py-12">
          <h2 className="h-display text-3xl md:text-4xl">The board on this site</h2>
          <p className="mt-3 max-w-3xl text-lg">
            You cannot post here yet. The old forum has closed and its topics were not moved. When the new board opens,
            anyone will be able to read it, and you will sign in to report or claim an item.
          </p>
        </div>
      </section>
    </div>
  )
}

function StepCard({ title, color, steps }: { title: string; color: string; steps: ReactNode[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
      <h3 className={`h-display px-5 pb-3 pt-4 text-2xl text-white md:px-7 md:pt-5 md:text-3xl ${color}`}>{title}</h3>
      <ol className="divide-y divide-stone-200 px-5 py-2 md:px-7">
        {steps.map((step, index) => (
          <li key={index} className="flex items-center gap-4 py-4 text-lg">
            <span
              aria-hidden
              className="h-display flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F7D417] pt-1 text-2xl"
            >
              {index + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
