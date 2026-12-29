// Article search at /search — Docs/DECISIONS.md D-138.

import { strict as assert } from 'node:assert'
import { articleEntries, articleTexts } from '../src/lib/article-index.ts'
import { searchArticles } from '../src/lib/article-search.ts'
import { LEGACY_SITE_INVENTORY, getLegacyRouteForPath } from '../src/lib/legacy-content.ts'

const articles = articleEntries()
const texts = articleTexts()
const find = (query) => searchArticles(articles, texts, query).map(({ article }) => article.path)

// --- every article is there, and only the article ---------------------------

assert.equal(articles.length, LEGACY_SITE_INVENTORY.routes.filter((route) => route.kind === 'post').length)
assert.equal(articles[0].date, 'Apr 25, 2021', 'newest first')
for (const { path, title } of articles) {
  assert.ok(getLegacyRouteForPath(path), `${path} opens`)
  assert.doesNotMatch(title, /[|-] Sluglines$/, `${path}: the page-title ending is not part of the headline`)
  assert.doesNotMatch(
    texts[path],
    /insert_php|&[lr]aquo;|Leave a Reply|Uncategorized/,
    `${path}: page furniture would match nearly every search`
  )
}

// A reader's comment, with their name, is not made searchable.
assert.deepEqual(find('robertsterbutzel'), [])

// --- the rule ---------------------------------------------------------------

const sample = [
  { path: '/a', title: 'Parking news', date: '', summary: 'A lot opens' },
  { path: '/b', title: 'Pentagon tolls', date: '', summary: 'Rates change' },
]
const words = { '/a': 'The lot near the Pentagon has L’Enfant buses', '/b': 'Rates change on Monday' }
const run = (query) => searchArticles(sample, words, query).map(({ article }) => article.path)

assert.deepEqual(run(''), ['/a', '/b'], 'no words, no filter')
assert.deepEqual(run('   '), ['/a', '/b'])
assert.deepEqual(run('PENTAGON'), ['/b', '/a'], 'a title match leads')
assert.deepEqual(run('pentagon rates'), ['/b'], 'every word has to match')
assert.deepEqual(run("l'enfant"), ['/a'], 'a straight apostrophe finds a curly one')
assert.deepEqual(run('zzz'), [])
assert.deepEqual(run('.*'), [], 'the query is text, not a pattern')

const [match] = searchArticles(sample, words, 'buses')
assert.match(match.excerpt, /buses/, 'the excerpt shows the word that matched')
assert.deepEqual(searchArticles(sample, {}, 'tolls').map(({ article }) => article.path), ['/b'], 'titles work before the text loads')

console.log(`article-search: ${articles.length} articles, all assertions passed`)
