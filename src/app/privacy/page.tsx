import { notFound } from 'next/navigation'
import { Section, TEXT_LINK } from '@/components/PageParts'
import { CONTACT_EMAIL } from '@/lib/contact'
import { PRIVACY_EFFECTIVE_DATE, PRIVACY_PUBLISHED, PRIVACY_SECTIONS, PRIVACY_SUMMARY } from '@/lib/privacy-policy'

export const metadata = {
  title: 'Privacy - Sluglines',
  description: 'What Sluglines collects, who can see it, how long we keep it, and how to have it deleted.',
}

/** `/privacy` (issue #144, D-149). The words, and the switch that publishes them, are in `src/lib/privacy-policy.ts`. */
export default function PrivacyPage() {
  if (!PRIVACY_PUBLISHED && process.env.VERCEL_ENV === 'production') notFound()

  return (
    <div className="bg-white text-[#17202A]">
      <section className="bg-[#0B5A3C] text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
          <h1 className="h-display text-4xl md:text-6xl">Privacy</h1>
          <p className="mt-4 max-w-2xl text-lg">
            What we know about you, and who can see it.
            {PRIVACY_EFFECTIVE_DATE && ` In effect from ${PRIVACY_EFFECTIVE_DATE}.`}
          </p>
        </div>
      </section>

      <Section>
        <div className="max-w-4xl">
          {!PRIVACY_PUBLISHED && (
            <p role="note" className="mb-10 rounded-lg bg-[#F7D417] p-4 text-lg font-bold">
              Draft. These words are not approved yet, and this page is not on the live site.
            </p>
          )}
          <ul className="mb-12 list-disc space-y-2 pl-5 text-lg">
            {PRIVACY_SUMMARY.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {PRIVACY_SECTIONS.map((section) => (
            <section key={section.id} id={section.id} className="mb-12 scroll-mt-20">
              <h2 className="h-display text-2xl md:text-3xl">{section.title}</h2>
              {section.intro && <p className="mt-3 text-lg">{section.intro}</p>}
              <dl className="mt-4 divide-y divide-stone-300 border-y border-stone-300">
                {section.entries.map((entry) => (
                  <div key={entry.term} className="py-4 text-lg md:grid md:grid-cols-3 md:gap-6">
                    <dt className="font-bold">{entry.term}</dt>
                    <dd className="mt-1 md:col-span-2 md:mt-0">{entry.detail}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          <h2 className="h-display text-2xl md:text-3xl">Questions</h2>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className={`${TEXT_LINK} mt-3 inline-flex min-h-[44px] items-center text-lg break-all`}
          >
            Email {CONTACT_EMAIL}
          </a>
        </div>
      </Section>
    </div>
  )
}
