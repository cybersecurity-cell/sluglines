import Link from 'next/link'
import type { ReactNode } from 'react'
import TextWithLinks from '@/components/TextWithLinks'
import type { GuidePlace, LineArea } from '@/lib/domain/spot-line-guide'
import { spotLineGuide } from '@/lib/domain/spot-line-guide'
import { directionsUrl, pinForLine } from '@/lib/domain/spot-maps'
import { lineSpotPath, oldPageUpdated } from '@/lib/domain/spot-old-page'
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
  const updated = oldPageUpdated(location.slug)
  if (!guide && location.linesFrom.length === 0 && location.linesTo.length === 0) return null

  return (
    <section className="rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="h-display text-xl text-[#17202A]">Slug lines</h2>

      {areas.length > 0 ? (
        <div className="mt-4">
          <Heading>Where each line stands at {location.name}</Heading>
          <div className="space-y-4">
            {areas.map((area) => (
              <Area key={area.name} area={area} slug={location.slug} />
            ))}
          </div>
        </div>
      ) : (
        location.linesFrom.length > 0 && (
          <div className="mt-4">
            <Heading>From {location.name}</Heading>
            <LineList lines={location.linesFrom} slug={location.slug} />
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
            <li key={note}>
              <TextWithLinks text={note} />
            </li>
          ))}
        </ul>
      )}

      {updated && (
        <p className="mt-4 border-t border-stone-200 pt-3 text-xs text-slate-600">
          {location.isActive ? '' : 'This line is not believed to be running. '}
          From the old Sluglines page, last updated {formatDate(updated)}. Follow posted signs where they differ.
        </p>
      )}
    </section>
  )
}

function Heading({ children }: { children: ReactNode }) {
  return <h3 className="mb-3 font-mono text-xs font-bold uppercase tracking-wide text-slate-600">{children}</h3>
}

/** `slug` is given for lines that leave from this spot, whose place on the map can be shown. */
function LineList({ lines, slug }: { lines: string[]; slug?: string }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {lines.map((line) => {
        const path = lineSpotPath(line)
        const place = slug ? pinForLine(slug, line) : undefined
        return (
          <li
            key={line}
            className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-stone-200 bg-[#FAFAF8] px-3 py-1 text-sm font-semibold text-slate-700"
          >
            {place && <PinNumber number={place.number} />}
            {path ? (
              <Link href={path} prefetch={false} className="py-1 underline decoration-stone-300 underline-offset-4 hover:text-[#2E7D46]">
                {line}
              </Link>
            ) : (
              line
            )}
            {place && (
              <a
                href={directionsUrl(place.pin)}
                target="_blank"
                rel="noopener noreferrer"
                className="border-l border-stone-300 py-1 pl-2 text-[#2E7D46] hover:text-[#245F37]"
              >
                Directions<span className="sr-only"> to the {line} line</span>
              </a>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function PinNumber({ number }: { number: number }) {
  return (
    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2E7D46] text-xs font-bold text-white">
      <span className="sr-only">Number </span>
      {number}
      <span className="sr-only"> on the map: </span>
    </span>
  )
}

function Area({ area, slug }: { area: LineArea; slug: string }) {
  const place = pinForLine(slug, area.name)
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#17202A]">
        {place && <PinNumber number={place.number} />}
        <span>
          <Place place={area} />
        </span>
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
