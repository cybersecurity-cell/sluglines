# CSP enforcement readiness — what blocks #33 bullet 3, measured 2026-12-12

Issue #33's third bullet is "enforce the CSP". D-48 shipped the policy report-only and named one
blocker. This record is the state of that bullet as of 2026-12-12, measured from source and from a
local production build rather than asserted, and it is written because the mechanism D-48 built to
produce this inventory — the `/api/csp-report` collector — has produced nothing and cannot (§4).

**The CSP remains report-only.** No decision authorises enforcement; D-48 is the standing one and
sequences it the other way. Nothing in this record changes `CSP_REPORT_ONLY`.

**How to reproduce every number below:** `npm run build`, then `npm test security-headers` and
`npm test csp-violation-inventory`. The two suites print their inventories to stdout. Counts from
`.next/server/app/*.html` are from the build run on 2026-12-12 in this worktree with no
`.env.preview.local` present.

---

## 1. `script-src 'unsafe-inline'` — framework, and the blocker D-48 already named

D-48 said Next injects an inline bootstrap script and that without a nonce or a hash there is no
policy that admits it and forbids other inline script. That was correct and is now measured:

| Measured in `.next/server/app/*.html` | Count |
|---|---|
| Prerendered documents | 123 |
| Documents carrying at least one inline `<script>` | **123 of 123** |
| Documents carrying a `nonce` attribute | **0** |

The two inline scripts per document are `(self.__next_f=self.__next_f||[]).push([0])` and
`self.__next_f.push([1,"…"])` — the React Server Components flight payload. Its content differs per
route and per render, so a hash allow-list is not a stable set; it would have to be recomputed every
build and would still miss any dynamically-rendered route.

**This is not something an owner can unblock.** It is a code decision with a cost, and the cost is the
reason it has not been taken:

- The nonce path requires the CSP header to be set **per request**, which means setting it in
  `src/middleware.ts`. That matcher deliberately excludes `_next/`, `/api/` and every static-asset
  extension because middleware on every asset request is a latency tax on the §10 LCP budget — and
  those are precisely the paths security headers have to cover. D-48 chose `next.config.js`
  `headers()` for that reason. A nonce needs both mechanisms, not one.
- A per-request nonce makes every document dynamic. This build prerenders 123 static documents,
  including the legacy archive's 393 routes. Trading that for a nonce is a §10 LCP and a serverless
  cost regression.

So the choice in front of whoever takes #33 bullet 3 is between enforcing *with* `'unsafe-inline'` in
`script-src` — which buys the non-script protections (`base-uri`, `object-src`, `frame-ancestors`,
`form-action`, `connect-src`) and not XSS-via-inline-script — and adopting nonces and paying for them.
Either is a decision entry, not a config line. `tests/security-headers.test.mjs` blocks the flag while
`'unsafe-inline'` is present, so the decision cannot be made by accident.

## 2. `img-src 'self' data: blob:` — 192 off-origin images on 98 rendered routes

This is new. D-48 wrote `img-src 'self' data: blob:` and nothing checked what the app actually
renders against it. D-55 defect 2 found three hotlinked photographs on `/how-it-works` and removed
them; the same defect is systemic across the legacy archive and was not looked for.

`src/lib/legacy-html.ts` allows `img` with `src`, and `safeUrl` permits `http:` and `https:`, so
absolute off-origin image URLs survive sanitization. `internalizeUrl` additionally **keeps
`sluglines.com/wp-content/` and `/images/` absolute on purpose** rather than rewriting them relative.

Measured through the same two functions a request goes through — `getLegacyRouteForPath` and the
`sanitizeLegacyHtml` call that feeds `dangerouslySetInnerHTML` in `LegacyContentPage`:

| | |
|---|---|
| Built legacy routes (`getLegacyStaticParams`) | 393 |
| Of those, rendered rather than 301'd or 410'd, carrying off-origin `<img>` | **98** |
| Off-origin `<img>` elements on them | **192** |
| Distinct hosts | **18** |

Corroborated independently from the build output: 95 of the 123 prerendered HTML files contain an
off-origin `<img src>`, across the same 18 hosts. (The difference is the rendered-on-demand legacy
routes, which have no `.html` at build time.)

| Host | Images | What they are |
|---|---|---|
| `sluglines.com` | 151 | `/wp-content/` uploads on the WordPress host being decommissioned at #25 |
| `secure.gravatar.com` | 17 | commenter avatars in archived post and forum markup |
| `lh5.googleusercontent.com` | 7 | commenter avatars, same source |
| `graph.facebook.com` | 2 | commenter avatars, same source |
| `wtop.com` | 2 | news photographs in archived posts |
| 13 further hosts | 1 each | news photographs in archived posts |

The 13: `assets.simpleviewinc.com`, `bloximages.newyork1.vip.townnews.com`, `dcist.com`,
`federalnewsnetwork.com`, `ggwash.org`, `patch.com`, `specials-images.forbesimg.com`,
`static-40.sinclairstoryline.com`, `static.pjmedia.com`, `www.pewtrusts.org`,
`www.philliptanzilo.com`, `www.washingtonpost.com`, `www.wmata.com`.

Two things follow that are worth separating:

- **The 151 `sluglines.com/wp-content/` images break at the #25 cutover whether or not the CSP is
  enforced.** That host stops resolving and 98 archived pages silently lose their images. The CSP is
  the instrument that noticed; it is not the cause.
- **Re-hosting is blocked on the third-party rights review in #39**, which is the same blocker D-55
  recorded for the three `/how-it-works` photographs. Those were decorative (`alt=""`) and were
  removed. These are not uniformly decorative, so "remove them" is a content decision rather than the
  obvious answer.

`tests/csp-violation-inventory.test.mjs` makes this a gate: while any rendered route serves an
off-origin `<img>` from a host `img-src` does not name, the policy must stay report-only. It asserts
nothing about those images *existing* — D-55 defect 2's other lesson was a test that had been
asserting the hotlinks were present, which pinned the defect in place — so it passes the day they are
re-hosted or dropped, and fails only on the one change that would break 98 pages.

It also rejects `img-src https:`, which is the cheap fix for 18 hosts and is a data-exfiltration
channel for the same reason a wildcard `connect-src` is: an `<img>` the policy permits is a GET the
page makes to a URL an injected attribute controls.

## 3. `connect-src` names no Supabase origin in any build this project can produce — #41, D-52

**This is the one prerequisite that is not repo-side, and the only one with a named owner action.**

`connect-src` is built from `NEXT_PUBLIC_SUPABASE_URL` at **build** time. It is unset in this
checkout, unset in CI, and unset on Vercel Preview, so every build this project can currently make
emits `connect-src 'self'` alone. An enforced policy from such a build blocks every Supabase request:
sign-in, presence, the coordination board, all of it.

D-52 re-confirmed from a second toolchain that nothing in this repository can close it — the Vercel
MCP surface exposes projects, deployments, deployment protection and runtime logs and **no
environment-variable management at all**, and no Vercel API token or CLI credential is present. The
blocker is tooling and authorisation, not knowledge.

**Owner prerequisite, exactly:** in the Vercel dashboard, Project Settings → Environment Variables,
scoped **Preview**, all branches —

- `NEXT_PUBLIC_SUPABASE_URL` = the staging branch's project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = that branch's anon key

Never the production ref `bwpguotjzczmieeepczf`; pointing Preview at production is the state #27
exists to end. D-52 carries the `supabase branches get` command that produces both values. Nothing in
this session reads, holds or can set them.

Three mechanisms now cover this coupling, where D-48 had one:

- the build-time `console.warn` in `src/lib/security-headers.mjs`, which D-48 added;
- `tests/security-headers.test.mjs` now asserts **both** branches of `supabaseOrigins()` — the
  configured one, which contributes the https origin *and* the `wss://` host for Realtime, was
  asserted nowhere because no checkout has the variable set;
- and a tripwire on the policy this build actually emits: if `connect-src` names no `wss://` origin,
  the header must be the report-only name.

That middle one matters more than it looks. Realtime opens a WebSocket to the same host, `connect-src`
governs both, and `wss:` is a separate scheme — so a policy naming only the https origin blocks
presence while leaving every REST call working, which is the hardest version of this bug to read from
a report.

## 4. No deployment has ever produced a report — #25, #47

#33 bullet 2 is "inventory what it would break", and D-48 built the collector to produce it from a
real deployment. That inventory does not exist, and the collector is not why:

- `sluglines.com` is still the WordPress site until the #25 DNS cutover, so the policy has never been
  served from the canonical origin;
- Vercel Authentication blocks every preview (#47), so no browser a visitor controls has ever loaded
  this app at all.

Both are the standing definition-of-done problem in `AGENTS.md`, not CSP-specific. The consequence
for #33 specifically is that waiting for reports is waiting on two other issues, which is why §1–§2
above are computed from source instead. **A report-only period that reports from nowhere is not
evidence, and counting it as the inventory would be the error.**

This record does not claim a preview observation. None was made; none can be made from here.

## 5. Deliberately unchanged

- **`style-src 'unsafe-inline'`** stays. 122 of the 123 prerendered documents carry `style="…"`
  attributes authored by this app's own components — 14 on `/how-it-works`, all `var(--token)` values
  from the §10 palette. `style-src-attr` falls back to `style-src`, so removing `'unsafe-inline'`
  breaks the design tokens, not merely Next. It is the second recorded weakening, markedly lower risk
  than the script one, and is now pinned by an exact-source-list assertion so it cannot grow an
  origin quietly.
- **`Strict-Transport-Security`** stays absent, deferred to #25 (`HSTS_DEFERRED_TO`), for D-48's
  reason: asserting `includeSubDomains` before the DNS cutover makes a claim about subdomains this
  project does not control.
- **`Reporting-Endpoints: csp-endpoint="/api/csp-report"`** keeps its relative URL. Whether browsers
  resolve a relative Reporting-API endpoint the way they resolve `report-uri` was **not verified from
  here** — it needs a real browser against a real deployment, which §4 says does not exist. A wrong
  absolute URL is worse than a relative one that at least resolves same-origin, so it is left as-is
  and flagged as the first thing to check when #25 or #47 makes a preview reachable. What *is* now
  asserted is the internal consistency the header can get wrong on its own: `report-to` names a
  *group*, not a URL, and `Reporting-Endpoints` has to define that exact group name. A policy saying
  `report-to csp-endpoint` beside a header defining `reports=` is syntactically valid, passes a "both
  mention the path" check, and reports nowhere.

## 6. The short version

Four prerequisites stand between here and an enforced CSP. One has an owner action (§3, #41 — Vercel
Preview environment variables, dashboard-only). One is a content-and-rights decision (§2, #39 — 192
off-origin images on 98 pages, 151 of which break at #25 anyway). One is a code decision with a §10
cost (§1 — nonces and dynamic rendering, or enforce with `'unsafe-inline'` and bank the other
directives). One is the standing reachability problem (§4, #25/#47) that makes "inventory it from a
deployment" not a plan.

Issue #33 bullet 3 stays open. The change this record accompanies adds no policy change at all: it
adds the tests that make each of the four fail a gate instead of a review, and it writes down what the
third bullet is actually waiting on.
