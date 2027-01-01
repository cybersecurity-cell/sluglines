import clsx from 'clsx'
import Link from 'next/link'
import { MapPin } from 'lucide-react'
import { getPrimaryFacebookUrlForSpot } from '@/lib/community-channels'
import { optimizedImageProps } from '@/lib/image-props'
import {
  DirectorySpot,
  SpotCorridor,
  SpotDirection,
  findSpotBySlug,
  getSpotDetailHref,
  groupSpotsByCorridor,
} from '@/lib/spot-directory'

interface SpotDirectorySectionProps {
  spots: DirectorySpot[]
  title: string
  description?: string
  /** `home` folds the lists on a phone; `search` leaves results open and shows destinations. */
  variant: 'home' | 'search'
}

/**
 * A 22px decorative icon through the image optimizer, without the `<Image>`
 * client component (issue #160, D-95). This is a server component and the
 * icon is a local file of fixed size, so `lib/image-props.ts` computes
 * the same `src`/`srcset`/`loading` on the server; importing `next/image`
 * here put the whole `next/image` client runtime in the home page's bundle
 * for one 22px PNG. `alt=""` because each link already carries an `aria-label`.
 */
function iconProps(src: string) {
  return optimizedImageProps({ src, alt: '', width: 22, height: 22 })
}

/** The old site's two header colours. The words beside them say which is which. */
const DIRECTION_STYLE: Record<SpotDirection, { header: string; pin: string; note: string }> = {
  Morning: { header: 'bg-[#B8303B]', pin: 'text-[#B8303B]', note: 'to the Pentagon and DC' },
  Afternoon: { header: 'bg-[#2C5282]', pin: 'text-[#2C5282]', note: 'back to Virginia' },
}

/**
 * Spots the old home page listed under I-66 as well as I-95. A directory record
 * has one corridor, so without this the I-66 afternoon card held only Foggy
 * Bottom (D-141). Navy Yard was there too, but its own page marks those lines
 * inactive.
 */
const ALSO_I66_AFTERNOON = ['the-pentagon', 'rosslyn', '15th-st-and-new-york-ave', '19th-st-and-f-st', 'lenfant-plaza']

function alsoServing(corridor: SpotCorridor, direction: SpotDirection) {
  if (corridor !== 'I-66' || direction !== 'Afternoon') return []
  return ALSO_I66_AFTERNOON.map(findSpotBySlug).filter((spot) => spot !== undefined)
}

export default function SpotDirectorySection({ spots, title, description, variant }: SpotDirectorySectionProps) {
  const home = variant === 'home'

  return (
    <section className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        <h2 className="h-display text-3xl text-[#17202A] md:text-4xl">{title}</h2>
        {description && <p className="mt-3 max-w-3xl text-slate-600">{description}</p>}

        {groupSpotsByCorridor(spots).map((corridorGroup, corridorIndex) => (
          <div key={corridorGroup.corridor} className="mt-8">
            <h3 className="h-display mb-4 text-2xl text-[#17202A]">{corridorGroup.corridor}</h3>
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-8">
              {corridorGroup.directions.map(({ direction, counties }) => {
                const style = DIRECTION_STYLE[direction]
                const also = home ? alsoServing(corridorGroup.corridor, direction) : []
                return (
                  <details
                    key={direction}
                    open={!home || (corridorIndex === 0 && direction === 'Morning')}
                    className="line-card overflow-hidden rounded-lg border border-stone-300 bg-white"
                  >
                    <summary className={clsx('cursor-pointer px-4 py-3.5 text-white md:px-6', style.header)}>
                      <h4 className="h-display inline text-xl">{direction} lines</h4>{' '}
                      <span className="text-sm">{style.note}</span>
                    </summary>
                    <div className="px-4 pb-4 md:px-6">
                      {counties.map((county) => (
                        <SpotList key={county.county} heading={county.county} spots={county.spots} pin={style.pin} home={home} />
                      ))}
                      {also.length > 0 && (
                        <SpotList heading="Also listed under I-95" spots={also} pin={style.pin} home={home} />
                      )}
                    </div>
                  </details>
                )
              })}
            </div>
          </div>
        ))}

        {home && (
          <Link
            href="/spots"
            className="mt-6 inline-flex min-h-[44px] items-center font-semibold text-[#0B5A3C] underline underline-offset-4 hover:text-[#084530]"
          >
            Search every spot, including lines that have stopped
          </Link>
        )}
      </div>
    </section>
  )
}

function SpotList({ heading, spots, pin, home }: { heading: string; spots: DirectorySpot[]; pin: string; home: boolean }) {
  return (
    <div>
      <h5 className="h-display pb-1 pt-5 text-sm text-slate-600">{heading}</h5>
      <ul>
        {spots.map((spot) => {
          const communityUrl = getPrimaryFacebookUrlForSpot(spot.slug) || spot.fbUrl

          return (
            <li key={spot.slug} className="flex items-center justify-between gap-3 border-b border-stone-200">
              <div className="min-w-0 py-1">
                <Link
                  href={getSpotDetailHref(spot)}
                  className="block py-2.5 font-semibold leading-6 text-[#17202A] hover:text-[#0B5A3C] hover:underline"
                >
                  {spot.name}{' '}
                  {!spot.active && <span className="text-xs font-normal text-slate-600">(inactive)</span>}
                </Link>
                {!home && <p className="-mt-1.5 pb-2 text-xs text-slate-600">{spot.destination}</p>}
              </div>
              <div className="flex shrink-0 items-center">
                {communityUrl && (
                  <a
                    href={communityUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-md hover:bg-stone-100"
                    aria-label={`Open ${spot.name} community group on Facebook`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- props from getImageProps; see iconProps */}
                    <img {...iconProps('/images/facebook-70x70.png')} alt="" />
                  </a>
                )}
                {/* Four legacy-only spots publish no coordinates
                    (Docs/DECISIONS.md D-31); a maps link built from
                    `null,null` would land in the Gulf of Guinea. */}
                {spot.lat !== null && spot.lng !== null && (
                  <a
                    href={`https://google.com/maps/?q=${spot.lat},${spot.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={clsx('inline-flex h-11 w-11 items-center justify-center rounded-md hover:bg-stone-100', pin)}
                    aria-label={`Open ${spot.name} in Google Maps`}
                  >
                    <MapPin aria-hidden className="h-5 w-5" />
                  </a>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
