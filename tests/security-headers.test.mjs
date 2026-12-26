// Browser security headers — issue #33, risk 15 in §14.
//
// This baseline existed once. `codex/phase-1`'s own `Docs/security-review.md`
// listed CSP, frame denial, MIME-sniffing prevention, restricted referrers and
// denied camera/microphone/geolocation as *shipped* controls — and then the
// branch was abandoned (#11) and `next.config.js` went back to three lines with
// no `headers()` at all. So the point of this file is not to check that someone
// wrote the headers today; it is that deleting them fails a gate tomorrow.
//
// The policy is asserted as data, from the module Next actually imports, rather
// than by string-matching the config.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import {
  CSP_REPORT_PATH,
  contentSecurityPolicy,
  securityHeaders,
} from '../src/lib/security-headers.mjs'

const root = process.cwd()
const config = fs.readFileSync(path.join(root, 'next.config.js'), 'utf8')

// --- Next is actually told to send them --------------------------------------
// The module could be perfect and unreferenced. That is the failure mode the
// original loss looked like from the outside.
assert.match(config, /async headers\(\)/, 'next.config.js defines headers()')
assert.match(config, /securityHeaders\(\)/, 'and sources them from the tested module')
assert.match(config, /source: '\/:path\*'/, 'applied to every path, including the ones the proxy skips')

const headers = securityHeaders()
const byKey = Object.fromEntries(headers.map((h) => [h.key, h.value]))

// A directive → source-list view of a policy string, so the assertions below can
// say "img-src is exactly these three sources" rather than "the string contains
// img-src 'self'" — a substring match also passes for `img-src 'self' https:`,
// which is the weakening it is meant to forbid.
function directivesOf(policy) {
  return Object.fromEntries(
    policy
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const [name, ...sources] = part.split(/\s+/)
        return [name, sources]
      })
  )
}

// --- the four that are safe to enforce immediately (#33 bullet 1) ------------
assert.equal(byKey['X-Content-Type-Options'], 'nosniff')
assert.equal(byKey['X-Frame-Options'], 'DENY')
assert.match(byKey['Referrer-Policy'], /^strict-origin-when-cross-origin$/)

for (const denied of ['camera', 'microphone', 'geolocation']) {
  assert.match(
    byKey['Permissions-Policy'],
    new RegExp(`${denied}=\\(\\)`),
    `${denied} is denied outright, not merely restricted to self`
  )
}

// The whole value, not a feature at a time. The loop above would still pass if
// `payment` or `usb` were quietly dropped from D-48's list, and a browser
// receives one string rather than a set of independent claims.
//
// This pins the §9 voice feature too: `microphone=(self)` is a deliberate change
// to a denied-outright control and must fail a gate rather than be discovered in
// a diff nobody read.
assert.equal(byKey['Permissions-Policy'], 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')

// #207: the sixth entry was `interest-cohort=()`, the FLoC opt-out. FLoC is
// gone and Chromium no longer knows the feature, so the token denied nothing —
// Chromium 161 honoured the other five with it present and without it, measured
// through `document.featurePolicy.allowsFeature()` — while logging
// "Unrecognized feature: 'interest-cohort'" on every page load. At warning
// level, which is why `tests/e2e/console.spec.ts` never saw it: that gate reads
// errors only.
//
// Asserted separately from the exact value above, and as absence rather than as
// a different spelling, because the way this comes back is someone restoring
// D-48's list verbatim from DECISIONS.md — where the old six are still written
// down, that file being append-only.
assert.equal(
  /interest-cohort/.test(byKey['Permissions-Policy']),
  false,
  'interest-cohort is a feature no current browser parses; naming it denies nothing and costs a console line per navigation (#207)'
)

// The five that remain are features Chromium does know, so the header parses.
// The list is restated here rather than derived from the header, so deleting a
// real denial to silence some future warning has to be deliberate.
assert.deepEqual(
  byKey['Permissions-Policy'].split(',').map((entry) => entry.trim().split('=')[0]),
  ['camera', 'microphone', 'geolocation', 'payment', 'usb'],
  'the policy names exactly the five recognised features it denies'
)

// --- the CSP ships report-only, and says so in the header name ---------------
// #33 sequences it this way on purpose: an enforced policy that is wrong breaks
// the page it protects.
//
// Read from the EMITTED headers, not from the `CSP_REPORT_ONLY` constant. The
// first version branched on that constant, which made these assertions
// statically dead — CodeQL flagged all three, correctly — and, more to the
// point, tested the flag rather than the header a browser actually receives.
// Everything below asserts the observable thing, so it stays meaningful whichever
// way the flag is set.
const ENFORCED = 'Content-Security-Policy'
const REPORT_ONLY = 'Content-Security-Policy-Report-Only'

const cspKeys = [ENFORCED, REPORT_ONLY].filter((key) => Object.hasOwn(byKey, key))
assert.equal(cspKeys.length, 1, 'exactly one of the two CSP header names is sent, never both')

const cspKey = cspKeys[0]
assert.ok(byKey[cspKey], `the CSP is sent as ${cspKey}`)

// --- the exact set of header names a browser receives ------------------------
// Six headers, named exactly, with no duplicate key. `headers()` returns an
// array and Next sends every entry, so a key listed twice is a header sent twice
// — and how a browser resolves that differs per header (a second CSP is
// intersected with the first; the other five are not CSP and do not share its
// rule). The policy here is simpler than any of those resolutions: send each
// header once, and let this assertion fail if an edit sends one twice.
//
// Asserted as a set rather than per-key, so a header *added* has to be declared
// too, not only a header removed.
const keys = headers.map((header) => header.key)
assert.equal(new Set(keys).size, keys.length, 'no header key is emitted twice')
assert.deepEqual(
  [...keys].sort(),
  [
    cspKey,
    'Permissions-Policy',
    'Referrer-Policy',
    'Reporting-Endpoints',
    'X-Content-Type-Options',
    'X-Frame-Options',
  ].sort(),
  'exactly D-48\'s six headers — Strict-Transport-Security stays absent until #25 (HSTS_DEFERRED_TO)'
)

// A report-only policy with nowhere to report is decorative — the violations
// land in visitors' consoles where nobody doing the inventory will see them.
assert.match(byKey[cspKey], new RegExp(`report-uri ${CSP_REPORT_PATH}`), 'violations have a collector')
assert.match(byKey['Reporting-Endpoints'], new RegExp(CSP_REPORT_PATH), 'and the modern reporting header agrees')

// --- reporting endpoint and header agree, by name as well as by path ---------
// `report-to` does not name a URL; it names a *group*, which `Reporting-Endpoints`
// has to define. A policy saying `report-to csp-endpoint` next to a header
// defining `reports=` is syntactically fine, passes a "both mention the path"
// check, and silently reports nowhere — which is the one failure mode that makes
// the whole report-only period produce no evidence while looking like it does.
const reportUri = /(?:^|;\s*)report-uri\s+([^;]+)/.exec(byKey[cspKey])
assert.ok(reportUri, 'the policy carries report-uri')
assert.equal(reportUri[1].trim(), CSP_REPORT_PATH, 'report-uri is exactly the collector path')

const reportTo = /(?:^|;\s*)report-to\s+([^;]+)/.exec(byKey[cspKey])
assert.ok(reportTo, 'and report-uri\'s replacement, since browser support is split')
const reportGroup = reportTo[1].trim()

const reportingEndpoints = Object.fromEntries(
  byKey['Reporting-Endpoints'].split(',').map((entry) => {
    const separator = entry.indexOf('=')
    return [entry.slice(0, separator).trim(), entry.slice(separator + 1).trim().replace(/^"|"$/g, '')]
  })
)

assert.ok(
  Object.hasOwn(reportingEndpoints, reportGroup),
  `report-to names the group "${reportGroup}"; Reporting-Endpoints must define that exact name, ` +
    `and defines ${JSON.stringify(Object.keys(reportingEndpoints))}`
)
assert.equal(
  reportingEndpoints[reportGroup],
  CSP_REPORT_PATH,
  'and point it at the same collector the deprecated directive uses'
)

// The collector's location is derived from the constant rather than restated, so
// renaming `CSP_REPORT_PATH` without moving the route — or moving the route
// without renaming the constant — fails here instead of 404ing every report.
const collector = path.join(root, 'src/app', CSP_REPORT_PATH.replace(/^\//, ''), 'route.ts')
assert.equal(fs.existsSync(collector), true, `the collector exists at ${CSP_REPORT_PATH}`)
assert.match(
  fs.readFileSync(collector, 'utf8'),
  /export async function POST\s*\(/,
  'and answers POST — the only method a browser uses to deliver a report'
)

// --- the directives that carry the actual protection -------------------------
const csp = contentSecurityPolicy()
for (const directive of [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
]) {
  assert.ok(csp.includes(directive), `CSP must carry: ${directive}`)
}

// --- the weakenings are bounded, and script-src is the one that matters ------
// `connect-src https:` or a bare `*` would let a CSP look strict while permitting
// exfiltration to any host. That is the single most common way these policies
// are written wrong, so it is asserted rather than assumed.
const connectSrc = /connect-src ([^;]+)/.exec(csp)[1]
assert.ok(connectSrc.includes("'self'"))
for (const wildcard of ['https:', 'http:', '*']) {
  assert.equal(
    connectSrc.split(/\s+/).includes(wildcard),
    false,
    `connect-src must name real origins, never the ${wildcard} wildcard`
  )
}

// `'unsafe-inline'` in script-src is a known, recorded weakening: Next injects an
// inline bootstrap and there is no nonce path yet. It is exactly why the policy
// is still report-only, so enforcing while it is still there would buy the
// breakage without the protection. This assertion is the tripwire on that.
const scriptSrc = /script-src ([^;]+)/.exec(csp)[1]
if (scriptSrc.includes("'unsafe-inline'")) {
  assert.equal(
    cspKey,
    REPORT_ONLY,
    "script-src still allows 'unsafe-inline', so the CSP must not be enforced yet (#33 bullet 3)"
  )
}

assert.equal(csp.includes("object-src 'none'"), true)

// --- every directive's exact source list ------------------------------------
// The `includes()` checks above are satisfied by `default-src 'self' https:`,
// which is the shape a CSP drifts into one "just this one origin" at a time.
// These say what each directive is, not what it contains.
const emitted = directivesOf(csp)

for (const [directive, sources] of Object.entries({
  'default-src': ["'self'"],
  'base-uri': ["'self'"],
  'object-src': ["'none'"],
  'frame-ancestors': ["'none'"],
  'frame-src': ["'none'"],
  'form-action': ["'self'"],
  'img-src': ["'self'", 'data:', 'blob:'],
  'font-src': ["'self'", 'data:'],
  'manifest-src': ["'self'"],
  'worker-src': ["'self'", 'blob:'],
  // The second recorded weakening, and the lesser one: Next and Tailwind both
  // emit inline <style> and there is no nonce path for them either. Pinned so it
  // cannot grow an origin without saying so.
  'style-src': ["'self'", "'unsafe-inline'"],
})) {
  assert.deepEqual(emitted[directive], sources, `${directive} is exactly: ${sources.join(' ')}`)
}

// `'unsafe-eval'` is a different weakening from `'unsafe-inline'` and is not one
// Next needs in production. It would turn every string-to-code sink in a
// dependency back into an XSS primitive, and nothing in the repo asserts its
// absence today.
for (const forbidden of ["'unsafe-eval'", 'https:', 'http:', 'data:', '*']) {
  assert.equal(
    emitted['script-src'].includes(forbidden),
    false,
    `script-src must not carry ${forbidden}; its one recorded weakening is 'unsafe-inline'`
  )
}

// `upgrade-insecure-requests` is IGNORED in a report-only policy and Chrome logs
// a console error saying so on every page load — D-55 defect 1, found by the
// browser gate a day after D-48 shipped. The module now adds it only when the
// policy is enforced; this is the tripwire that keeps it that way in both
// directions, because re-adding it unconditionally reads as a harmless hardening.
assert.equal(
  Object.hasOwn(emitted, 'upgrade-insecure-requests'),
  cspKey === ENFORCED,
  cspKey === ENFORCED
    ? 'an enforced policy should upgrade insecure requests'
    : 'upgrade-insecure-requests is ignored while report-only and costs a console error per page load'
)

// --- connect-src is built from the environment, so test both environments ----
// `supabaseOrigins()` reads `NEXT_PUBLIC_SUPABASE_URL` at BUILD time, which makes
// the policy a function of the deployment rather than of this repository. Neither
// branch of that function was covered: the suite only ever saw the unset one,
// because no checkout has the variable set. So the configured branch — the one
// production actually ships — was asserted nowhere.
const savedUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const warnings = []
const realWarn = console.warn

function connectSrcWith(url) {
  if (url === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL
  else process.env.NEXT_PUBLIC_SUPABASE_URL = url
  warnings.length = 0
  return directivesOf(contentSecurityPolicy())['connect-src']
}

console.warn = (...args) => warnings.push(args.join(' '))
try {
  // Configured: the https origin AND the wss origin for Realtime. Realtime opens
  // a WebSocket to the same host, `connect-src` governs both, and `wss:` is a
  // separate scheme — so naming only the https origin blocks presence while
  // leaving every REST call working, which is the hardest version of this bug to
  // read from a report.
  assert.deepEqual(
    connectSrcWith('https://example-project.supabase.co'),
    ["'self'", 'https://example-project.supabase.co', 'wss://example-project.supabase.co'],
    'a configured project contributes its origin and its wss host, and nothing else'
  )
  assert.deepEqual(warnings, [], 'and warns about nothing')

  // A URL with a path or a trailing slash still yields an origin: a source
  // expression with a path is matched as a path prefix, so `.../rest/v1/` would
  // silently exclude `/auth/v1/` and `/realtime/v1/`.
  assert.deepEqual(
    connectSrcWith('https://example-project.supabase.co/rest/v1/'),
    ["'self'", 'https://example-project.supabase.co', 'wss://example-project.supabase.co'],
    'the origin, never the path it was configured with'
  )

  // Unset: `'self'` alone, announced in the build log. This is the state every
  // local build and every Vercel Preview build is in today (#41, D-52), and it is
  // the state that makes enforcement break every Supabase call.
  assert.deepEqual(connectSrcWith(undefined), ["'self'"], 'unset: no origin is invented')
  assert.equal(warnings.length, 1, 'and the build log says so, loudly, exactly once')
  assert.match(warnings[0], /NEXT_PUBLIC_SUPABASE_URL is unset at build time/)
  assert.match(warnings[0], /MUST be resolved before the CSP is enforced/)

  // Malformed: same result, different warning. A typo'd URL must not fall through
  // as an un-announced `'self'`-only policy.
  assert.deepEqual(connectSrcWith('xqonrogwwytkmqfinszp.supabase.co'), ["'self'"], 'a scheme-less value is not a URL')
  assert.equal(warnings.length, 1)
  assert.match(warnings[0], /is not a URL/)

  // --- the whole header value, once, as a string ----------------------------
  // Everything above is structural: directive by directive, source list by
  // source list. This is the one assertion a reviewer can read the entire policy
  // out of, in the order and the spelling a browser receives it, for a build
  // configured the way production is configured. Directive order is part of it:
  // not because CSP is order-sensitive — it is not — but because a reordering is
  // a rewrite of this module and should be seen as one.
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example-project.supabase.co'
  const policy = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "frame-src 'none'",
    "form-action 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self' 'unsafe-inline'",
    "connect-src 'self' https://example-project.supabase.co wss://example-project.supabase.co",
    "manifest-src 'self'",
    "worker-src 'self' blob:",
  ]
  // Branching on the emitted name, not on `CSP_REPORT_ONLY` — the same reason the
  // assertions at the top of this file do.
  if (cspKey === ENFORCED) policy.push('upgrade-insecure-requests')

  assert.equal(
    securityHeaders().find((header) => header.key === cspKey).value,
    `${policy.join('; ')}; report-uri ${CSP_REPORT_PATH}; report-to ${reportGroup}`
  )
} finally {
  console.warn = realWarn
  if (savedUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL
  else process.env.NEXT_PUBLIC_SUPABASE_URL = savedUrl
}

// --- the enforcement precondition D-52 coupled to the Preview env gap --------
// Asserted against the policy THIS build emits, not against a fixture: a build
// whose `connect-src` names no Supabase origin must not be the build that
// enforces, or every Supabase request from it is blocked. Report-only reports
// that; enforcement breaks sign-in, presence and the board.
//
// Vacuous in a correctly-configured production build (the wss origin is there)
// and load-bearing in every build that is missing it — which is this checkout,
// CI, and Vercel Preview until #41 is closed in the Vercel dashboard.
if (!emitted['connect-src'].some((source) => source.startsWith('wss://'))) {
  assert.equal(
    cspKey,
    REPORT_ONLY,
    'connect-src names no Supabase origin in this build, so the CSP must not be enforced: ' +
      'see D-52 — setting the Preview environment variables and enforcing the CSP are coupled'
  )
}

console.log(
  `security headers: ${headers.length} sent, sent as ${cspKey}, ` +
    `connect-src pinned to ${emitted['connect-src'].join(' ')}, ` +
    `reports to ${CSP_REPORT_PATH} as group "${reportGroup}"`
)
