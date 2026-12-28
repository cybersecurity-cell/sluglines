import { strict as assert } from 'node:assert'
import {
  getLegacyPostHref,
  getRecentLegacyPosts,
  getRelatedLegacyPosts,
  summarizeLegacyPost,
} from '../src/lib/legacy-posts.ts'
import { buildLegacyMetadata, getLegacyPageByPath } from '../src/lib/legacy-content.ts'
import { feedPosts, renderFeed } from '../src/lib/legacy-feed.ts'
import { renderLegacyContentHtml } from '../src/lib/legacy-render.ts'

const recentPosts = getRecentLegacyPosts()

assert.equal(recentPosts.length >= 12, true)
assert.equal(recentPosts.every((post) => post.kind === 'post'), true)
assert.equal(recentPosts.some((post) => post.path === '/blog/'), false)

const firstPost = recentPosts[0]
assert.equal(getLegacyPostHref(firstPost).startsWith('/'), true)
assert.equal(getLegacyPostHref(firstPost).endsWith('/'), true)

const summary = summarizeLegacyPost({
  ...firstPost,
  bodyText: '  One sentence about slugging.  Another sentence follows.  ',
})
assert.equal(summary, 'One sentence about slugging. Another sentence follows.')

const newsPosts = getRelatedLegacyPosts('news')
assert.equal(newsPosts.length >= 6, true)
assert.equal(newsPosts.every((post) => post.kind === 'post'), true)

// --- the RSS feed at /feed (D-137) -------------------------------------------

const items = feedPosts()
assert.equal(items.length, 10)
assert.equal(items[0].post.id, 6184, 'the newest post on the old site leads, as it did in the old feed')
for (const [index, { post, published }] of items.entries()) {
  assert.ok(!Number.isNaN(published.getTime()), `${post.path} has a date`)
  assert.ok(post.seo.description, `${post.path} has a summary`)
  if (index > 0) assert.ok(published <= items[index - 1].published, 'newest first')
}

const feed = renderFeed()
assert.match(feed, /^<\?xml version="1\.0"/)
assert.match(feed, /<guid isPermaLink="false">https:\/\/sluglines\.com\/\?p=6184<\/guid>/, 'the guid readers already hold')
assert.doesNotMatch(feed, /\| Sluglines</, 'titles without the old page-title ending')
assert.match(feed, /<pubDate>Sun, 25 Apr 2021 /, 'the day it came out')
assert.doesNotMatch(feed, /&(?!amp;|lt;|gt;|quot;|#39;)/, 'no entity XML does not define')

// --- the two embedded maps (D-137) -------------------------------------------

for (const [path, mid] of [
  ['/new-slug-pickup-location-at-rosslyn-starting-monday-april-26-2021/', '1cJdVYeGmlaf2lYFLwom8pDQyRbo2VQma'],
  ['/slug-lines-and-omniride-impacted-by-national-christmas-tree-lighting-street-closures/', '1B1Z2yfy3qBuaA2Qyk5wWqRKCrSLBD9Oe'],
]) {
  const html = renderLegacyContentHtml(getLegacyPageByPath(path))
  assert.ok(html.includes(`href="https://www.google.com/maps/d/viewer?mid=${mid}"`), `${path} links to its map`)
  assert.doesNotMatch(html, /<iframe/)
}

// A page's own `alternates` replaces the layout's, so both have to name the feed.
assert.equal(
  buildLegacyMetadata(getLegacyPageByPath('/')).alternates.types['application/rss+xml'],
  'https://sluglines.com/feed',
  'the home page and the articles point readers at the feed'
)
