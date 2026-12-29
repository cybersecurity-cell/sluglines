import Link from 'next/link'
import {
  ArrowRight,
  Car,
  MapPin,
  Users,
} from 'lucide-react'

import { optimizedImageProps } from '@/lib/image-props'

export const metadata = {
  title: 'How It Works - Sluglines',
  description: 'Learn how slugging works for Northern Virginia HOV-3 carpooling.',
}

/**
 * The old page's three round photographs. They were hotlinked from the legacy
 * WordPress host, then removed (#35, D-48), and are now served from this app;
 * the owner confirmed their use on 2026-12-29 (D-141). Never link them from
 * `sluglines.com/wp-content` again: those URLs stop at the DNS cutover (#25).
 */
const visualSteps = [
  {
    title: 'Line up',
    caption: 'Riders line up at known pickup spots.',
    src: '/images/design/stafford-lot-sign.jpg',
    alt: 'A green Pentagon - NOVA sign in a Stafford commuter lot',
  },
  {
    title: 'Match destination',
    caption: 'Drivers call out or display their destination.',
    src: '/images/design/driver-calling-destination.jpg',
    alt: 'A driver beside a car, calling a destination to riders',
  },
  {
    title: 'Ride together',
    caption: 'Riders heading that way get in and everyone saves time.',
    src: '/images/design/carpool-ride.jpg',
    alt: 'A driver and two riders in a car',
  },
]

const processSteps = [
  {
    step: '01',
    icon: MapPin,
    title: 'Go to a Slug Line Spot',
    desc: 'Head to one of the designated pickup locations across Northern Virginia. Riders form a line and wait quietly.',
  },
  {
    step: '02',
    icon: Car,
    title: 'Driver Announces Destination',
    desc: 'A driver pulls up and announces their destination, either with a sign or by calling it out. Riders at the front of the line for that destination get in.',
  },
  {
    step: '03',
    icon: Users,
    title: 'Fill the HOV-3 Requirement',
    desc: 'The driver picks up 2 riders to qualify for HOV-3 status. All three now have access to the express lanes.',
  },
  {
    step: '04',
    icon: ArrowRight,
    title: 'Drop Off at Destination',
    desc: 'Driver drops riders at the agreed-upon location. No money exchanged, ever. Everyone saves time.',
  },
]

/*
 * Two of these answers stated things this repo has no source for.
 *
 * "Slugging has operated in Northern Virginia since the 1970s with an excellent
 * safety record." The date is sourced — the legacy About Slugging page puts the
 * start at 1975, with the first I-395 HOV lanes — but nothing in this repo
 * measures a safety record, and this is the page a first-time rider reads before
 * getting into a stranger's car. An unverifiable reassurance about physical
 * safety is the one place §10's honesty rule matters most, so the answer now
 * says what the arrangement actually is, which is also what /slugging-rules
 * already tells people.
 *
 * "Morning ... 6 AM to 9 AM ... Afternoon ... 4 PM to 7 PM." Neither matched the
 * canonical peak windows (05:30–09:30 and 15:00–19:00 ET, rev. 6 §12), which is
 * the denominator every corridor count on this site is bucketed into, and which
 * SiteHero, CorridorStatusStrip, FastBoard and SpotLiveCounts all print as
 * 5:30–9:30. This page was the only surface disagreeing with the other four.
 */
const faqs = [
  {
    q: 'Is slugging safe?',
    a: 'Slugging has run in Northern Virginia since 1975, when the first HOV lanes opened on I-395. It is informal and self-governed: nobody screens drivers or riders, and both are free to pass on any ride they are not comfortable with.',
  },
  {
    q: 'Do I need to register or pay?',
    a: 'No. Slugging is completely free and informal. No money is ever exchanged between drivers and riders.',
  },
  {
    q: 'What are the peak hours?',
    a: 'Weekdays, 5:30–9:30 in the morning from the suburbs toward DC, and 3:00–7:00 in the afternoon from DC back out.',
  },
  {
    q: 'Can I request a specific route?',
    a: 'Riders take the first car heading to their destination. Drivers call the destination, and the line moves in order.',
  },
]

export default function HowItWorksPage() {
  return (
    <div className="bg-white text-[#17202A]">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <section className="mb-12 max-w-4xl">
          <p className="section-label mb-3">The process</p>
          <h1 className="h-display mb-4 text-4xl text-[#17202A] md:text-5xl">How Slugging Works</h1>
          <p className="text-lg leading-8 text-slate-600">
            Slugging is Northern Virginia&apos;s unofficial carpool system. Drivers get the riders they need for HOV-3,
            and riders get a free commute to a shared destination.
          </p>
        </section>

        <section className="mb-14 rounded-lg border border-stone-200 bg-[#FAFAF8] px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto mb-8 max-w-3xl text-center">
            <p className="section-label mb-3">What is slugging?</p>
            <h2 className="h-display text-3xl text-[#17202A]">A simple three-part exchange</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Riders get a free trip, and the driver gets enough people to use the express lanes.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {visualSteps.map((item) => (
              <article key={item.title} className="text-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- props from getImageProps; see lib/image-props */}
                <img
                  {...optimizedImageProps({ src: item.src, alt: item.alt, width: 280, height: 280 })}
                  alt={item.alt}
                  className="mx-auto aspect-square w-[250px] rounded-full object-cover lg:w-[280px]"
                />
                <h3 className="h-display mt-5 text-lg text-[#17202A]">{item.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-600">{item.caption}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mb-14 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {processSteps.map((item) => {
            const Icon = item.icon

            return (
              <article key={item.step} className="rounded-lg border border-stone-200 bg-white p-5">
                <div className="flex gap-4">
                  <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-[#EAF2ED] text-[#0B5A3C]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="mb-1 text-xs font-semibold text-[#0B5A3C]">{item.step}</div>
                    <h3 className="h-display mb-2 text-lg text-[#17202A]">{item.title}</h3>
                    <p className="text-sm leading-7 text-slate-600">{item.desc}</p>
                  </div>
                </div>
              </article>
            )
          })}
        </section>

        <section className="mb-14">
          <h2 className="h-display mb-6 text-2xl text-[#17202A]">Common Questions</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {faqs.map((faq) => (
              <article key={faq.q} className="rounded-lg border border-stone-200 bg-white p-5">
                <h3 className="mb-2 font-semibold text-[#17202A]">{faq.q}</h3>
                <p className="text-sm leading-7 text-slate-600">{faq.a}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-stone-200 bg-[#FAFAF8] p-8 text-center">
          <h2 className="h-display mb-3 text-2xl text-[#17202A]">Ready to try it?</h2>
          <p className="mb-6 text-sm text-slate-600">Find your nearest pickup spot and see what the directory knows.</p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/spots" className="btn-primary text-sm">View Slug Spots</Link>
            <Link href="/slugging-rules" className="btn-secondary text-sm">Read the Rules</Link>
          </div>
        </section>
      </div>
    </div>
  )
}
