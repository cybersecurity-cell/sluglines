import Link from 'next/link'
import { ExternalLink, MapPinned, Navigation, Users } from 'lucide-react'
import CommunityLinksCard from '@/components/CommunityLinksCard'
import EtiquetteBand from '@/components/EtiquetteBand'
import SpotCheckInCard from '@/components/SpotCheckInCard'
import SpotLines from '@/components/SpotLines'
import SpotLiveCounts from '@/components/SpotLiveCounts'
import SpotMap from '@/components/SpotMap'
import SpotPhoto from '@/components/SpotPhoto'
import SpotQuickFacts from '@/components/SpotQuickFacts'
import SpotUpdates from '@/components/SpotUpdates'
import TextWithLinks from '@/components/TextWithLinks'
import { getPrimaryFacebookUrlForSpot } from '@/lib/community-channels'
import { isShownExternalLinkUrl } from '@/lib/domain/locations'
import type { MemberPresence } from '@/lib/domain/fast-board'
import type { PublicCountsAvailability, PublicSpotCounts } from '@/lib/domain/public-counts'
import { hasSpotMap, spotPins } from '@/lib/domain/spot-maps'
import type { PublicLocation } from '@/lib/public-directory'
import type { CheckInOutcome, CheckOutOutcome } from '@/app/spots/actions'

interface SpotDetailLayoutProps {
  location: PublicLocation
  counts: PublicSpotCounts
  availability: PublicCountsAvailability
  /**
   * The viewer's own presence, for the check-in card (issue #135). Optional so
   * a caller that did not read it gets the honest `unavailable` card, never a
   * fabricated "not checked in".
   */
  presence?: MemberPresence
  signInOpen?: boolean
  checkIn?: CheckInOutcome
  checkOut?: CheckOutOutcome
}

const PRESENCE_NOT_READ: MemberPresence = { state: 'unavailable', reason: 'presence not read by this caller' }

/**
 * The `/spots/[slug]` card. It takes one `PublicLocation` — previously it took a
 * `SlugLocation` row *and* a `DirectorySpot`, because the row came from the old
 * `spot_status` table and carried none of the directory's facts. With the
 * `locations` table those are one record, so the merge that used to happen in
 * every field expression (`spot?.corridor || location.highway || 'Slug line'`)
 * happens once, in `lib/public-directory.ts`, where it can say which source
 * answered.
 */
export default function SpotDetailLayout({
  location,
  counts,
  availability,
  presence = PRESENCE_NOT_READ,
  signInOpen = true,
  checkIn,
  checkOut,
}: SpotDetailLayoutProps) {
  // Where one pin marks the spot it is the better point: Montclair Northgate's
  // row is 2 km off (D-140). A lot with several lines keeps the row's own point.
  // Two spots have neither (D-31), so those fall back to a name search.
  const pins = spotPins(location.slug)
  const { latitude, longitude } = location
  const pin = pins.length !== 1 && latitude !== null && longitude !== null ? { latitude, longitude } : pins[0]
  const mapsUrl = pin
    ? `https://google.com/maps/?q=${pin.latitude},${pin.longitude}`
    : `https://google.com/maps/?q=${encodeURIComponent(`${location.name} ${location.county} VA`)}`
  const communityUrl = getPrimaryFacebookUrlForSpot(location.routeSlug) || location.communityUrl

  // Some old descriptions are a full set of directions. Those get their own
  // section, so the header stays short enough to read at a curb.
  const longDescription = location.description.length > 320
  const mapped = hasSpotMap(location.slug)
  const facts = [
    { label: 'Best time', value: location.peakHours?.replace(/^Peak rides: /, '') },
    { label: 'Going to', value: location.destination },
    { label: 'Parking', value: /^[\d,]+ (parking )?spaces\.$/i.test(location.parking ?? '') ? location.parking?.replace(/\.$/, '') : undefined },
  ].filter((fact) => fact.value)

  return (
    <div className="bg-white">
      <section className="bg-[#0B5A3C] text-white">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-4 md:pb-14 md:pt-6">
          <Link
            href="/spots"
            className="inline-flex min-h-[44px] items-center text-sm font-semibold underline underline-offset-4 hover:no-underline"
          >
            All pickup spots
          </Link>

          <div className="mt-2 grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-12">
            <div>
              <p className="font-semibold">
                {location.corridor}, {location.direction.toLowerCase()} line
              </p>
              <h1 className="h-display mt-1 text-4xl md:text-6xl">{location.name}</h1>
              {!location.isActive && (
                <p className="mt-4 inline-block rounded-md bg-[#F7D417] px-3 py-1.5 font-semibold text-[#17202A]">
                  Inactive: no line is believed to be running here
                </p>
              )}
              {!longDescription && (
                <p className="mt-5 max-w-xl text-lg">
                  <TextWithLinks text={location.description} linkClassName="break-words underline hover:no-underline" />
                </p>
              )}

              <dl className="mt-6 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:gap-x-10">
                {facts.map((fact) => (
                  <div key={fact.label} className="max-w-xs">
                    <dt className="text-sm">{fact.label}</dt>
                    <dd className="h-display text-xl">{fact.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-display inline-flex min-h-[52px] items-center justify-center gap-2 rounded-lg bg-[#F7D417] px-6 text-base text-[#17202A] hover:bg-[#FFE34D]"
                >
                  <Navigation aria-hidden className="h-5 w-5" />
                  Open in Maps
                </a>
                {communityUrl && (
                  <a
                    href={communityUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-display inline-flex min-h-[52px] items-center justify-center gap-2 rounded-lg border-2 border-white px-6 text-base text-white hover:bg-white hover:text-[#0B5A3C]"
                  >
                    <Users aria-hidden className="h-5 w-5" />
                    Facebook group
                  </a>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <SpotMap location={location} />
              {!mapped && (
                <div className="rounded-lg bg-white p-3">
                  <SpotPhoto image={location.image} spotName={location.name} />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <SpotUpdates slug={location.slug} />

      {longDescription && (
        <section className="mx-auto max-w-6xl px-4 pt-12 md:pt-16">
          <h2 className="h-display text-3xl text-[#17202A] md:text-4xl">About this spot</h2>
          <p className="mt-4 max-w-3xl text-slate-700">
            <TextWithLinks text={location.description} />
          </p>
        </section>
      )}

      <SpotLines location={location} />

      <div className="bg-[#F2F5F2]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Not a <main>: the root layout already has one, and a nested landmark is an axe finding (issue #141). */}
          <div className="space-y-6">
            <SpotQuickFacts location={location} />

            <CommunityLinksCard spotSlug={location.routeSlug} fallbackUrl={location.communityUrl} />

            <section className="rounded-lg border border-stone-200 bg-white p-5">
              <h2 className="h-display text-xl text-[#17202A]">More about this spot</h2>
              <p className="mt-3 text-sm text-slate-700">
                Map coordinates:{' '}
                {pin ? `${pin.latitude.toFixed(4)}, ${pin.longitude.toFixed(4)}` : 'Not published for this spot'}
              </p>

              {location.externalLinks && location.externalLinks.length > 0 && (
                <div className="mt-5 rounded-lg border border-stone-200 bg-[#FAFAF8] p-4">
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-[#17202A]">
                    <ExternalLink aria-hidden className="h-4 w-4" />
                    External links
                  </h3>
                  <p className="mb-2 text-xs text-slate-600">From the old Sluglines page. Some may no longer work.</p>
                  <ul className="space-y-1 text-sm">
                    {location.externalLinks
                      .filter((link) => isShownExternalLinkUrl(link.url))
                      .map((link) => (
                        <li key={link.url}>
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#0B5A3C] underline hover:text-[#084530]"
                          >
                            {link.label}
                          </a>
                        </li>
                      ))}
                  </ul>
                </div>
              )}

              {location.notes && (
                <div className="mt-5 rounded-lg border border-stone-200 bg-[#FAFAF8] p-4">
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-[#17202A]">
                    <MapPinned aria-hidden className="h-4 w-4" />
                    Notes
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-700">{location.notes}</p>
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-6">
            <SpotCheckInCard
              spot={{
                slug: location.slug,
                routeSlug: location.routeSlug,
                name: location.name,
                direction: location.direction,
                isActive: location.isActive,
              }}
              presence={presence}
              signInOpen={signInOpen}
              checkIn={checkIn}
              checkOut={checkOut}
            />
            <SpotLiveCounts
              spotName={location.name}
              counts={counts}
              availability={availability}
              isActive={location.isActive}
              peakHours={location.peakHours}
            />
            {mapped && location.image && (
              <SpotPhoto image={location.image} spotName={location.name} />
            )}
            {location.moreImages?.map((image) => (
              <SpotPhoto key={image.src} image={image} spotName={location.name} />
            ))}
          </aside>
        </div>
      </div>

      <EtiquetteBand title="First time slugging?" linkText="Read the rules and etiquette" />
    </div>
  )
}
