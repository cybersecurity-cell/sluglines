import { OUTBOUND_LINK } from '@/components/TextWithLinks'
import { formatIsoDate } from '@/lib/format-iso-date'
import { spotUpdate } from '@/lib/domain/spot-updates'

/** What current sources say about the spot, above everything the old page said (D-148). */
export default function SpotUpdates({ slug }: { slug: string }) {
  const update = spotUpdate(slug)
  if (!update) return null

  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 md:pt-16">
      <div className="max-w-3xl rounded-lg border-2 border-[#0B5A3C] p-5 md:p-6">
        <h2 className="h-display text-2xl text-[#17202A] md:text-3xl">Latest we could find</h2>
        <ul className="mt-4 space-y-4 text-slate-700">
          {update.items.map(({ text, source }) => (
            <li key={text}>
              <p>{text}</p>
              {source && (
                <p className="text-sm text-slate-600">
                  Source:{' '}
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className={OUTBOUND_LINK}>
                    {source.label}
                  </a>
                  {source.dated && `, ${source.dated}`}
                </p>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-slate-600">
          We read these sources on {formatIsoDate(update.checkedAt)} and have not visited the spot. Follow posted signs where
          they differ.
        </p>
      </div>
    </section>
  )
}
