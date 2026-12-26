// Issue #142 — claims the site makes that must stay true, pinned in source:
// the README describes this stack and not the 2018 counter app; the /app page
// says what it is; the footer offers only routes that exist under the names
// they have; the home page's metadata says what the site is; /blog and /news
// are two views of the archive, not one list under two names; Docs/intent/
// exists with one file per feature in flight.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { getRelatedLegacyPosts, isNewsPost } from '../src/lib/legacy-posts.ts'

const root = process.cwd()
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')

// --- README ----------------------------------------------------------------------
const readme = read('README.md')
for (const stale of ['Next.js 14', 'real-time subscriptions', 'iOS and Android apps', 'React Native', 'spot_status', 'RealTimeBoard', 'reset_daily_counts']) {
  assert.equal(readme.includes(stale), false, `README must not claim "${stale}"`)
}
assert.match(readme, /Next\.js 16/, 'the README names the framework version the lockfile has')
assert.match(readme, /React 19/, 'and the React major the lockfile has')
assert.match(readme, /No mobile app/, 'the README says there is no mobile app')
assert.match(readme, /No live updates/, 'the README says there is no Realtime')
assert.match(readme, /AGENTS\.md/, 'the README points at the contract')
for (const gate of ['npm run test', 'npm run lint', 'npm run typecheck', 'npm run build', 'npm run sql:check', 'npm run e2e']) {
  assert.ok(readme.includes(gate), `the README lists the gate ${gate}`)
}
assert.equal(/bwpguotjzczmieeepczf/.test(readme), false, 'the README never prints the production project ref')

// The README's applied-migration boundary, measured rather than transcribed.
// It read "every migration after `0026`" while `0026_revoke_anon_execute.sql`
// had never reached production, so the sentence advertised one more applied
// migration than the repo has. Deriving the ordinal from the headers is what
// stops it drifting again the next time a migration is applied.
//
// The boundary this measures is the *production* one — `applied` below filters
// on `APPLIED: production`. D-100 and D-120 record the preview ledger: `0026`–`0035`
// carry `APPLIED: preview`: rehearsed on `xqonrogwwytkmqfinszp`, run on no
// production target. The README says "not applied to production" for that
// reason, and the next-ordinal check below reads the same way.
const migrationDir = path.join(root, 'supabase/migrations')
const applied = fs
  .readdirSync(migrationDir)
  .filter((name) => /^\d{4}_.*\.sql$/.test(name))
  .sort()
  .filter((name) => /^--\s*APPLIED:\s*production\b/m.test(read(`supabase/migrations/${name}`)))
assert.ok(applied.length > 0, 'some migration is applied to production, or this check means nothing')
const lastApplied = applied.at(-1).slice(0, 4)
assert.match(
  readme,
  new RegExp(`Every migration after \\\`${lastApplied}\\\` is written and not applied to production`),
  `the README must name ${lastApplied} — the highest APPLIED: production ordinal — as the boundary`
)
// ...and the next one up has genuinely not reached production, so "after" is the
// right word. `preview` is allowed and `production` is not: a production claim
// here would mean the boundary itself is wrong.
const next = String(Number(lastApplied) + 1).padStart(4, '0')
const nextFile = fs.readdirSync(migrationDir).find((name) => name.startsWith(`${next}_`))
if (nextFile) {
  assert.match(
    read(`supabase/migrations/${nextFile}`),
    /^--\s*APPLIED:\s*(?:no|preview)\b/m,
    `${nextFile} must not be APPLIED: production for the README's boundary sentence to be true`
  )
}

// --- README: the freshness claim matches the data path ----------------------
//
// The counts are read on the request that renders the page (`force-dynamic` on
// `/`, `/spots/[slug]` and `/dashboard`) and `/board` re-renders itself on the
// `LiveUpdated` poll while its tab is visible. Neither is a browser
// subscription, and the README must not read as though it were — the words it
// uses for this are the words the UI uses.
assert.match(readme, /current as of the page load/, 'the README says when a public count was read')
assert.match(readme, /fresh on page load/, 'and says it again where it lists what is missing')
assert.match(readme, /30-second poll while its tab is visible/, 'the board poll is described as what it is')
assert.match(readme, /no Supabase Realtime subscription anywhere in this code/, 'and as what it is not')
for (const invented of ['real-time updates', 'live feed', 'updates automatically', 'websocket', 'WebSocket']) {
  assert.equal(readme.includes(invented), false, `README must not claim "${invented}"`)
}

// --- README: the route structure, and the two boards that are not one --------
for (const route of ['`/board`', '`/dashboard`', '`/login` → `/verify` → `/onboarding`', '`/spots/[slug]`', '`/[...legacyPath]`']) {
  assert.ok(readme.includes(route), `the README names ${route}`)
}
assert.match(
  readme,
  /`\/dashboard` and `\/board` are two different screens and not two names for one/,
  'the README distinguishes the member screen from the coordination board'
)
assert.match(readme, /Signed-in; a signed-out visitor is redirected to `\/login`/, '/dashboard redirects — it is a guard, not a render')
assert.match(readme, /sign-in prompt in place, not a redirect/, '/board renders the signed-out state instead')

// --- README: every repo path it names resolves ------------------------------
//
// This is here because the README told a reader to `cp .env.example .env.local`
// for months and no such file has ever been committed. A path in a living doc
// is a claim like any other.
const README_PATH = /`([A-Za-z0-9_./-]+\.(?:md|json|ts|tsx|mjs|sql)|[A-Za-z0-9_.-]+\/)`/g
const namedPaths = [...new Set([...readme.matchAll(README_PATH)].map((match) => match[1]))]
assert.ok(namedPaths.length >= 8, `expected the README to still name the project's files, found ${namedPaths.length}`)
for (const relativePath of namedPaths) {
  assert.equal(
    fs.existsSync(path.join(root, relativePath)),
    true,
    `the README names \`${relativePath}\`, which does not exist in this repo`
  )
}

// --- /app: preserved, and says so ------------------------------------------------
const appPage = read('src/app/app/page.tsx')
assert.match(appPage, /notice="This page is preserved from the 2018 Sluglines site\. The iOS and Android apps it describes are no longer maintained or available\./, '/app carries a present-tense qualifier')
const legacyPage = read('src/components/LegacyContentPage.tsx')
assert.match(legacyPage, /notice\?: string/, 'LegacyContentPage accepts a notice')
assert.match(legacyPage, /role="note"/, 'and renders it as a note above the preserved body')
assert.match(legacyPage, /dangerouslySetInnerHTML=\{\{ __html: safeContentHtml \}\}/, 'the body itself is still the migrated HTML, unedited')

// --- footer ----------------------------------------------------------------------
const layout = read('src/app/layout.tsx')
assert.equal(/REGISTER/.test(layout), false, 'phone sign-in has no separate registration; the footer must not advertise one')
assert.equal(/metroshutdown-2019/.test(layout), false, 'a 2019 event is not a quick link')
assert.match(layout, /href="\/lostfound"/, 'Lost & Found is the quick link in its place')
assert.match(layout, /href="mailto:admin@sluglines\.com"/, 'the contact address is a mailto link')
assert.match(layout, /SIGN IN/, 'the footer names the one identity action the site has')

// Every outbound link the footer offers is https. The legacy inventory's
// `socialLinks` carried `http://facebook.com/sluglines` and the rebuilt footer
// inherited it, alone among the three. The inventory keeps its original value;
// this footer is current copy and does not ship an http:// link.
const footerOutbound = [...layout.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1])
assert.ok(footerOutbound.length >= 3, 'the footer still carries its outbound links')
assert.deepEqual(
  footerOutbound.filter((url) => url.startsWith('http://')),
  [],
  'no footer link uses http://'
)

// --- home metadata ---------------------------------------------------------------
const home = read('src/app/page.tsx')
assert.match(home, /HOME_TITLE = 'Sluglines - Slug lines and HOV-3 carpools in Northern Virginia'/, 'the home title says what the site is')
assert.equal(/title: 'Sluglines - Connecting drivers and riders for better commute'/.test(home), false, 'the legacy tagline is not the page title')
assert.match(home, /\.\.\.homeArchive\.metadata,/, 'canonical and Open Graph shape still come from the legacy metadata builder, through the extract tests/home-archive.test.mjs pins to it')
assert.match(home, /\.\.\.homeArchive\.metadata\.openGraph,/, 'the Open Graph url, site name and type are kept')

const dashboard = read('src/app/dashboard/page.tsx')
assert.equal(/live rider and driver counts/.test(dashboard), false, 'the dashboard counts are per-request aggregates, not live')

// --- blog vs news ---------------------------------------------------------------
const news = getRelatedLegacyPosts('news', 1000)
const blog = getRelatedLegacyPosts('blog', 1000)
assert.ok(news.length >= 6, `news must still have a page of posts, got ${news.length}`)
assert.ok(blog.length >= 6, `blog must still have a page of posts, got ${blog.length}`)
const newsPaths = new Set(news.map((post) => post.path))
assert.equal(blog.some((post) => newsPaths.has(post.path)), false, 'no post appears on both /blog and /news')
assert.ok(news.every(isNewsPost) && blog.every((post) => !isNewsPost(post)), 'the split is exactly isNewsPost')
assert.ok(news.some((post) => /metro/i.test(post.title)), 'Metro work is news')

// --- the duplicate rules path is an alias, deliberately ---------------------------
assert.match(read('src/app/slugging-rules-and-etiquette/page.tsx'), /export \{ metadata, default \} from '@\/app\/slugging-rules\/page'/, 'the legacy rules URL is served as an alias of the one page, not a second copy')

// --- Docs/intent ----------------------------------------------------------------
const intentDir = path.join(root, 'Docs/intent')
assert.equal(fs.existsSync(intentDir), true, 'Docs/intent/ exists (AGENTS.md: one file per feature in flight)')
const intents = fs.readdirSync(intentDir).filter((name) => name.endsWith('.md'))
assert.ok(intents.length >= 3, `expected the three features in flight, got ${intents.length}`)
for (const name of intents) {
  const doc = read(`Docs/intent/${name}`)
  for (const heading of ['## Why', '## Decisions', '## Invariants', '## Done']) {
    assert.ok(doc.includes(heading), `Docs/intent/${name} carries the ${heading} section AGENTS.md asks for`)
  }
  assert.match(doc, /\*Rejected:\*/, `Docs/intent/${name} records rejected alternatives`)
}

console.log('site-claims: ok')
