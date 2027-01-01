import Link from 'next/link'
import type { ReactNode } from 'react'
import TextWithLinks from '@/components/TextWithLinks'
import type { GuidePlace, LineArea } from '@/lib/domain/spot-line-guide'
import { spotLineGuide } from '@/lib/domain/spot-line-guide'
import { spotUpdate } from '@/lib/domain/spot-updates'
import { directionsUrl, pinForLine } from '@/lib/domain/spot-maps'
import { lineSpotPath, oldPageUpdated } from '@/lib/domain/spot-old-page'
import { formatIsoDate } from '@/lib/format-iso-date'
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
  const correction = spotUpdate(location.slug)
  if (!guide && location.linesFrom.length === 0 && location.linesTo.length === 0) return null

  // A morning spot sends riders out in the morning and takes them back in the
  // afternoon; a downtown spot is the other way round.
  const [out, back] = location.direction === 'Morning' ? (['Morning', 'Afternoon'] as const) : (['Afternoon', 'Morning'] as const)
  const hasOut = areas.length > 0 || location.linesFrom.length > 0
  const both = hasOut && location.linesTo.length > 0

  return (
    <section className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        <h2 className="h-display text-3xl text-[#17202A] md:text-4xl">Where the lines go</h2>

        <div className={`mt-6 grid grid-cols-1 items-start gap-5 md:mt-8 lg:gap-8 ${both ? 'lg:grid-cols-2' : ''}`}>
          {hasOut && (
            <LineCard time={out} title={<>From {location.name}</>}>
              {areas.length > 0 ? (
                <>
                  <h4 className="pt-4 text-sm text-slate-600">Where each line stands at {location.name}</h4>
                  {areas.map((area) => (
                    <Area key={area.name} area={area} slug={location.slug} />
                  ))}
                </>
              ) : (
                <LineList lines={location.linesFrom} slug={location.slug} />
              )}
            </LineCard>
          )}

          {location.linesTo.length > 0 && (
            <LineCard time={back} title={<>Back to {location.name}, from</>}>
              <LineList lines={location.linesTo} />
            </LineCard>
          )}
        </div>

        <div className="max-w-3xl">
          {guide?.directions?.map((block) => (
            <div key={block.title} className="mt-8">
              <h3 className="h-display mb-3 text-xl text-[#17202A]">{block.title}</h3>
              <div className="space-y-2 text-slate-700">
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

          {guide?.notes && !correction?.hidesGuideNotes && (
            <ul className="mt-8 list-disc space-y-2 pl-5 text-slate-700">
              {guide.notes.map((note) => (
                <li key={note}>
                  <TextWithLinks text={note} />
                </li>
              ))}
            </ul>
          )}

          {updated && (
            <p className="mt-6 text-sm text-slate-600">
              {location.isActive ? '' : 'This line is not believed to be running. '}
              {correction ? 'Apart from “Latest we could find” above, this is from' : 'From'} the old Sluglines page, last updated{' '}
              {formatIsoDate(updated)}. Follow posted signs where they differ.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

/** The old site's two header colours: red for morning, blue for afternoon. */
function LineCard({ time, title, children }: { time: 'Morning' | 'Afternoon'; title: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-lg border border-stone-300">
      <div className={`px-5 py-3.5 text-white md:px-6 ${time === 'Morning' ? 'bg-[#B8303B]' : 'bg-[#2C5282]'}`}>
        <p className="text-sm">{time}</p>
        <h3 className="h-display text-xl">{title}</h3>
      </div>
      <div className="px-5 pb-3 md:px-6">{children}</div>
    </div>
  )
}

/** `slug` is given for lines that leave from this spot, whose place on the map can be shown. */
function LineList({ lines, slug }: { lines: string[]; slug?: string }) {
  return (
    <ul>
      {lines.map((line) => {
        const path = lineSpotPath(line)
        const place = slug ? pinForLine(slug, line) : undefined
        return (
          <li key={line} className="flex min-h-[52px] items-center gap-3 border-b border-stone-200 font-semibold text-[#17202A] last:border-0">
            {place && <PinNumber number={place.number} />}
            <span className="min-w-0 flex-1">
              {path ? (
                <Link
                  href={path}
                  prefetch={false}
                  className="inline-block py-2.5 underline decoration-stone-400 underline-offset-4 hover:text-[#0B5A3C]"
                >
                  {line}
                </Link>
              ) : (
                line
              )}
            </span>
            {place && (
              <a
                href={directionsUrl(place.pin)}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 text-sm text-[#0B5A3C] underline underline-offset-4 hover:text-[#084530]"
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
    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0B5A3C] text-xs font-bold text-white">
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
      <p className="flex items-center gap-2 pt-4 font-bold text-[#17202A]">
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
          className="inline-block py-1 text-[#0B5A3C] underline hover:text-[#084530]"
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
