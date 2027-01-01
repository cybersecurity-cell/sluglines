import type { MetadataRoute } from 'next'
import { SITE_ORIGIN, sitemapPaths } from '@/lib/sitemap-paths'

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapPaths().map((path) => ({ url: new URL(path, SITE_ORIGIN).href }))
}
