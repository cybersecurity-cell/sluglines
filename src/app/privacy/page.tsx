import {
  PRIVACY_CONTACT_EMAIL,
  PRIVACY_EFFECTIVE_DATE,
  PRIVACY_SECTIONS,
  PRIVACY_SUMMARY,
} from '@/lib/privacy-policy'

export const metadata = {
  title: 'Privacy - Sluglines',
  description: 'What Sluglines collects, who can see it, how long we keep it, and how to have it deleted.',
}

/** `/privacy` (issue #144). The words live in `src/lib/privacy-policy.ts`. */
export default function PrivacyPage() {
  return (
    <div className="bg-white text-[#17202A]">
      <section className="border-b border-stone-200 bg-[#FAFAF8]">
        <div className="mx-auto max-w-3xl px-4 py-12">
          <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#2E7D46]">Privacy</p>
          <h1 className="h-display text-4xl text-[#17202A] md:text-5xl">What we know about you, and who can see it</h1>
          {PRIVACY_EFFECTIVE_DATE === null ? (
            <p role="note" className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              Draft. This wording isn’t approved yet and has no effective date.
            </p>
          ) : (
            <p className="mt-4 text-sm text-slate-600">In effect from {PRIVACY_EFFECTIVE_DATE}</p>
          )}
          <ul className="mt-6 list-disc space-y-2 pl-5 text-base leading-7 text-slate-700">
            {PRIVACY_SUMMARY.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 py-10">
        {PRIVACY_SECTIONS.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="mb-12 scroll-mt-20">
            <h2 id={`${section.id}-title`} className="h-display text-2xl text-[#17202A]">
              {section.title}
            </h2>
            {section.intro && <p className="mt-2 text-base leading-7 text-slate-700">{section.intro}</p>}
            <dl className="mt-4 divide-y divide-stone-200 border-y border-stone-200">
              {section.entries.map((entry) => (
                <div key={entry.term} className="py-4 md:grid md:grid-cols-3 md:gap-6">
                  <dt className="font-semibold text-[#17202A]">{entry.term}</dt>
                  <dd className="mt-1 text-base leading-7 text-slate-700 md:col-span-2 md:mt-0">{entry.detail}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}

        <a
          href={`mailto:${PRIVACY_CONTACT_EMAIL}`}
          className="inline-flex min-h-[44px] items-center rounded-lg bg-[#2E7D46] px-4 py-3 text-sm font-bold text-white hover:bg-[#245F37]"
        >
          Email {PRIVACY_CONTACT_EMAIL}
        </a>
      </div>
    </div>
  )
}
