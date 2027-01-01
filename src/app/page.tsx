import CorridorStatusStrip from '@/components/CorridorStatusStrip'
import EtiquetteBand from '@/components/EtiquetteBand'
import RecentPostsSection from '@/components/RecentPostsSection'
import SiteHero from '@/components/SiteHero'
import SluggingSteps from '@/components/SluggingSteps'
import SpotDirectorySection from '@/components/SpotDirectorySection'
import homeArchive from '@/data/home-archive.json'
import { corridorStatus } from '@/lib/domain/public-counts'
import { getPublicSpotCounts } from '@/lib/public-directory'
import { getActiveSpotLocations } from '@/lib/spot-directory'

// The legacy SEO strings ("Connecting drivers and riders for better commute")
// are kept in the data file, which is the record of the old site, but the page
// says what the site is now (issue #142). The canonical and Open Graph shape
// still come from buildLegacyMetadata, by way of the home-archive extract: this
// route renders on demand and must not import the archive itself (issue #144).
const HOME_TITLE = 'Sluglines - Slug lines and HOV-3 carpools in Northern Virginia'
const HOME_DESCRIPTION =
  'The pickup directory for slug lines on I-95, I-395 and I-66, rider and driver counts at every spot, and how slugging works.'

export const metadata = {
  ...homeArchive.metadata,
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  openGraph: {
    ...homeArchive.metadata.openGraph,
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
  },
  twitter: { ...homeArchive.metadata.twitter, title: HOME_TITLE, description: HOME_DESCRIPTION },
}

/**
 * `/` — hero, directory, live corridor status strip (rev. 5.3 §8 M1), then how
 * slugging works and its rules (D-141).
 *
 * Rendered per request because the strip is the "live" half of the §9 public
 * wedge: aggregates readable signed-out. The rest of the page is static data and
 * would cache happily, but a stale count is worse than no count on a page whose
 * whole promise is what is happening at the curb right now.
 */
export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const snapshot = await getPublicSpotCounts()
  const statuses = corridorStatus(snapshot)

  return (
    <div className="bg-white text-[#17202A]">
      <SiteHero />
      <SpotDirectorySection spots={getActiveSpotLocations()} title="Slug pickup spots" variant="home" />
      <CorridorStatusStrip statuses={statuses} availability={snapshot.availability} />
      <SluggingSteps />
      <EtiquetteBand title="Know the etiquette" linkText="Read the rules before your first ride" />
      <RecentPostsSection />
    </div>
  )
}
