/**
 * What `/search` knows about the archived articles — Docs/DECISIONS.md D-138.
 *
 * Reads the whole archive, so only something built once may import it
 * (`tests/home-archive.test.mjs`).
 */

import type { ArticleEntry, ArticleTexts } from './article-search.ts'
import { LEGACY_SITE_INVENTORY, type LegacyRoute } from './legacy-content.ts'
import { publishedAt } from './legacy-posts.ts'

/** Shortcode of a WordPress plugin, printed as text in five posts. */
const SHORTCODE = /\[insert_php\][\s\S]*?(?:\[\/insert_php\]|$)/g

/**
 * The article alone. The archive's text also holds the page title and breadcrumb
 * before it, and after it the links to other posts, readers' comments with their
 * names, and the month list, which would match nearly any search.
 */
export function articleText(post: LegacyRoute): string {
  const byline = /[A-Z][a-z]+ \d{1,2}, \d{4} (?:slug lines|James DeZell) (?:Uncategorized )?/i.exec(post.bodyText)
  const body = byline ? post.bodyText.slice(byline.index + byline[0].length) : post.bodyText
  const end = body.search(/&[lr]aquo;| Leave a Reply/)

  return (end === -1 ? body : body.slice(0, end))
    .replace(SHORTCODE, '')
    // The comment count and the tags under the article.
    .replace(/(?:^|\s)\d+ (?:Blog|News)\b(?:(?!\d+ (?:Blog|News)\b)[^.!?]){0,120}$/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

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
    title: post.title.replace(/ [|-] Sluglines$/, ''),
    date: new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(publishedAt(post)),
    summary: shorten(post.seo.description.replace(SHORTCODE, '').trim() || articleText(post)),
  }))
}

export function articleTexts(): ArticleTexts {
  return Object.fromEntries(posts().map((post) => [post.path.replace(/\/$/, ''), articleText(post)]))
}
