import { notFound } from 'next/navigation'
import { Section, TEXT_LINK } from '@/components/PageParts'
import { CONTACT_EMAIL } from '@/lib/contact'
import { TERMS_EFFECTIVE_DATE, TERMS_PUBLISHED, TERMS_SECTIONS } from '@/lib/terms'

export const metadata = {
  title: 'Terms of use - Sluglines',
  description: 'The rules for using Sluglines, and what drivers and riders are responsible for.',
}

/** `/terms` (D-147). The words, and the switch that publishes them, are in `src/lib/terms.ts`. */
export default function TermsPage() {
  if (!TERMS_PUBLISHED && process.env.VERCEL_ENV === 'production') notFound()

  return (
    <div className="bg-white text-[#17202A]">
      <section className="bg-[#0B5A3C] text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
          <h1 className="h-display text-4xl md:text-6xl">Terms of use</h1>
          <p className="mt-4 max-w-2xl text-lg">
            By using Sluglines, you agree to these terms.
            {TERMS_EFFECTIVE_DATE && ` In effect from ${TERMS_EFFECTIVE_DATE}.`}
          </p>
        </div>
      </section>

      <Section>
        <div className="max-w-3xl">
          {!TERMS_PUBLISHED && (
            <p role="note" className="mb-10 rounded-lg bg-[#F7D417] p-4 text-lg font-bold">
              Draft. These words are not approved yet, and this page is not on the live site.
            </p>
          )}
          {TERMS_SECTIONS.map((section) => (
            <section key={section.title} className="mb-10">
              <h2 className="h-display text-2xl md:text-3xl">{section.title}</h2>
              {section.text.map((paragraph) => (
                <p key={paragraph} className="mt-3 text-lg">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
          <h2 className="h-display text-2xl md:text-3xl">Questions</h2>
          <p className="mt-3 text-lg">
            Email{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className={`${TEXT_LINK} break-all`}>
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </div>
      </Section>
    </div>
  )
}
