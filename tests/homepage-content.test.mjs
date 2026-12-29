import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { MORE_NAV, PRIMARY_NAV } from '../src/lib/site-content.ts'
import { getActiveSpotLocations } from '../src/lib/spot-directory.ts'

assert.equal(getActiveSpotLocations().length > 20, true)
// No mobile app exists: `/app` renders a legacy WordPress page, not a live product.
assert.equal(PRIMARY_NAV.some((item) => item.href === '/app'), false)
assert.equal(MORE_NAV.find((item) => item.href === '/app')?.label, 'The old app')

// The home page keeps the graphics it was redesigned around (D-141), and every
// picture the design uses is on disk.
const home = fs.readFileSync('src/app/page.tsx', 'utf8')
for (const part of ['SiteHero', 'SpotDirectorySection', 'CorridorStatusStrip', 'SluggingSteps', 'EtiquetteBand', 'RecentPostsSection']) {
  assert.match(home, new RegExp(`<${part}\\b`), `the home page renders ${part}`)
}
const files = ['src/components/SiteHero.tsx', 'src/components/SluggingSteps.tsx', 'src/components/SiteLogo.tsx', 'src/lib/etiquette.ts', 'src/app/slugging-rules/page.tsx']
const pictures = files.flatMap((file) => fs.readFileSync(file, 'utf8').match(/\/images\/[\w./-]+\.(?:jpg|png|svg)/g) ?? [])
assert.ok(new Set(pictures).size >= 14, 'the photographs, sign, seven icons and logo')
for (const picture of pictures) assert.ok(fs.existsSync(`public${picture}`), `${picture} is missing`)

// Morning is red and afternoon is blue wherever lines are listed, always beside the word.
const directory = fs.readFileSync('src/components/SpotDirectorySection.tsx', 'utf8')
const lines = fs.readFileSync('src/components/SpotLines.tsx', 'utf8')
assert.match(directory, /Morning: \{ header: 'bg-\[#B8303B\]'/)
assert.match(directory, /Afternoon: \{ header: 'bg-\[#2C5282\]'/)
assert.match(lines, /time === 'Morning' \? 'bg-\[#B8303B\]' : 'bg-\[#2C5282\]'/)
assert.match(lines, /\{time\}<\/p>/, 'the card says which time of day it is')

// The spots the old home page also listed under I-66 must stay real, running spots.
const also = directory.match(/ALSO_I66_AFTERNOON = \[([^\]]+)\]/)[1].match(/[\w-]+/g)
const running = new Set(getActiveSpotLocations().map((spot) => spot.slug.toLowerCase()))
assert.deepEqual(also.filter((slug) => !running.has(slug)), [])

// The rules the rewrite had dropped are back, and the download is the full sign.
const rules = fs.readFileSync('src/app/slugging-rules/page.tsx', 'utf8')
for (const rule of ['Keep phone calls under 2 minutes', 'Do not operate the car', 'Windows up']) {
  assert.ok(rules.includes(rule), `the rules page lost "${rule}"`)
}
assert.match(rules, /href=\{ETIQUETTE_SIGN\.download\}/)
