import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft, ExternalLink, MapPinned, Navigation, Users } from 'lucide-react'
import CommunityLinksCard from '@/components/CommunityLinksCard'
import SpotCheckInCard from '@/components/SpotCheckInCard'
import SpotLines from '@/components/SpotLines'
import SpotLiveCounts from '@/components/SpotLiveCounts'
import SpotMap from '@/components/SpotMap'
import SpotPhoto from '@/components/SpotPhoto'
import SpotQuickFacts from '@/components/SpotQuickFacts'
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

  return (
    <div className="bg-[#FAFAF8]">
      <div className="mx-auto max-w-6xl px-4 py-8 lg:py-10">
        <Link
          href="/spots"
          className="mb-6 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#2E7D46]"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Slug pickup locations
        </Link>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Not a <main>: the root layout already has one, and a nested landmark is an axe finding (issue #141). */}
          <div className="space-y-5">
            <section className="rounded-lg border border-stone-200 bg-white">
              <div className="border-b border-stone-200 px-5 py-4">
                <div className="flex flex-wrap gap-2">
                  <Badge>{location.corridor}</Badge>
                  <Badge>{location.direction} line</Badge>
                  <Badge>{location.isActive ? 'Active' : 'Inactive'}</Badge>
                </div>
              </div>

              <div className="p-5">
                <h1 className="h-display max-w-3xl text-4xl text-[#17202A] md:text-5xl">{location.name}</h1>
                <p className="mt-4 max-w-3xl text-lg leading-relaxed text-slate-700">
                  <TextWithLinks text={location.description} />
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#2E7D46] px-4 py-3 text-sm font-bold text-white hover:bg-[#245F37]"
                  >
                    <Navigation aria-hidden className="h-4 w-4" />
                    Open in Maps
                  </a>
                  {communityUrl && (
                    <a
                      href={communityUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-3 text-sm font-bold text-[#17202A] hover:border-[#2E7D46] hover:text-[#2E7D46]"
                    >
                      <Users aria-hidden className="h-4 w-4" />
                      Community Group
                    </a>
                  )}
                </div>
              </div>
            </section>

            <SpotMap location={location} />

            <SpotQuickFacts location={location} />

            <SpotLines location={location} />

            <CommunityLinksCard spotSlug={location.routeSlug} fallbackUrl={location.communityUrl} />

            <section className="rounded-lg border border-stone-200 bg-white p-5">
              <h2 className="h-display text-xl text-[#17202A]">Location details</h2>
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                <InfoBlock title="Line direction" value={`${location.direction} route`} />
                <InfoBlock title="Corridor" value={location.corridor} />
                <InfoBlock title="Current status" value={location.isActive ? 'Active listing' : 'Currently inactive'} />
                <InfoBlock
                  title="Map coordinates"
                  value={pin ? `${pin.latitude.toFixed(4)}, ${pin.longitude.toFixed(4)}` : 'Not published for this spot'}
                />
              </div>

              {location.externalLinks && location.externalLinks.length > 0 && (
                <div className="mt-5 rounded-lg border border-stone-200 bg-[#FAFAF8] p-4">
                  <h3 className="mb-2 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wide text-slate-600">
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
                            className="text-[#2E7D46] underline hover:text-[#245F37]"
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
                  <h3 className="mb-2 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wide text-slate-600">
                    <MapPinned aria-hidden className="h-4 w-4" />
                    Notes
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-700">{location.notes}</p>
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-4">
            {(location.image || !hasSpotMap(location.slug)) && (
              <SpotPhoto image={location.image} spotName={location.name} />
            )}
            {location.moreImages?.map((image) => (
              <SpotPhoto key={image.src} image={image} spotName={location.name} />
            ))}
            <SpotCheckInCard
              spot={{
                slug: location.slug,
                routeSlug: location.routeSlug,
                name: location.name,
                direction: location.direction,
                isActive: location.isActive,
              }}
              presence={presence}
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
          </aside>
        </div>
      </div>
    </div>
  )
}

function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-stone-200 bg-[#FAFAF8] px-3 py-1 font-mono text-xs font-bold uppercase tracking-wide text-slate-700">
      {children}
    </span>
  )
}

function InfoBlock({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-lg border border-stone-200 bg-[#FAFAF8] p-4">
      <div className="font-mono text-xs font-bold uppercase tracking-wide text-slate-600">{title}</div>
      <div className="mt-1 font-semibold text-[#17202A]">{value}</div>
    </div>
  )
}
