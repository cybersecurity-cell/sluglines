import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import {
  formatLegacyPostDate,
  getLegacyPostHref,
  getRecentLegacyPosts,
  getRelatedLegacyPosts,
  summarizeLegacyPost,
} from '../src/lib/legacy-posts.ts'
import { LEGACY_SITE_INVENTORY, buildLegacyMetadata, getLegacyHeadline, getLegacyPageByPath } from '../src/lib/legacy-content.ts'
import { feedPosts, renderFeed } from '../src/lib/legacy-feed.ts'
import { articlePicture } from '../src/lib/legacy-pictures.ts'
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

// --- no plugin code and no tab-title endings (D-139) --------------------------

const posts = LEGACY_SITE_INVENTORY.routes.filter((route) => route.kind === 'post')
const withCode = posts.filter((post) => post.contentHtml.includes('[insert_php]'))
assert.equal(withCode.length, 5)
for (const post of withCode) {
  const html = renderLegacyContentHtml(post)
  assert.doesNotMatch(html, /insert_php|get_meta_tags|sites_html/, `${post.path} shows code`)
  assert.match(html, /<a href="https:\/\/[^"]+"[^>]*>Read the full article on [\w.]+<\/a>/, `${post.path} links to the article`)
}
for (const post of posts) {
  const headline = getLegacyHeadline(post)
  assert.doesNotMatch(headline, / [|-] Sluglines$/, post.path)
  // One headline really ends in dots; the others that did were cut short.
  if (headline.endsWith('...')) assert.equal(headline, 'Can residents help snow removal any quicker...')
  assert.doesNotMatch(JSON.stringify(buildLegacyMetadata(post)) + summarizeLegacyPost(post), /insert_php/, post.path)
  assert.ok(buildLegacyMetadata(post).description, `${post.path} has a description`)
}
// A card opens with the article, not with its title, breadcrumb and byline again.
assert.match(summarizeLegacyPost(getLegacyPageByPath('/new-slug-pickup-location-at-rosslyn-starting-monday-april-26-2021/')), /^The Rosslyn slug pickup/)

// --- the lists show each article's own picture and the day it came out (D-142) --

const pictures = posts.map(articlePicture).filter(Boolean)
assert.ok(pictures.length >= 71, `${pictures.length} articles have a picture`)
for (const { src } of pictures) assert.ok(fs.existsSync(`public${decodeURIComponent(src)}`), `${src} is not in the repo`)
assert.equal(articlePicture(getLegacyPageByPath('/expansion-of-i-66/')), null, 'an article without one gets the road sign')
assert.equal(
  formatLegacyPostDate(posts.find((post) => post.path.startsWith('/sluglines-during-the-national-emergency'))),
  'March 15, 2020',
  'not August 8, the day it was last edited'
)
