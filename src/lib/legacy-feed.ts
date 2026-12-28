/**
 * The RSS feed WordPress served at `/feed/` — Docs/DECISIONS.md D-137.
 *
 * Each `guid` is the one WordPress used, so a reader that already follows the
 * site does not show the same posts a second time.
 */

import { escapeHtml } from './gone-page.ts'
import { LEGACY_SITE_INVENTORY, type LegacyRoute } from './legacy-content.ts'
import { SITE_ORIGIN } from './sitemap-paths.ts'

const POSTS_IN_FEED = 10

/** `modified` is the last edit; the day a post came out is printed in its body. */
function publishedAt(post: LegacyRoute): Date {
  const printed = /<div>([A-Z][a-z]+ \d{1,2}, \d{4})<\/div>/.exec(post.contentHtml)?.[1]
  return new Date(printed ? `${printed} 12:00 UTC` : `${post.modified}Z`)
}

export function feedPosts() {
  return LEGACY_SITE_INVENTORY.routes
    .filter((route) => route.kind === 'post')
    .map((post) => ({ post, published: publishedAt(post) }))
    .sort((left, right) => right.published.getTime() - left.published.getTime())
    .slice(0, POSTS_IN_FEED)
}

export function renderFeed(): string {
  const items = feedPosts().map(
    ({ post, published }) => `    <item>
      <title>${escapeHtml(post.title.replace(/ \| Sluglines$/, ''))}</title>
      <link>${escapeHtml(new URL(post.path.replace(/\/$/, ''), SITE_ORIGIN).href)}</link>
      <guid isPermaLink="false">${SITE_ORIGIN}/?p=${post.id}</guid>
      <pubDate>${published.toUTCString()}</pubDate>
      <description>${escapeHtml(post.seo.description)}</description>
    </item>`
  )

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Sluglines</title>
    <link>${SITE_ORIGIN}</link>
    <description>Connecting drivers and riders for better commute</description>
    <language>en</language>
    <atom:link href="${SITE_ORIGIN}/feed" rel="self" type="application/rss+xml"/>
${items.join('\n')}
  </channel>
</rss>
`
}
