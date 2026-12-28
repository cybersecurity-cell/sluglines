import type { ReactNode } from 'react'
import type { GuidePlace, LineArea } from '@/lib/domain/spot-line-guide'
import { spotLineGuide } from '@/lib/domain/spot-line-guide'
import type { PublicLocation } from '@/lib/public-directory'

/**
 * Which lines leave this spot, which return to it, and how to use them.
 *
 * Both directions get their own heading. They used to share one "Known
 * destinations" list that preferred the return lines, so Potomac Mills told a
 * morning rider the wrong places (Docs/DECISIONS.md D-135).
 */
export default function SpotLines({ location }: { location: PublicLocation }) {
  const guide = spotLineGuide(location.slug)
  const areas = guide?.areas ?? []
  if (!guide && location.linesFrom.length === 0 && location.linesTo.length === 0) return null

  return (
    <section className="rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="h-display text-xl text-[#17202A]">Slug lines</h2>

      {areas.length > 0 ? (
        <div className="mt-4">
          <Heading>Where each line stands at {location.name}</Heading>
          <div className="space-y-4">
            {areas.map((area) => (
              <Area key={area.name} area={area} />
            ))}
          </div>
        </div>
      ) : (
        location.linesFrom.length > 0 && (
          <div className="mt-4">
            <Heading>From {location.name}</Heading>
            <LineList lines={location.linesFrom} />
          </div>
        )
      )}

      {location.linesTo.length > 0 && (
        <div className="mt-5">
          <Heading>Back to {location.name}, from</Heading>
          <LineList lines={location.linesTo} />
        </div>
      )}

      {guide?.directions?.map((block) => (
        <div key={block.title} className="mt-5">
          <Heading>{block.title}</Heading>
          <div className="space-y-2 text-sm leading-relaxed text-slate-700">
            {block.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {block.places && (
              <ul className="space-y-1">
                {block.places.map((place) => (
                  <li key={place.name}>
                    <Place place={place} />
                  </li>
                ))}
              </ul>
            )}
            {block.steps && (
              <ol className="list-decimal space-y-1 pl-5">
                {block.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            )}
          </div>
        </div>
      ))}

      {guide?.notes && (
        <ul className="mt-5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-700">
          {guide.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}

      {guide && (
        <p className="mt-4 border-t border-stone-200 pt-3 text-xs text-slate-600">
          {location.isActive ? '' : 'This line is not believed to be running. '}
          From the old Sluglines page, last updated {formatDate(guide.lastUpdated)}. Follow posted signs where they differ.
        </p>
      )}
    </section>
  )
}

function Heading({ children }: { children: ReactNode }) {
  return <h3 className="mb-3 font-mono text-xs font-bold uppercase tracking-wide text-slate-600">{children}</h3>
}

function LineList({ lines }: { lines: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {lines.map((line) => (
        <li
          key={line}
          className="rounded-full border border-stone-200 bg-[#FAFAF8] px-3 py-1 text-sm font-semibold text-slate-700"
        >
          {line}
        </li>
      ))}
    </ul>
  )
}

function Area({ area }: { area: LineArea }) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-[#17202A]">
        <Place place={area} />
      </p>
      <LineList lines={area.lines} />
    </div>
  )
}

function Place({ place }: { place: GuidePlace }) {
  return (
    <>
      {place.mapUrl ? (
        <a
          href={place.mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block py-1 text-[#2E7D46] underline hover:text-[#245F37]"
        >
          {place.name}
        </a>
      ) : (
        place.name
      )}
      {place.address ? `, near ${place.address}` : null}
    </>
  )
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}
