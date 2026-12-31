// Issue #141 — the accessibility findings that contrast tokens and axe did
// not catch, pinned in source so they cannot quietly come back: keyboard
// reach of the About menu, form-control contrast, target sizes, landmarks, a
// skip link, reduced motion, and label sizes. What this file does NOT claim:
// that the rendered tree is accessible — `tests/e2e/accessibility.spec.ts`
// runs axe over it, and `scripts/contrast-check.mjs` runs the ratios.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { PAIRS, contrastRatio } from '../scripts/contrast-check.mjs'

const root = process.cwd()
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')
const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')

// --- the whole menu is reachable without a mouse -----------------------------
// The About pop-up this section used to guard is gone (D-141): its two pages are
// in the footer on every screen and in the phone menu.
const navbar = read('src/components/Navbar.tsx')
assert.match(navbar, /event\.key === 'Escape'/, 'Escape closes the phone menu')
assert.match(navbar, /aria-expanded=\{menuOpen\}/)
assert.match(navbar, /aria-controls="site-menu"/)
assert.match(navbar, /id="site-menu"/, 'the button controls a menu that exists')
assert.match(navbar, /\[PRIMARY_NAV, MORE_NAV\]/, 'the phone menu lists every page, not only the header five')
assert.equal(/onMouseEnter|role="menu"/.test(navbar), false, 'nothing opens on hover alone')

// --- landmarks and the skip link ------------------------------------------------
const layout = read('src/app/layout.tsx')
assert.match(layout, /<header>\s*<Navbar \/>\s*<\/header>/, 'the nav sits in a header landmark')
assert.match(layout, /<main id="main"/, 'the main landmark is the skip target')
assert.match(layout, /href="#main"[\s\S]{0,400}Skip to content/, 'a skip link precedes the nav')
assert.match(layout, /sr-only focus:not-sr-only/, 'the skip link is visible on focus and hidden otherwise')
assert.ok(layout.indexOf('href="#main"') < layout.indexOf('<Navbar'), 'the skip link comes before the nav in DOM order')
assert.match(layout, /href: '\/about-slugging'/, 'About Slugging is reachable from the footer')
assert.match(layout, /href: '\/about-us'/, 'About Us is reachable from the footer')
assert.match(layout, /const FOOTER_LINK = 'inline-block py-1\.5 /, 'footer links have a tap height, not an 18px line')
assert.equal((layout.match(/className=\{(FOOTER_LINK|`\$\{FOOTER_LINK\})/g) ?? []).length, 3, 'every footer link list uses it')

const spotLayout = read('src/components/SpotDetailLayout.tsx')
assert.equal(/<main\b/.test(stripComments(spotLayout)), false, 'the spot page renders no nested <main>; the root layout owns the landmark')

// --- reduced motion -------------------------------------------------------------
const css = read('src/app/globals.css')
assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?html \{ scroll-behavior: auto; \}[\s\S]*?\.animate-fade-up \{ animation: none;[\s\S]*?\.live-dot \{ animation: none; \}/, 'every decorative motion is off under prefers-reduced-motion')

// --- form-control contrast: the borders and rings named in #141 ------------------
for (const file of ['src/components/FormParts.ts', 'src/components/SpotSearch.tsx']) {
  const source = stripComments(read(file))
  assert.equal(/border-(slate|stone)-300 (px|bg)/.test(source), false, `${file}: no ~1.5:1 control border`)
  assert.equal(/focus:ring-sky-200|focus:ring-\[#EAF2ED\]/.test(source), false, `${file}: no ~1.3:1 focus ring`)
  assert.match(source, /focus:ring-\[#0B5A3C\]/, `${file}: a focus ring that clears 3:1 on white`)
  assert.match(source, /border(-2)? border-(slate|stone)-500/, `${file}: a control border that clears 3:1 on white`)
}
// The four member forms take their fields from `FormParts` (D-143).
for (const file of ['LoginForm', 'VerifyForm', 'OnboardingForm', 'PostSeatForm']) {
  const source = stripComments(read(`src/components/${file}.tsx`))
  assert.match(source, /\$\{FIELD\}/, `${file}: the shared field`)
  assert.equal(/border-(slate|stone)-\d00|focus:ring/.test(source), false, `${file}: and no border or ring of its own`)
}
// ...and the pairs are pinned in the contrast gate, at the ratios they must hold.
for (const name of ['slate-500 (input border)', 'stone-500 (input border)', 'accent (focus ring)']) {
  const pair = PAIRS.find((p) => p.fg[0] === name && p.bg[0] === 'white')
  assert.ok(pair, `${name} on white must be pinned in scripts/contrast-check.mjs`)
  assert.ok(contrastRatio(pair.fg[1], pair.bg[1]) >= 3, `${name} on white must clear WCAG 1.4.11's 3:1`)
}

// --- target sizes ---------------------------------------------------------------
const directory = read('src/components/SpotDirectorySection.tsx')
assert.match(directory, /block py-2\.5 font-semibold leading-6/, 'directory rows are 44px tall')
const reserve = read('src/components/ReserveSeatButton.tsx')
assert.match(reserve, /inline-flex min-h-\[48px\] [^"]*whitespace-nowrap rounded-lg bg-\[#0B5A3C\]/, 'the Reserve button is 48px, not 32px')

// --- label sizes ----------------------------------------------------------------
assert.equal(/text-\[11px\]/.test(read('src/components/SiteHero.tsx')), false, 'no 11px mono labels on the hero; the floor is 12px')

console.log('a11y-surface: ok')
