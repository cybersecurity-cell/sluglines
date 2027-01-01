// The §10 design system, as it lands on the public marketing surface.
//
// These are source-level assertions, and the reason they are worth having is the
// same reason `tests/public-directory-ui.test.mjs` gives for its own: they pin
// the things a later edit undoes silently. A palette migration fails in a
// specific way — one component keeps the retired colour, one grey slips back
// under the contrast floor, one number gets recomputed in a second place and
// drifts — and none of those turn a page red or throw. They just look slightly
// wrong to someone who is not looking.
//
// What this file does NOT claim: that the page looks good, or that a rendered
// tree is accessible. `tests/e2e/accessibility.spec.ts` runs axe over the real
// DOM and `tests/theme-contrast.test.mjs` runs the ratios. This is the third
// leg — the one that reads the source.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { PAIRS, contrastRatio } from '../scripts/contrast-check.mjs'

const root = process.cwd()
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8')

// The files the §10 redesign migrated.
//
// The first block is the homepage slice (D-62). The second is the rest of the
// public surface: the directory pages, the spot detail page, the legacy archive
// frames, and the marketing pages. Adding a file here is what makes the
// migration enforced rather than hoped — the sky-* and slate-950 scans below
// walk this list, so a page that is not in it is a page that can quietly go
// back.
const REDESIGNED = [
  'src/app/layout.tsx',
  'src/app/page.tsx',
  'src/components/SiteHero.tsx',
  'src/components/CorridorStatusStrip.tsx',
  'src/components/SpotDirectorySection.tsx',
  'src/components/SluggingSteps.tsx',
  'src/components/EtiquetteBand.tsx',
  'src/components/RecentPostsSection.tsx',
  'src/components/Navbar.tsx',

  'src/app/spots/page.tsx',
  'src/app/slug_pickup/page.tsx',
  'src/app/lostfound/page.tsx',
  'src/app/slugging-rules/page.tsx',
  'src/app/how-it-works/page.tsx',
  'src/app/privacy/page.tsx',
  'src/components/SpotSearch.tsx',
  'src/components/SpotDetailLayout.tsx',
  'src/components/SpotQuickFacts.tsx',
  'src/components/SpotUpdates.tsx',
  'src/components/SpotLiveCounts.tsx',
  'src/components/CommunityLinksCard.tsx',
  'src/components/LegacyContentPage.tsx',
  'src/components/PostIndexPage.tsx',
  'src/components/PageParts.tsx',
  'src/app/about-slugging/page.tsx',
  'src/app/about-us/page.tsx',
  'src/app/app/page.tsx',
  'src/app/terms/page.tsx',
  'src/app/search/page.tsx',
  'src/components/ArticleSearch.tsx',
  'src/components/ArticleSearchBox.tsx',

  // The error boundary every route falls back to (issue #134).
  'src/app/error.tsx',
]

const source = Object.fromEntries(REDESIGNED.map((file) => [file, read(file)]))

/**
 * Comments are prose about the code, not the code. A migration note that says
 * "this used to be sky-700" is the opposite of a leftover, and a gate that fails
 * on the explanation is a gate that teaches people to delete the explanation.
 *
 * Line comments are only stripped when they START a line, so the `//` in
 * `https://google.com/maps` survives — those URLs are real behaviour.
 */
function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '')
}

const code = Object.fromEntries(REDESIGNED.map((file) => [file, stripComments(source[file])]))

// --- the retired palette is gone, not merely covered up ---------------------

// `sky-*` was the brand chrome before §10. A migration that leaves one button
// or one active nav pill behind is the half-migrated state this checks for.
// Matched on the utility prefix so `bg-sky-700`, `text-sky-800`, `border-sky-200`
// and `hover:bg-sky-50` are all caught.
for (const [file, text] of Object.entries(code)) {
  const leftovers = [...text.matchAll(/[\w:[-]*\bsky-\d{2,3}\b/g)].map((m) => m[0])
  assert.deepEqual(leftovers, [], `${file}: retired sky-* palette left in a §10-migrated file`)

  assert.equal(
    /\bslate-950\b/.test(text),
    false,
    `${file}: slate-950 is the old ink; §10's is #17202A`
  )
}

// --- the contrast floor, enforced where it actually gets broken -------------

// slate-400 is 2.56:1 on white and 2.45:1 on the §10 ground — below AA for the
// metadata it kept being used for (post dates, county headings, the hero's line
// count). The inverted card that could carry it is gone
// (D-141), so no public file may use it.
for (const [file, text] of Object.entries(code)) {
  assert.equal(
    /\bslate-400\b/.test(text),
    false,
    `${file}: slate-400 is below WCAG AA on both public grounds — slate-500 is the floor`
  )
}

// The contrast gate must actually cover the new palette. Without this, the
// "AA in both themes" claim is a table that never learned about the redesign.
const pairNames = PAIRS.flatMap((pair) => [pair.fg[0], pair.bg[0]])
for (const token of ['ink', 'ground', 'accent', 'slate-500']) {
  assert.equal(
    pairNames.some((name) => name === token || name.startsWith(`${token} (`)),
    true,
    `scripts/contrast-check.mjs does not check the §10 "${token}" colour`
  )
}

// --- §10 tokens are present where the redesign claims them ------------------

// Ink and accent, in the components that carry text and links.
for (const file of [
  'src/components/SiteHero.tsx',
  'src/components/CorridorStatusStrip.tsx',
  'src/components/SpotDirectorySection.tsx',
  'src/app/spots/page.tsx',
  'src/app/slug_pickup/page.tsx',
  'src/app/lostfound/page.tsx',
  'src/app/slugging-rules/page.tsx',
  'src/app/how-it-works/page.tsx',
  'src/app/privacy/page.tsx',
  'src/components/SpotSearch.tsx',
  'src/components/SpotDetailLayout.tsx',
  'src/components/SpotQuickFacts.tsx',
  'src/components/SpotUpdates.tsx',
  'src/components/SpotLiveCounts.tsx',
  'src/components/CommunityLinksCard.tsx',
  'src/components/LegacyContentPage.tsx',
  'src/components/PostIndexPage.tsx',
  'src/components/PageParts.tsx',
  'src/app/about-slugging/page.tsx',
  'src/app/about-us/page.tsx',
  'src/app/app/page.tsx',
  'src/app/error.tsx',
]) {
  assert.match(source[file], /#17202A/, `${file}: missing the §10 ink`)
  assert.match(source[file], /#0B5A3C|#084530|#084530/i, `${file}: missing the §10 highway-green accent`)
}

// --- honesty: the hero cannot invent a count (§10) --------------------------

const hero = code['src/components/SiteHero.tsx']
const page = code['src/app/page.tsx']

// The hero states no number at all (D-141). The strip is the one place on the
// page that prints corridor totals, and it takes the page's own computation.
assert.equal(/statuses|activeSpots|SPOT_LOCATIONS|\d+ active/.test(hero), false, 'the hero makes no claim about counts')
assert.match(page, /const statuses = corridorStatus\(snapshot\)/, 'computed once on the page')
assert.match(page, /<CorridorStatusStrip statuses=\{statuses\}/, 'and handed to the strip')

// The morning peak window is a claim about the world, so it is stated once and
// the same everywhere. The hero previously said "5:30–8:30 AM inbound" beside a
// strip that said 5:30–9:30, plus an afternoon window with no source in the
// repo at all.
const PEAK = /morning peak is (<span[^>]*>)?5:30–9:30/i
for (const file of [
  'src/components/CorridorStatusStrip.tsx',
  'src/components/FastBoard.tsx',
]) {
  assert.match(
    stripComments(read(file)),
    PEAK,
    `${file}: the morning peak window must be the shared 5:30–9:30`
  )
}
assert.equal(
  /3:30|6:30 PM|8:30 AM/.test(hero),
  false,
  'the hero must not state a commute window the repo has no source for'
)

// --- tap targets (§10: >= 44px) ---------------------------------------------

// The two external-link affordances in the directory are icon-only, which makes
// them the smallest touch targets on the public surface.
const directory = code['src/components/SpotDirectorySection.tsx']
assert.equal(
  (directory.match(/h-11 w-11/g) || []).length,
  2,
  'both the community and maps links are 44px square'
)

// Every navbar item — desktop pill, dropdown entry, mobile sheet row, hamburger.
const navbar = code['src/components/Navbar.tsx']
assert.match(navbar, /min-h-\[44px\]/, 'nav items are 44px tall')
assert.match(navbar, /h-11 w-11/, 'the mobile menu toggle is 44px square')
assert.equal(/\bpy-2\.5\b/.test(navbar), false, 'py-2.5 pills are 40px — under the §10 target')

// The hero's box and button.
assert.equal((hero.match(/\bh-14\b/g) || []).length, 2, 'both hero controls are 56px tall')
// --- the archive list does not print the same title three times -------------

// A migrated page's `bodyText` opens with its own H1, the "Home" breadcrumb, and
// the H1 again, and `summarizeLegacyPost` used to return the head of that. Since
// D-139 it returns the article's own words. The home page list stays title and
// date: its small extract (issue #144) carries no summary.
const { getRecentLegacyPosts, summarizeLegacyPost } = await import('../src/lib/legacy-posts.ts')
const sample = getRecentLegacyPosts(3)
assert.equal(sample.length, 3, 'the homepage shows three archive entries')
for (const post of sample) {
  const bareTitle = post.title.replace(/\s*\|\s*Sluglines$/, '')
  assert.equal(
    summarizeLegacyPost(post, 140).startsWith(bareTitle),
    false,
    `${post.path}: the summary repeats the title beside it`
  )
}
assert.equal(
  /summarizeLegacyPost/.test(code['src/components/RecentPostsSection.tsx']),
  false,
  'the home page list shows title and date only'
)

// --- the shared component classes moved with the page that uses them --------

// `.btn-primary`, `.btn-secondary` and `.section-label` live in globals.css and
// are used by exactly one page, `/how-it-works`. That is what made them safe to
// migrate in a slice scoped out of the authenticated surface, and it is the fact
// most likely to stop being true — the day a login screen reaches for
// `.btn-primary`, this assertion is the one that notices.
const globals = stripComments(read('src/app/globals.css'))
const SHARED_CLASSES = ['btn-primary', 'btn-secondary', 'section-label']

const classUsers = REDESIGNED.concat([
  'src/app/login/page.tsx',
  'src/app/verify/page.tsx',
  'src/app/onboarding/page.tsx',
  'src/app/dashboard/page.tsx',
  'src/components/LoginForm.tsx',
  'src/components/VerifyForm.tsx',
  'src/components/OnboardingForm.tsx',
  'src/components/CheckInStatusPanel.tsx',
  'src/app/board/page.tsx',
  'src/components/PostSeatForm.tsx',
  'src/components/ReserveSeatButton.tsx',
  'src/components/BoardActionButton.tsx',
]).filter((file) => fs.existsSync(path.join(root, file)))

for (const file of classUsers) {
  for (const className of SHARED_CLASSES) {
    const used = new RegExp(`\\b${className}\\b`).test(stripComments(read(file)))
    if (!used) continue
    assert.equal(
      file,
      'src/app/how-it-works/page.tsx',
      `${file} uses .${className}, which is painted for the light §10 surface. ` +
        'If an authenticated screen needs it, the class has to be split rather than shared.'
    )
  }
}

// Those three classes carry the §10 accent rather than the retired sky brand.
for (const className of SHARED_CLASSES) {
  const block = new RegExp(`\\.${className}\\s*\\{([\\s\\S]*?)\\}`).exec(globals)
  assert.ok(block, `globals.css must still define .${className}`)
  assert.equal(
    /sky-\d{2,3}/.test(block[1]),
    false,
    `.${className}: still painted from the retired sky brand`
  )
  assert.match(block[1], /#0B5A3C/i, `.${className}: missing the §10 accent`)
}

// The legacy WordPress body renders inside LegacyContentPage, so its link and
// button colours are part of the public surface. #0369a1 is sky-700 in hex —
// the same retired brand, written in a form the utility scan above cannot see.
assert.equal(
  /#0369a1/i.test(globals),
  false,
  'globals.css: #0369a1 is sky-700 — the retired brand surviving as a raw hex in .legacy-content'
)

// --- `:root` is the §10 light set (issue #134) -------------------------------

// `<main>` is `min-h-screen` and paints nothing, so on a page shorter than the
// screen whatever `--bg` holds is what fills the rest of it. While `:root` held
// the legacy dark shell that was 300-600px of near-black under /board, /login,
// /lostfound and the 404, on pages that were individually fully migrated.
const rootBlocks = [...globals.matchAll(/:root\s*\{([\s\S]*?)\}/g)]
assert.equal(rootBlocks.length, 1, 'globals.css declares its tokens on :root exactly once')
const rootTokens = Object.fromEntries(
  [...rootBlocks[0][1].matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])
)

for (const [name, value] of [
  ['bg', '#FAFAF8'],
  ['text', '#17202A'],
  ['accent', '#0B5A3C'],
]) {
  assert.equal(rootTokens[name]?.toUpperCase(), value, `:root --${name} must be §10's ${value}`)
}

// A ground is light when black on it is far clear of AA; the old three were
// 1.1-1.3:1. Stated as a property so a new dark hex fails, not only the old one.
for (const name of ['bg', 'surface', 'surface-2']) {
  assert.ok(
    contrastRatio('#000000', rootTokens[name]) > 15,
    `:root --${name} (${rootTokens[name]}) is a dark ground, and it shows below every short page`
  )
}

// §10's role tones, under §10's names.
for (const name of ['driver', 'rider', 'urgent']) {
  assert.match(rootTokens[name] ?? '', /^#[0-9a-f]{6}$/i, `:root is missing §10's --${name}`)
}
assert.match(globals, /body\s*\{[^}]*background:\s*var\(--bg\)/, 'the body paints its own ground from the token')

// rgb(99,179,237) is #63b3ed, the dark shell's sky accent, as it was written into
// the grid overlay, the card shadow and the scrollbar.
assert.equal(/99,\s*179,\s*237|#63b3ed/i.test(globals), false, 'globals.css: the dark shell\'s sky accent is still painted somewhere')

// The header and footer are black because the logo's "slug" letters are white
// (D-141), so everything printed on them is white too.
const footer = /<footer[\s\S]*<\/footer>/.exec(code['src/app/layout.tsx'])?.[0] ?? ''
assert.match(footer, /<footer className="[^"]*\bbg-black text-white"/, 'the footer is the ground the logo needs')
assert.match(code['src/components/Navbar.tsx'], /<nav [^>]*\bbg-black text-white"/, 'and so is the header')
assert.equal(/text-\[#17202A\]|text-slate-|var\(--muted\)/.test(footer), false, 'layout.tsx: dark text on the black footer is invisible')

// --- §10's role tones: `--driver` is blue, and specifically not sky ----------

// Every surface that distinguishes rider from driver states it in the same two
// colours. Sky was the retired brand, so reusing it for the driver role would
// have kept the palette alive under a new name (the reason CorridorStatusStrip
// gives for blue-800). Each of these pairs a tone with a visible text label, so
// the roles never depend on colour — the labels are asserted here too, because
// that is the WCAG 1.4.1 half.
for (const file of [
  'src/components/CorridorStatusStrip.tsx',
  'src/components/SpotLiveCounts.tsx',
]) {
  const text = code[file]
  assert.match(text, /tone === 'rider'/, `${file}: no rider/driver tone split`)
  assert.match(text, /\bamber-\d{2,3}\b/, `${file}: the rider tone must be §10's amber`)
  assert.match(text, /\bblue-\d{2,3}\b/, `${file}: the driver tone must be §10's blue`)
  assert.match(text, /Riders waiting/, `${file}: the rider count must carry its label`)
  assert.match(text, /Driver offers/, `${file}: the driver count must carry its label`)
}

// The two rule cards wear the sign's green and the old site's blue (D-141); the
// amber and blue role tones stay with the counts.
const rules = code['src/app/slugging-rules/page.tsx']
for (const label of ['For riders', 'For drivers']) {
  assert.match(rules, new RegExp(label), `/slugging-rules: "${label}" is what carries the role, not the tone`)
}

// --- honesty: /how-it-works cannot outrun its sources (§10) ------------------

const howItWorks = stripComments(read('src/app/how-it-works/page.tsx'))

// The canonical peak windows are 05:30–09:30 and 15:00–19:00 ET (rev. 6 §12) —
// the denominator every corridor count is bucketed into. This page stated
// "6 AM to 9 AM" and "4 PM to 7 PM", disagreeing with the four components that
// print the morning window and with the architecture doc for the afternoon one.
assert.match(
  howItWorks,
  /5:30–9:30/,
  '/how-it-works: the morning peak must be the shared 5:30–9:30'
)
assert.match(
  howItWorks,
  /3:00–7:00/,
  '/how-it-works: the afternoon peak must be the canonical 15:00–19:00'
)
for (const wrong of ['6 AM to 9 AM', '4 PM to 7 PM']) {
  assert.equal(
    howItWorks.includes(wrong),
    false,
    `/how-it-works: "${wrong}" contradicts the canonical peak windows`
  )
}

// Nothing in this repo measures a safety record, and this is the page a
// first-time rider reads before getting into a stranger's car.
assert.equal(
  /safety record/i.test(howItWorks),
  false,
  '/how-it-works: a safety record is a measurement, and nothing here measures one'
)

// Live counts are not switched on, and even switched on they are rider and
// driver counts — nothing on this site measures a wait.
assert.equal(
  /wait times?/i.test(howItWorks),
  false,
  '/how-it-works: the site has no wait-time measurement to promise'
)

// The 1975 start date IS sourced — the legacy About Slugging page — so the fix
// kept it rather than deleting the whole answer.
assert.match(howItWorks, /1975/, '/how-it-works: the sourced start date should survive the correction')

// --- /slugging-rules-and-etiquette cannot drift from /slugging-rules --------

// It is a re-export, not a copy, which is why migrating one migrated both. A
// later edit that inlines a second copy of the page would be a second palette
// to keep in step, and this is where that gets noticed.
const etiquette = stripComments(read('src/app/slugging-rules-and-etiquette/page.tsx'))
assert.match(
  etiquette,
  /export\s*\{[^}]*\}\s*from\s*'@\/app\/slugging-rules\/page'/,
  '/slugging-rules-and-etiquette must re-export /slugging-rules rather than copy it'
)

// --- tap targets on the rest of the public surface --------------------------

// The CTAs and links this slice migrated, all of which were under 44px.
for (const file of [
  'src/app/lostfound/page.tsx',
  'src/app/privacy/page.tsx',
  'src/components/SpotDetailLayout.tsx',
  'src/components/SpotLiveCounts.tsx',
  'src/components/LegacyContentPage.tsx',
  'src/app/error.tsx',
]) {
  assert.match(code[file], /min-h-\[44px\]/, `${file}: its controls must meet §10's 44px floor`)
}

// The two shared button classes, which `/how-it-works` renders as its only CTAs.
for (const className of ['btn-primary', 'btn-secondary']) {
  const block = new RegExp(`\\.${className}\\s*\\{([\\s\\S]*?)\\}`).exec(globals)
  assert.match(block[1], /min-h-\[44px\]/, `.${className}: was 40px, under the §10 target`)
}

// --- the two typefaces are wired, and there are only two (D-141) -------------

const layoutCode = code['src/app/layout.tsx']
assert.match(layoutCode, /Overpass\([^)]*variable: '--font-heading'/, 'headings use the highway-sign face')
assert.match(layoutCode, /Source_Sans_3\([^)]*variable: '--font-body'/, 'text uses the reading face')
assert.match(globals, /\.h-display\s*\{[^}]*var\(--font-heading\)/)
assert.match(globals, /body\s*\{[^}]*var\(--font-body\)/)
for (const [file, text] of Object.entries(code)) {
  assert.equal(/\bfont-mono\b/.test(text), false, `${file}: the third typeface is retired`)
}

console.log(
  `public surface tokens: ${REDESIGNED.length} migrated files, no sky-* leftovers, ` +
    `${PAIRS.length} contrast pairs, tap targets >= 44px`
)
