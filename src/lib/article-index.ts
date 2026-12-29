/**
 * What `/search` knows about the archived articles — Docs/DECISIONS.md D-138.
 *
 * Reads the whole archive, so only something built once may import it
 * (`tests/home-archive.test.mjs`).
 */

import type { ArticleEntry, ArticleTexts } from './article-search.ts'
import { LEGACY_SITE_INVENTORY, getLegacyDescription, getLegacyHeadline } from './legacy-content.ts'
import { articleText, publishedAt } from './legacy-posts.ts'

function posts() {
  return LEGACY_SITE_INVENTORY.routes
    .filter((route) => route.kind === 'post')
    .sort((left, right) => publishedAt(right).getTime() - publishedAt(left).getTime())
}

function shorten(text: string) {
  return text.length <= 180 ? text : `${text.slice(0, 180).replace(/\s+\S*$/, '')}…`
}

/** Every article, newest first. */
export function articleEntries(): ArticleEntry[] {
  return posts().map((post) => ({
    path: post.path.replace(/\/$/, ''),
    title: getLegacyHeadline(post),
    date: new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(publishedAt(post)),
    summary: shorten(getLegacyDescription(post) || articleText(post)),
  }))
}

export function articleTexts(): ArticleTexts {
  return Object.fromEntries(posts().map((post) => [post.path.replace(/\/$/, ''), articleText(post)]))
}
