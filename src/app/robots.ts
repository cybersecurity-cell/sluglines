import type { MetadataRoute } from 'next'
import { SITE_ORIGIN } from '@/lib/sitemap-paths'

/**
 * The same file on every host. A test host is kept out of search results by the
 * `X-Robots-Tag` header in `src/proxy.ts`; disallowing pages here instead would
 * stop a crawler from ever reading that header.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  }
}
