// The guide launch fixes (D-147): what a shared link shows, what the site says
// while sign-in is off, old crime reports, visitor counting, and the terms.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'

import { SPOT_LOCATIONS, isShownExternalLinkUrl } from '../src/lib/domain/locations.ts'
import { buildLegacyMetadata, getLegacyPageByPath } from '../src/lib/legacy-content.ts'
import { SHARE_PICTURE } from '../src/lib/share-picture.ts'
import { TERMS_EFFECTIVE_DATE, TERMS_PUBLISHED } from '../src/lib/terms.ts'

const read = (file) => fs.readFileSync(file, 'utf8')
const layout = read('src/app/layout.tsx')
const spotPage = read('src/app/spots/[slug]/page.tsx')

// --- shared links -----------------------------------------------------------
assert.ok(fs.existsSync(`public${SHARE_PICTURE.url}`), 'the shared picture is served')
assert.match(layout, /images: \[SHARE_PICTURE\]/)
assert.match(spotPage, /openGraph: \{ title, description, url, .*images: \[SHARE_PICTURE\] \}/)
assert.deepEqual(buildLegacyMetadata(getLegacyPageByPath('/about-us/')).openGraph.images, [SHARE_PICTURE])
assert.equal(/^\s+url: /m.test(layout), false, 'the layout names no address, or every page would be shared as the home page')
assert.equal(/real-time|matching/i.test(layout), false, 'no page promises live matching')

// --- nobody is sent to a sign-in that is off --------------------------------
assert.match(read('src/app/board/page.tsx'), /!\(await isPhoneAuthEnabled\(\)\)/)
assert.match(spotPage, /signInOpen=\{signInOpen\}/)
assert.match(read('src/components/SpotCheckInCard.tsx'), /'signed-out' && !signInOpen/)

// --- old crime reports ------------------------------------------------------
const links = SPOT_LOCATIONS.flatMap((spot) => spot.externalLinks ?? [])
const crime = /theft|thieves|stripped|assault|ties missing|missing wheels/i
assert.equal(links.filter((link) => crime.test(link.label)).length, 7, 'the record keeps them')
assert.deepEqual(links.filter((link) => crime.test(link.label) && isShownExternalLinkUrl(link.url)), [], 'no page shows them')
assert.equal(links.filter((link) => !isShownExternalLinkUrl(link.url)).length, 8, 'only those seven and the bare IP address are left out')

// --- visitor counting -------------------------------------------------------
assert.match(layout, /process\.env\.VERCEL_ENV === 'production' && <VisitCounter \/>/)
const counter = read('src/components/VisitCounter.tsx')
assert.match(counter, /url:url\.origin\+url\.pathname/, 'a search term never leaves with the page view')
assert.doesNotMatch(counter, /^import|'use client'/m, 'counting adds nothing to the JavaScript bundle')

// --- terms ------------------------------------------------------------------
assert.equal(TERMS_PUBLISHED, TERMS_EFFECTIVE_DATE !== null)
assert.match(read('src/app/terms/page.tsx'), /!TERMS_PUBLISHED && process\.env\.VERCEL_ENV === 'production'\) notFound\(\)/)
assert.match(layout, /TERMS_PUBLISHED \? \[\{ label: 'Terms of use'/)

console.log('guide launch tests passed')
