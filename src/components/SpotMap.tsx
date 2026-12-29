import { SPOT_MAP_SIZE, hasSpotMap, noMapReason, spotMapSrc, spotPins } from '@/lib/domain/spot-maps'
import { oldPageUpdated } from '@/lib/domain/spot-old-page'
import type { PublicLocation } from '@/lib/public-directory'

/**
 * A street map of the spot, drawn by `scripts/spot-maps/draw.py` (D-140).
 *
 * A plain `<img>` of a small SVG: it needs no script, no map service and no
 * request to anyone else. The lines' numbers are repeated beside their names in
 * `SpotLines`, so the picture is never the only place that says which is which.
 */
export default function SpotMap({ location }: { location: PublicLocation }) {
  if (!hasSpotMap(location.slug)) {
    const reason = noMapReason(location.slug)
    return reason ? (
      <p role="note" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
        {reason}
      </p>
    ) : null
  }

  const numbered = spotPins(location.slug).length > 1
  const alt = numbered
    ? `Street map of ${location.name}. The numbers match the slug lines listed below.`
    : `Street map with a pin at ${location.name}.`

  return (
    <figure className="rounded-lg border border-stone-200 bg-white p-3">
      <a href={spotMapSrc(location.slug)} className="block">
        {/* eslint-disable-next-line @next/next/no-img-element -- an SVG, which the image optimizer does not serve */}
        <img
          src={spotMapSrc(location.slug)}
          alt={alt}
          {...SPOT_MAP_SIZE}
          decoding="async"
          className="h-auto w-full rounded"
        />
      </a>
      <figcaption className="mt-2 text-xs leading-relaxed text-slate-600">
        {pinSource(location.slug, numbered)} Look for posted signs when you get there. Map data ©{' '}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-[#2E7D46]"
        >
          OpenStreetMap contributors
        </a>
        , Overture Maps Foundation.
      </figcaption>
    </figure>
  )
}

/** Placed on the open map from the address or corner the old page gave, not from its coordinates. */
const PLACED_FROM_ADDRESS = new Set(['springfield-town-center', 'state-department'])

function pinSource(slug: string, numbered: boolean) {
  if (numbered) return 'Each number is a line’s place on the old Sluglines page.'
  if (PLACED_FROM_ADDRESS.has(slug)) return 'The pin is placed from the address on the old Sluglines page.'
  return oldPageUpdated(slug) ? 'The pin is from the old Sluglines page.' : 'The pin is this directory’s own location.'
}
