> **Record.** Executor handoff for the `chore/route-contract-reconcile` slice, written 2026-12-12 at
> `23b7c36` (= `origin/main`). Not updated again; open items named here live in GitHub Issues.
> **No code, test, migration or living doc changed on this branch.**

# Notes for the orchestrator — `chore/route-contract-reconcile`

Executor slice as briefed: establish `/dashboard` as **the canonical authenticated board route**,
with a compatibility redirect for `/board`, and reconcile the WordPress login/register references.

The brief's central premise does not hold against `origin/main`. `/board` and `/dashboard` are two
different adopted surfaces, not one route under two names, and the canonical authenticated
**board** is `/board` — the brief has the two the wrong way round. Per `AGENTS.md` § Divergence this
slice stops here and hands back, rather than improvising a redirect that would delete a shipped
feature. This is the whole deliverable.

## The premise, checked

### `/board` is the authenticated coordination surface, by name, in the adopted spec

- `Docs/consolidated-architecture.md:202` (§7.1, the public/authenticated read surface, stated
  "precisely" after earlier revisions "stated them inconsistently"): "The **Board zone** (`/board`)
  — full offer cards, actions, presence panel — is the *authenticated coordination surface*."
- `Docs/consolidated-architecture.md:319` (§10 navigation model): the **Board** zone, intent "Get me
  a ride / fill my car", signed-out "not visible (auth surface)", backed by M3.
- `Docs/consolidated-architecture.md:269` (§8 M3, Board scoping): "`/board` defaults to the member's
  home-spot corridor pair with a spot/corridor switcher".
- `Docs/intent/coordination-board.md` — the living feature-intent file is titled "Intent: the
  coordination board (`/board`)" and names a *separate* page for a member's own rows under
  *Rejected*.

### `/dashboard` is a different thing — the M3 power-user Fast Board

- `Docs/DECISIONS.md:1376` (**D-33**, ADOPTED): "`/dashboard` is rebuilt as a **server-rendered**
  page over the §8 M1 public aggregates and the `presence_checkins` row". Its own metadata title is
  "Fast Board - Sluglines" (`src/app/dashboard/page.tsx:52`).
- `Docs/consolidated-architecture.md:12`: "Dashboard: Power-user view with realtime aggregates and
  presence panel."
- `/dashboard` appears nowhere in §10's zone table. It is not a zone; it is one screen for the
  twice-a-day commuter.

The two pages share no component, no data source and no action: `/board` reads `offers` +
`reservations` through `lib/corridor-board.ts`, `lib/board-reservations.ts` and
`lib/domain/board.ts`, posts and reserves through `POST /api/offers` and `POST /api/reservations`,
and owns the `cancelOwnOffer` / `releaseOwnSeat` server actions;
`/dashboard` reads the M1 aggregate counts + `presence_checkins` through `lib/dashboard.ts` and
`lib/domain/fast-board.ts`, and owns `clearPresence()`. Neither is a superset of the other.

### `/dashboard` *is* canonical for one thing, and only that one

`src/lib/domain/auth-return.ts:32` — `DEFAULT_SIGNED_IN_PATH = '/dashboard'`: the landing place for a
sign-in that carried no `next`. That is **D-86**, adopted (`Docs/DECISIONS.md:5852`), and asserted at
`tests/auth-otp-routes.test.mjs:256`. It is a post-sign-in fallback, not a board contract. §10's
tab-bar line ("Spots · Board · Lost & Found · (Assistant) · Me — Board default") describes a tab bar
this app does not have yet; the top nav it does have carries `Board → /board`
(`src/lib/site-content.ts:23`, D-85, pinned by `tests/site-content.test.mjs:14`).

## Why neither redirect is safe

**`/board` → `/dashboard`** (the brief's direction) removes the entire M3 coordination loop from the
product: post a seat, reserve a seat, cancel your own offer, release your own seat, the "Yours" view,
the live list. Nothing on `/dashboard` replaces any of it. It contradicts §7.1, §10 and §8 M3 above,
and four adopted decisions that built and then repaired that exact URL — **D-84** (`:5742`, the light
shell and Eastern time), **D-85** (`:5791`, the nav entry, filed because `/board` was reachable from
no navigation at all), **D-86** (`:5852`, whose own DONE criterion is "opens `/board` signed out,
signs in, and lands on `/board`"), **D-90** (`:6185`, open-offers-first, Yours, presets, poll). It
would also break `Docs/intent/coordination-board.md`'s DONE criterion, which is written entirely
against the deployed `/board`.

**`/dashboard` → `/board`** (the inverse, not briefed) removes the Fast Board and the check-in status
panel — D-33 — and takes `CheckInStatusPanel` with it, which is the only checkout control in the
product (D-46) and the one `Docs/intent/presence.md`'s DONE criterion names ("sees … their check-in
on `/dashboard`, and checks out again"). It also silently redefines D-86's post-sign-in fallback.

**Both directions break the gates**, which `AGENTS.md` forbids independently of the above: content
preservation (D-13) says "no slice may reduce the passing test set to satisfy a restructure".
Collapsing either route fails assertions in `tests/corridor-board.test.mjs`,
`tests/dashboard-fast-board.test.mjs`, `tests/auth-otp-routes.test.mjs`,
`tests/site-content.test.mjs`, `tests/public-surface-tokens.test.mjs`, `tests/site-claims.test.mjs`,
`tests/e2e/board.spec.ts` and `tests/e2e/accessibility.spec.ts` (whose axe route list includes
`/board`), and moves baseline N, which `tests/baseline-n.test.mjs` machine-checks against
`Docs/consolidated-architecture.md:4`.

And `Docs/consolidated-architecture.md:396` (§12 **P1**, the restructure this slice sits next to) is
explicit about URLs: route groups `app/(public)` / `app/(app)`, "**no authenticated route URL
changes**". P1 was never performed — `Docs/consolidated-architecture.md:3` corrects the status in
place: "**Phase 1 is not** — the §8 route-group restructure to `app/(public)`/`app/(app)` was never
performed, and `src/app/` remains flat". A route-group split is the restructure that is actually
owed here; `src/app/dashboard/page.tsx:46` already says so in its own comment. A URL collapse is not
that restructure, and would make performing it harder.

## The trace, separated as asked

### `/board` — new app code only (8 live references)

| Where | What |
|---|---|
| `src/app/board/page.tsx` | the route |
| `src/app/board/actions.ts:74` | `cancelOwnOffer` / `releaseOwnSeat` redirect back to `/board?done=` / `?error=` |
| `src/app/board/page.tsx:133` | signed-out branch → `/login?next=/board` |
| `src/lib/site-content.ts:23` | `PRIMARY_NAV` entry `Board → /board` (D-85) |
| `tests/site-content.test.mjs:14` | asserts that nav entry |
| `tests/auth-otp-routes.test.mjs:230,247,251,252,254` | `/board` as the `next` fixture through the whole sign-in flow |
| `tests/e2e/accessibility.spec.ts:37` | `/board` in the axe-gated route list (D-84) |
| `tests/e2e/board.spec.ts:42` | `page.goto('/board')`, asserts **200 signed-out**, not a redirect |

No legacy content references `/board`. The 165-route committed inventory
(`src/data/legacy-site-content.json`) contains no path matching `board` — verified by enumerating
every `routes[].path`.

### `/dashboard` — new app code only (7 live references)

| Where | What |
|---|---|
| `src/app/dashboard/page.tsx` | the route; `:77` its own guard → `/login?next=/dashboard` (F9, D-86) |
| `src/app/dashboard/actions.ts:53` | `clearPresence()` → `/dashboard?checkout=failed` / `/dashboard` |
| `src/components/CheckInStatusPanel.tsx:4` | imports `clearPresence` from `@/app/dashboard/actions` |
| `src/lib/domain/auth-return.ts:32` | `DEFAULT_SIGNED_IN_PATH` (D-86) |
| `tests/auth-otp-routes.test.mjs:256,306–310` | the fallback, and the guard-inside-`try` ordering |
| `tests/dashboard-fast-board.test.mjs:187,320,329` | the page's shape, and that `/board` no longer sends riders here to check in |
| `tests/public-surface-tokens.test.mjs:262`, `tests/site-claims.test.mjs:52` | `/dashboard` named as an authenticated surface, excluded from the §10 palette gate |

Also no `/dashboard` path in the legacy inventory. `src/app/spots/[slug]/page.tsx:4` and
`src/lib/onboarding.ts` import from `lib/dashboard.ts` (the IO module), not the route.

### `/wp-login.php` and WordPress login/register — preserved inventory, already answered

**Policy (new app code, 1 reference):** `src/lib/legacy-redirects.ts:78` lists `/wp-login.php` in
`FORUM_ACCOUNT_PREFIXES`, so `classifyLegacyPath` returns `{ kind: 'gone', status: 410, reason:
'forum-account' }`. `src/middleware.ts:19` states that `.php` is deliberately *not* excluded from the
matcher for exactly this reason, and rewrites to `/gone`, which answers 410 with the branded page
(D-32). Pinned by `tests/legacy-redirects.test.mjs:32,63` and exercised end-to-end as
`GONE_EXAMPLE` in `tests/e2e/public-surface.spec.ts:10`. `normalizeRedirectPath` strips the query, so
`/wp-login.php?action=register` and `?redirect_to=…` resolve to the same 410.

**Preserved inventory (not app code):** 1,232 `/wp-login.php` and `/wp-login.php?action=register`
hrefs inside the migrated page markup and per-page nav blocks of
`src/data/legacy-site-content.json`, plus `Docs/sluglines-content-inventory.md:23–24,38–39`. These
are content under D-13's preservation rule, they survive unchanged, and middleware answers them
before any of them can be followed to a rendered page.

**One inert survivor, deliberately left alone:** `src/lib/legacy-content.ts:198` builds a utility
route record for `/wp-login.php` ("preserved as legacy links"). Middleware runs before routing, so
the catch-all page never renders it — it is the inventory's record of a URL the policy answers 410.
Removing it would edit preserved content to no observable effect; it is noted, not changed.

**New app code links to no WordPress identity surface.** The one place that still advertised
WordPress REGISTER — the footer — was corrected by **D-92** / issue #142, and
`tests/site-claims.test.mjs` now asserts `/REGISTER/` does not appear in `src/app/layout.tsx`. The
product's only identity surfaces are `/login`, `/verify`, `/onboarding` (§8 M2,
`Docs/consolidated-architecture.md:246`). Nothing to reconcile.

## What would have to happen instead

A rename of the authenticated board is a product decision, not a slice. It needs an owner entry in
`Docs/DECISIONS.md` superseding §7.1, §10 and §8 M3's naming, and it needs to say what happens to the
Fast Board and to `CheckInStatusPanel` — because the question underneath the brief is not "which URL"
but "do the coordination board and the fast board stay two screens". Nothing on `origin/main`
answers that, and no open issue asks it.

The *real* route work this slice sat next to is §12 P1's route-group restructure, which is
behaviour-preserving by its own terms and changes no authenticated URL. That is a different brief and
needs its own issue.

## Issues this touches, and what it changes for them

- **#134, #135, #136, #140** — the four board/sign-in repairs merged on 2026-09-06 (D-84, D-85, D-86,
  D-90). All four are open under the definition of done and all four have DONE criteria written
  against `/board` or `/dashboard` by name. A redirect would have invalidated the evidence they are
  waiting on; nothing here disturbs them.
- **#143** — offer visibility is statewide; the corridor scoping `0002` deferred never landed. The
  nearest thing to a live "board contract" question, and it is about *scoping*, not about the URL.
  It was already handed back once with a proposal rather than built as stated.
- **#148** — a rider holding a CONFIRMED seat cannot withdraw it. Board behaviour, URL-independent.
- **#47, #25** — why none of the above can close from a session: every preview is behind Vercel
  Authentication and `sluglines.com` is still the WordPress site.

No issue was opened or commented on for this slice. If the owner wants the question asked, it wants a
new issue titled for the product decision, not for the redirect.

## Gates

Not run: nothing under `src/`, `tests/` or `supabase/` changed, and this file is a dated record, which
no test enumerates (`tests/baseline-n.test.mjs` measures `tests/` only; `tests/site-claims.test.mjs`
reads `Docs/intent/`). Baseline N is unmoved at 56 files / 2,070 assertion call sites.
