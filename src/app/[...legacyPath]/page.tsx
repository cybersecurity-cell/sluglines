import { notFound } from 'next/navigation'
import LegacyContentPage from '@/components/LegacyContentPage'
import {
  buildLegacyMetadata,
  getLegacyRouteForPath,
  getLegacyStaticParams,
} from '@/lib/legacy-content'

interface LegacyRoutePageProps {
  params: Promise<{
    legacyPath: string[]
  }>
}

/** The archived `/app` page asks readers to download apps that no longer exist; `/app` itself was rewritten (D-142). */
const APP_NOTICE =
  'This page is preserved from the 2018 Sluglines site. The iOS and Android apps it describes are no longer maintained or available. Checking in and finding a ride now happen on this website.'

export function generateStaticParams() {
  return getLegacyStaticParams()
}

export async function generateMetadata({ params }: LegacyRoutePageProps) {
  const { legacyPath } = await params
  const page = getLegacyRouteForPath(`/${legacyPath.join('/')}/`)

  if (!page) {
    return { title: 'Page Not Found - Sluglines' }
  }

  return buildLegacyMetadata(page)
}

export default async function LegacyRoutePage({ params }: LegacyRoutePageProps) {
  const { legacyPath } = await params
  const page = getLegacyRouteForPath(`/${legacyPath.join('/')}/`)

  if (!page) {
    notFound()
  }

  return <LegacyContentPage page={page} notice={page.path === '/mobile-app/' ? APP_NOTICE : undefined} />
}
