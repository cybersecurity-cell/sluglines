// The §10 design system, as it lands on the AUTHENTICATED surface.
//
// `tests/public-surface-tokens.test.mjs` is the same gate for the marketing
// pages, and its header explains why a source-level assertion is worth having
// for a palette: the migration fails in a specific way — one component keeps the
// retired colour, one grey slips under the contrast floor, one control stays
// 40px — and none of those turn a page red or throw.
//
// This file exists because that gate deliberately stopped at the sign-in wall.
// D-63's handoff (`Docs/2026-09-01-handoff-public-surface-rest.md`) recorded
// `/login`, `/verify`, `/onboarding`, `/dashboard` and `FastBoard` as "keeping
// their sky-blue exactly as it was", including `--driver` as `sky-900` — "the
// one §10 semantic mismatch knowingly left in the tree", to "move with the
// authenticated surface, not before it". This is that move, and this is the
// gate that keeps it moved.
//
// What this file does NOT claim: that these screens look good, or that a
// rendered tree is accessible. `tests/e2e/accessibility.spec.ts` runs axe over
// the real DOM (`/login` is in its route list), `tests/theme-contrast.test.mjs`
// runs the ratios, and `tests/a11y-surface.test.mjs` owns the #141 findings.
// This is the third leg — the one that reads the source.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { PAIRS, contrastRatio } from '../scripts/contrast-check.mjs'

const root = process.cwd()
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8')

// Every file the five authenticated routes render. `FastBoard`, `CheckInStatus-
// Panel`, `CheckOutButton` are imported by `/dashboard` and nothing else;
// `SignInUnavailable` by `/login` and `/verify` only. `/board` and its three
// components joined in issue #134, the last surface on the retired palette.
const AUTHENTICATED = [
  'src/app/login/page.tsx',
  'src/app/verify/page.tsx',
  'src/app/onboarding/page.tsx',
  'src/app/dashboard/page.tsx',
  'src/components/LoginForm.tsx',
  'src/components/VerifyForm.tsx',
  'src/components/OnboardingForm.tsx',
  'src/components/CheckInStatusPanel.tsx',
  'src/components/FastBoard.tsx',
  'src/components/CheckOutButton.tsx',
  'src/components/SignInUnavailable.tsx',
  'src/components/TurnstileWidget.tsx',
  'src/app/board/page.tsx',
  'src/components/PostSeatForm.tsx',
  'src/components/ReserveSeatButton.tsx',
  'src/components/BoardActionButton.tsx',
]

const source = Object.fromEntries(AUTHENTICATED.map((file) => [file, read(file)]))

/**
 * Same rule the public gate uses, and for the same reason: a migration note that
 * says "this used to be sky-700" is the opposite of a leftover, and a gate that
 * fails on the explanation teaches people to delete the explanation. Line
 * comments are only stripped when they START a line, so a `//` inside a URL
 * survives.
 */
function stripComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^[ \t]*\/\/.*$/gm, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
}

const code = Object.fromEntries(AUTHENTICATED.map((file) => [file, stripComments(source[file])]))

// --- the retired palette is gone, not merely covered up ---------------------

for (const [file, text] of Object.entries(code)) {
  const leftovers = [...text.matchAll(/[\w:[-]*\bsky-\d{2,3}\b/g)].map((m) => m[0])
  assert.deepEqual(leftovers, [], `${file}: retired sky-* palette left on an authenticated surface`)

  assert.equal(
    /\bslate-950\b/.test(text),
    false,
    `${file}: slate-950 is the old ink; §10's is #17202A`
  )
}

// The same brand written as a raw hex, which the utility scan above cannot see.
// `.legacy-content`'s #0369a1 was exactly this on the public side, and these
// screens use arbitrary-value utilities (`text-[#17202A]`) throughout, so a hex
// leftover is the likelier shape of the regression here than a utility one.
const SKY_HEX = ['#f0f9ff', '#e0f2fe', '#bae6fd', '#7dd3fc', '#38bdf8', '#0ea5e9', '#0284c7', '#0369a1', '#075985', '#0c4a6e', '#082f49']
for (const [file, text] of Object.entries(code)) {
  for (const hex of SKY_HEX) {
    assert.equal(
      text.toLowerCase().includes(hex),
      false,
      `${file}: ${hex} is the retired sky brand surviving as a raw hex`
    )
  }
}

// --- the contrast floor -----------------------------------------------------

// slate-400 is 2.56:1 on white and 2.45:1 on the §10 ground. Nothing on the
// authenticated surface inverts onto ink, so unlike the public surface there is
// no file here that may use it at all.
for (const [file, text] of Object.entries(code)) {
  assert.equal(
    /\bslate-400\b/.test(text),
    false,
    `${file}: slate-400 is below WCAG AA on every ground these screens use — slate-500 is the floor`
  )
}

// --- §10 tokens are present where the migration claims them -----------------

// Ink and accent, in every file that carries text or a control of its own.
// `CheckOutButton` is a dark-ground button and `SignInUnavailable` is the red
// failure state; neither paints ink or accent. `ReserveSeatButton` is an accent
// button with no ink, `TurnstileWidget` an accent link on slate text with no ink,
// and `BoardActionButton` an ink one with no accent. All are excluded
// by name rather than by a loop that quietly skips them.
const NEITHER = ['src/components/CheckOutButton.tsx', 'src/components/SignInUnavailable.tsx']
const NO_INK = [...NEITHER, 'src/components/ReserveSeatButton.tsx', 'src/components/TurnstileWidget.tsx']
const NO_ACCENT = [...NEITHER, 'src/components/BoardActionButton.tsx']
for (const file of AUTHENTICATED.filter((name) => !NO_INK.includes(name))) {
  assert.match(code[file], /#17202A/, `${file}: missing the §10 ink`)
}
for (const file of AUTHENTICATED.filter((name) => !NO_ACCENT.includes(name))) {
  assert.match(code[file], /#0B5A3C|#084530|#084530/i, `${file}: missing the §10 highway-green accent`)
}

// The pre-§10 scaffolding went with the brand colour. `bg-slate-50` was the
// hero band on all four routes and the table head on the board; `border-slate-
// 200` was every divider. §10's are the #FAFAF8 ground and the stone neutrals,
// which is what the public surface uses — leaving the slate ones behind would be
// §10 ink on a pre-§10 ground, which is the half-migrated state this catches.
for (const file of [
  'src/app/login/page.tsx',
  'src/app/verify/page.tsx',
  'src/app/onboarding/page.tsx',
  'src/app/dashboard/page.tsx',
  'src/components/CheckInStatusPanel.tsx',
  'src/components/FastBoard.tsx',
  'src/app/board/page.tsx',
  'src/components/PostSeatForm.tsx',
  'src/components/ReserveSeatButton.tsx',
  'src/components/BoardActionButton.tsx',
]) {
  assert.equal(/\bbg-slate-50\b/.test(code[file]), false, `${file}: slate-50 is the pre-§10 ground; §10's is #FAFAF8`)
  assert.equal(/\bborder-slate-200\b/.test(code[file]), false, `${file}: slate-200 dividers are pre-§10; the neutral is stone`)
}

// All four route shells wear the same §10 hero band the public pages do.
for (const file of [
  'src/app/login/page.tsx',
  'src/app/verify/page.tsx',
  'src/app/onboarding/page.tsx',
  'src/app/dashboard/page.tsx',
]) {
  assert.match(code[file], /bg-white text-\[#17202A\]/, `${file}: the page ground is white over §10 ink`)
  assert.match(code[file], /border-b border-stone-200 bg-\[#FAFAF8\]/, `${file}: the hero band is the §10 ground`)
  assert.match(code[file], /uppercase tracking-wide text-\[#0B5A3C\]/, `${file}: the eyebrow is the §10 accent, not the retired brand`)
}

// `/board` has no hero band — it opens on the corridor name — but its shell, its
// section eyebrows and its success notices are the same ones. Emerald was that
// notice's old ground; §10 has one green.
const boardPage = code['src/app/board/page.tsx']
assert.match(boardPage, /bg-white text-\[#17202A\]/, '/board: the page ground is white over §10 ink')
assert.equal(
  (boardPage.match(/uppercase tracking-wide text-\[#0B5A3C\]/g) || []).length,
  3,
  '/board: the Yours, Open offers and Post a seat eyebrows are the §10 accent'
)
for (const file of ['src/app/board/page.tsx', 'src/components/PostSeatForm.tsx']) {
  assert.equal(/\bemerald-\d{2,3}\b/.test(code[file]), false, `${file}: success notices use the §10 accent tint, not emerald`)
}

// --- the contrast gate actually covers what these screens render ------------

// Without this, "AA on the authenticated surface" is a table that never learned
// about the sign-in screens. Each pair is named as the UI renders it; the ratio
// is recomputed here rather than trusted from the table.
const REQUIRED_PAIRS = [
  ['ink', 'white'],
  ['ink', 'ground'],
  ['slate-700', 'ground'],
  ['slate-600', 'ground'],
  ['slate-800', 'ground'],
  ['accent', 'white'],
  ['accent', 'ground'],
  ['white', 'accent'],
  ['accent-link-hover', 'white'],
  ['ink', 'accent-tint'],
  ['accent-link-hover', 'accent-tint'],
  ['slate-700', 'accent-tint (you-are-here row)'],
  ['slate-600', 'accent-tint'],
  ['amber-900 (--rider numeral)', 'white'],
  ['blue-900 (--driver numeral)', 'white'],
  ['amber-900 (--rider numeral)', 'accent-tint (you-are-here row)'],
  ['blue-900 (--driver numeral)', 'accent-tint (you-are-here row)'],
  ['stone-500 (input border)', 'white'],
  ['accent (focus ring)', 'white'],
  ['slate-500', 'white'],
  ['white', 'accent-hover'],
  ['red-900', 'red-50'],
  ['red-800', 'white'],
  ['red-800', 'red-50'],
]

for (const [fg, bg] of REQUIRED_PAIRS) {
  const pair = PAIRS.find((candidate) => candidate.fg[0] === fg && candidate.bg[0] === bg)
  assert.ok(pair, `scripts/contrast-check.mjs does not check "${fg}" on "${bg}", which the authenticated surface renders`)
  const bar = pair.large ? 3 : 4.5
  assert.ok(
    contrastRatio(pair.fg[1], pair.bg[1]) >= bar,
    `${fg} on ${bg} is below ${bar}:1 and these screens render it`
  )
}

// The accent is a 5.07:1 white-on-green button and a 4.45:1 green-on-tint icon
// plate. Text on the accent tint therefore takes the darker #084530, exactly as
// the public surface settled it — the resent-code notice and the board's
// "You are here" badge are the two places this surface puts text near that tint.
assert.equal(
  /bg-\[#EAF2ED\][^"']*text-\[#0B5A3C\]/.test(code['src/components/VerifyForm.tsx']),
  false,
  'VerifyForm: #0B5A3C on the accent tint is 4.45:1 — text on that ground is #084530'
)

// --- tap targets (§10: >= 44px) ---------------------------------------------

// Every submit on the identity flow. All three were `py-3` only, which happens
// to compute to 44-48px — "happens to" being the problem: a later `text-sm` or a
// padding tidy-up silently drops them under the floor, and nothing would notice.
for (const file of [
  'src/components/LoginForm.tsx',
  'src/components/VerifyForm.tsx',
  'src/components/OnboardingForm.tsx',
]) {
  assert.match(
    code[file],
    /min-h-\[44px\][^"']*bg-\[#0B5A3C\]/,
    `${file}: the submit is a 44px §10-accent button`
  )
}

// `/verify`'s resend was the worst target on the authenticated surface: a bare
// `w-full text-center text-sm` button, so a 20px-tall tap area on the control a
// rider reaches for when the code has not arrived.
const verifyForm = code['src/components/VerifyForm.tsx']
assert.match(
  verifyForm,
  /flex min-h-\[44px\] w-full items-center justify-center/,
  'VerifyForm: the resend control is 44px tall, not a 20px line of text'
)
assert.equal((verifyForm.match(/min-h-\[44px\]/g) || []).length, 2, 'both of /verify\'s buttons meet the floor')

// `/board`'s submits: the post form, the reserve button, and the cancel / release /
// withdraw buttons.
assert.match(code['src/components/PostSeatForm.tsx'], /min-h-\[44px\][^"']*bg-\[#0B5A3C\]/, 'PostSeatForm: the submit is a 44px §10-accent button')
assert.match(code['src/components/ReserveSeatButton.tsx'], /min-h-\[44px\][^"']*bg-\[#0B5A3C\]/, 'ReserveSeatButton: a 44px §10-accent button')
assert.match(code['src/components/BoardActionButton.tsx'], /inline-flex min-h-\[44px\]/, 'BoardActionButton: 44px')

// And `/board`'s two Retry controls, which the sweep above missed because they
// are not submits: both were bare inline buttons inside the message they belong
// to, so each inherited that message's line box and nothing else — 20px in
// `PostSeatForm`'s `text-sm` alert and 16px in `ReserveSeatButton`'s `text-xs`
// one, measured in Chromium at a 393px viewport for #203. That is the smallest
// pair of targets on the authenticated surface, on the control a rider reaches
// for when the signal drops at the curb, so they take §10's 44px rather than
// WCAG 2.5.8's 24px floor.
//
// Anchored to `handleRetry` rather than to a class string anywhere in the file:
// both components already carry a compliant 44px primary button, so an
// unanchored `min-h-[44px]` match would keep passing with the retry back at
// text height.
for (const [file, lineBox] of [
  ['src/components/PostSeatForm.tsx', '20px'],
  ['src/components/ReserveSeatButton.tsx', '16px'],
]) {
  assert.match(
    code[file],
    /onClick=\{handleRetry\}[^>]*?className="[^"]*\binline-flex min-h-\[44px\] min-w-\[44px\] items-center\b/,
    `${file}: the Retry control is a 44px target, not the ${lineBox} line of text it was (#203)`
  )
}

// The dashboard's own controls: the checkout button and the panel's two
// standalone links, which were `inline-block text-sm` — 20px.
assert.match(
  code['src/components/CheckOutButton.tsx'],
  /inline-flex min-h-\[44px\]/,
  'CheckOutButton: the one-tap checkout is 44px'
)
const panel = code['src/components/CheckInStatusPanel.tsx']
assert.equal(
  (panel.match(/inline-flex min-h-\[44px\] items-center/g) || []).length,
  2,
  'both of the panel\'s standalone links ("How checking in works", "Browse spots") are 44px'
)
assert.equal(/\binline-block\b/.test(panel), false, 'CheckInStatusPanel: no inline-block link left at text height')

// The board's 43 row links are list rows, not standalone CTAs, so they take the
// same WCAG 2.5.8 floor the public directory rows took (24px, implemented as 28)
// rather than 44 — `tests/a11y-surface.test.mjs` pins the public half of that
// same decision on `SpotDirectorySection`.
assert.match(
  code['src/components/FastBoard.tsx'],
  /inline-flex min-h-\[28px\] items-center/,
  'FastBoard: a row link clears WCAG 2.5.8\'s 24px, like the public directory rows'
)

// --- §10's role tones: `--driver` is blue, and specifically not sky ----------

// The mismatch D-63 named explicitly and left in the tree. Both counts carry a
// visible text label, which is the WCAG 1.4.1 half and is asserted here because
// the colour change is the part that makes it tempting to drop.
const board = code['src/components/FastBoard.tsx']
assert.match(board, /tone === 'rider'/, 'FastBoard: no rider/driver tone split')
assert.match(board, /border-amber-200 bg-amber-50 text-amber-900/, 'FastBoard: the rider tone is §10\'s amber')
assert.match(board, /border-blue-200 bg-blue-50 text-blue-900/, 'FastBoard: the driver tone is §10\'s blue, not the retired sky')
assert.match(board, /tabular-nums text-amber-900/, 'FastBoard: the rider column takes the rider tone')
assert.match(board, /tabular-nums text-blue-900/, 'FastBoard: the driver column takes the driver tone')
assert.match(board, /Riders waiting/, 'FastBoard: the rider count carries its label')
assert.match(board, /Driver offers/, 'FastBoard: the driver count carries its label')
assert.match(board, /You are here/, 'and the member\'s own row is named in text, not only tinted')

// --- the form controls keep the #141 floor, now in §10 colours --------------

// The accent ring and the stone border, which are the two pairs the contrast
// table checks at 1.4.11's 3:1.
for (const file of [
  'src/components/LoginForm.tsx',
  'src/components/VerifyForm.tsx',
  'src/components/OnboardingForm.tsx',
  'src/components/PostSeatForm.tsx',
]) {
  assert.match(code[file], /focus:ring-\[#0B5A3C\]/, `${file}: the focus ring is the §10 accent`)
  assert.match(code[file], /focus:border-\[#0B5A3C\]/, `${file}: and so is the focused border`)
  assert.match(code[file], /border border-stone-500/, `${file}: the control border clears 3:1 on white`)
  assert.equal(/focus:ring-sky-\d{2,3}/.test(code[file]), false, `${file}: the retired ring is gone`)
}

// --- the screens still say what they said ------------------------------------

// A palette migration has no business editing copy, and the fastest way to tell
// that it did not is to pin the lines that carry a claim. These are the same
// strings `tests/observability.test.mjs`, `tests/dashboard-fast-board.test.mjs`
// and `tests/signin-error-states.test.mjs` already depend on, restated here
// against the migrated files so a recolour that eats a paragraph fails twice.
assert.match(code['src/app/login/page.tsx'], /Other sluggers never see your number/)
assert.match(code['src/app/verify/page.tsx'], /Check your texts for a 6-digit code\./)
assert.match(code['src/app/onboarding/page.tsx'], /Pick a name other members will see/)
assert.match(code['src/app/dashboard/page.tsx'], /Every line, one screen/)
assert.match(board, /live counts are not switched on yet/, 'the board still names the unavailable state')
assert.match(panel, /You are signed out, so your check-in is not visible here\./)
assert.match(panel, /could not be read just now/, 'and "cannot tell" is still distinct from "not checked in"')

console.log(
  `authenticated surface tokens: ${AUTHENTICATED.length} migrated files, no sky-* leftovers, ` +
    `${REQUIRED_PAIRS.length} contrast pairs pinned, tap targets >= 44px`
)
