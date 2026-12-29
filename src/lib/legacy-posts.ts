import { LEGACY_SITE_INVENTORY, PLUGIN_CODE, getLegacyDescription, type LegacyRoute } from './legacy-content.ts'

export function getRecentLegacyPosts(limit = 24): LegacyRoute[] {
  return LEGACY_SITE_INVENTORY.routes
    .filter((route) => route.kind === 'post')
    .sort((left, right) => getPostTime(right) - getPostTime(left))
    .slice(0, limit)
}

/**
 * A post is "news" when its TITLE names an external event — Metro work, HOV or
 * express-lane changes, a lot or line moving, a closure or shutdown. Everything
 * else is the blog. The old rule matched the same terms against the body too,
 * and since every post about slugging mentions slugging, `/blog` and `/news`
 * rendered the identical list (issue #142). Two views of one archive are
 * fine; two identical views under different names are not.
 */
const NEWS_TITLE_TERMS = [
  'metro',
  'hov',
  'express lane',
  'express lanes',
  'shutdown',
  'closure',
  'closed',
  'relocat',
  'moving',
  'moves',
  'parking',
  'construction',
  'safetrack',
  'i-95',
  'i-395',
  'i-66',
  'toll',
]

export function isNewsPost(post: LegacyRoute): boolean {
  const title = post.title.toLowerCase()
  return NEWS_TITLE_TERMS.some((term) => title.includes(term))
}

export function getRelatedLegacyPosts(topic: 'blog' | 'news', limit = 24): LegacyRoute[] {
  const posts = getRecentLegacyPosts(LEGACY_SITE_INVENTORY.routes.length)
  return posts.filter((post) => (topic === 'news' ? isNewsPost(post) : !isNewsPost(post))).slice(0, limit)
}

export function getLegacyPostHref(post: LegacyRoute) {
  return post.path.startsWith('/') ? post.path : `/${post.path}`
}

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
    .replace(PLUGIN_CODE, '')
    // The comment count and the tags under the article.
    .replace(/(?:^|\s)\d+ (?:Blog|News)\b(?:(?!\d+ (?:Blog|News)\b)[^.!?]){0,120}$/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function summarizeLegacyPost(post: LegacyRoute, maxLength = 180) {
  const summary = articleText(post) || getLegacyDescription(post)

  if (summary.length <= maxLength) {
    return summary
  }

  return `${summary.slice(0, maxLength).replace(/\s+\S*$/, '')}...`
}

export function formatLegacyPostDate(post: LegacyRoute) {
  if (!post.modified) {
    return 'Sluglines archive'
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(post.modified))
}

/** `modified` is the last edit; the day a post came out is printed in its body. */
export function publishedAt(post: LegacyRoute): Date {
  const printed = /<div>([A-Z][a-z]+ \d{1,2}, \d{4})<\/div>/.exec(post.contentHtml)?.[1]
  return new Date(printed ? `${printed} 12:00 UTC` : `${post.modified}Z`)
}

function getPostTime(post: LegacyRoute) {
  return post.modified ? new Date(post.modified).getTime() : 0
}
