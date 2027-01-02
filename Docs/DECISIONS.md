# Sluglines — Decision Log

Append-only decision record. Each entry states the decision, the evidence behind it, and its
status. Nothing here is inferred: where a fact could not be verified within this session's
authorised scope, the entry says `PENDING` or `BLOCKED` and names what is needed to close it.

**Architecture input:** `Docs/consolidated-architecture.md` — currently **rev. 6**. Entries below are
dated; each was written against the revision current at its own date, and D-1 records rev. 5.3 as
the one originally adopted.
**First slice executed:** P0-adapted (see D-3), 2026-08-14, on branch `codex/phase-3-4` — since
merged as PR #1. **`main` is now the only live branch.**

---

## D-1 — rev. 5.3 adopted as the architecture input

**Decision:** `Docs/consolidated-architecture.md` **rev. 5.3** is adopted as the governing
architecture and product plan for Sluglines.

**Header verification (required by the rev. 5.3 §12 preamble):** the source file's `**Status:**`
line reads *"Proposed rev. 5.3"*. Verified before any change was made. The document was copied
byte-identically into this repo at `Docs/consolidated-architecture.md` (`diff` clean
against the source at `C:\Users\kalai\Projects\Temp\Sluglines\`).

**Status:** ADOPTED.

**Scope caveat carried forward from the document itself:** rev. 5.3's own §18 addendum states that
its final six residual fixes were **not** re-certified by a fourth cold-reader loop. Adopting rev.
5.3 adopts that uncertainty too; it is not treated here as fully certified.

---

## D-2 — Canonical implementation repo overridden to `sluglines`

**Decision:** the canonical implementation repo is **`sluglines`**
(`https://github.com/cybersecurity-cell/sluglines`), overriding rev. 5.3.

**Conflict being resolved:** rev. 5.3 §5 and §12 target `Sluglines-AI` as the canonical repo and
explicitly say "Until Q1 is decided, §12 targets `github.com/cybersecurity-cell/Sluglines-AI`".
rev. 5.3 §15 Q1 ("which repo *name* survives") was left open for a human.

**Resolution:** the human has decided §15 Q1 in favour of the `sluglines` name. rev. 5.3 §5
anticipated exactly this: *"if it resolves to 'transplant into the `sluglines` repo', the §12
prompts' repo URL changes but nothing else in this document does."* This entry is the one-line
DECISIONS.md change that §15 Q1 said it would require.

**Consequence:** all P0 destinations that rev. 5.3 pins to "the canonical repo" resolve to
`sluglines`, not `Sluglines-AI`.

**Status:** DECIDED (human).

**Open consequence — NOT resolved by this entry:** rev. 5.3's §5 rationale for choosing
`Sluglines-AI` as the *code* base (identity, RLS posture, state machine, ~98-test live-DB suite)
is unaffected by the repo-*name* decision. Deciding that the `sluglines` name survives does **not**
by itself decide whether `Sluglines-AI`'s code is transplanted into it, or whether the app is
rebuilt here. That is a distinct, still-open decision — see D-13.

---

## D-3 — P0 is executed as a "P0-adapted" slice

**Decision:** Phase 0 is executed as an adapted slice scoped to what is valid in the `sluglines`
repo as it actually exists, not as rev. 5.3's P0 literally reads.

**Reason:** rev. 5.3's P0 task list is written against `Sluglines-AI`'s file tree. A large part of
it refers to artefacts that do not exist in this repo: `lib/domain/**`, `lib/ai/**`, a migrations
directory with 24 sequential migrations, a live-database RLS test harness, `.claude/skills/*`
security-gate skills, and an existing `ci.yml` with jobs for the new scans to run "alongside".
Executing those steps here would mean inventing the referents, which rev. 5.3 §12's preamble
forbids ("never guess a path").

**What the adapted slice covers:** D-4 (baseline), D-5..D-7 (identities, verification, staging),
D-8 (OTP), D-9 (costs), D-10 (lint boundary), D-11 (deferrals), D-12 (PR #1), plus the repo
changes listed in "Changes made" below.

**Status:** EXECUTED.

---

## D-4 — Baseline test count `N` for this repo

**Decision:** the P0 baseline for the `sluglines` repo is recorded as:

| Measure | Value |
|---|---|
| Test files (`tests/*.test.mjs`) | **12** |
| Assertion calls across those files | **137** |
| Suite result at baseline | **green** (`npm run test` exit code 0) |
| Suite kind | Pure Node assertions over local TypeScript modules — **no database** |

`N` for this repo is therefore **12 test files / 137 assertions**, green as of 2026-08-14.

**Per-file assertion counts** (so a later phase can detect silent deletion, not just totals):

| File | Asserts |
|---|---|
| `checkins.test.mjs` | 8 |
| `community-channels.test.mjs` | 10 |
| `homepage-content.test.mjs` | 2 |
| `how-it-works.test.mjs` | 6 |
| `legacy-content.test.mjs` | 21 |
| `legacy-posts.test.mjs` | 8 |
| `location-fallbacks.test.mjs` | 6 |
| `locations.test.mjs` | 2 |
| `public-route-files.test.mjs` | 11 |
| `site-content.test.mjs` | 6 |
| `spot-directory.test.mjs` | 54 |
| `spot-search.test.mjs` | 3 |

### Why rev. 5.3's "~98 live-RLS baseline" does not apply here

rev. 5.3 §1/§5 records a baseline of *approximately 98 tests* and instructs P0 to record the exact
count as `N`. **That number describes `Sluglines-AI`'s Vitest suite running against a live Supabase
database.** It cannot be recorded as this repo's `N`, because:

1. **Different repo.** Under the D-2 override the canonical repo is `sluglines`; the ~98-test suite
   lives in `Sluglines-AI` and was not ported by this slice.
2. **Different instrument.** The ~98 figure counts live-database RLS tests — positive and negative
   policy assertions executed against real Postgres. This repo's suite has no database dependency
   whatsoever; it asserts over static content and directory/search helpers.
3. **Nothing to test RLS against.** This repo's only schema artefact is `supabase/schema.sql`, and
   its policies are the ones rev. 5.3 §14 risks 1 and 4 flag as defective (`Anyone can update spot
   counts`; anonymous insert/update/**delete** on `riders` and `drivers`). An RLS suite here would
   currently be asserting the correctness of policies the architecture says to delete.

**Consequence for later gates:** rev. 5.3 says "every later gate references that recorded `N`, not
this approximation". Later gates in **this** repo must reference **12 files / 137 assertions**,
and must not be read as satisfying the ~98 live-RLS bar — those are different measurements of
different things. Adopting `Sluglines-AI`'s suite (D-13) would replace this `N`, and that
replacement must be recorded as a new entry here.

**Status:** RECORDED.

---

## D-5 — Approved identities

The following are the **only** identities authorised for this work. Anything not on this list is
out of scope and must be escalated before use.

| Kind | Identity |
|---|---|
| Local implementation repo | `C:\Users\kalai\Projects\sluglines` |
| GitHub | `https://github.com/cybersecurity-cell/sluglines` (public; owner is a user account) |
| Supabase project ref | `bwpguotjzczmieeepczf` |
| Vercel project | `https://vercel.com/kalaikandasamy-4291s-projects/sluglines` (project `sluglines`) |
| GCP project (only if truly needed) | `sluglines-504318` |

**Explicitly NOT an implementation target:** `Sluglines-AI`. Documentation may be read or copied
from it; no source edits, git operations, installs, tests, or deploys there.
**Explicitly untouched:** `SluglinesAgent` (see D-11).

**Status:** BINDING.

---

## D-6 — The three rev. 5.3 §2 UNVERIFIED checks

rev. 5.3 §2 carries three items as UNVERIFIED and assigns their verification to P0. All three are
properties of **`Sluglines-AI` and its Vercel project**, neither of which is in the D-5 authorised
identity set. None was verified. None is fabricated below.

| # | Check (rev. 5.3 §2) | Status | Evidence / reason |
|---|---|---|---|
| U1 | The `Sluglines-AI` Vercel deployment is live | **PARTIAL — INCONCLUSIVE** | An unauthenticated public GET to `https://sluglines-ai.vercel.app/` returned **HTTP 307**. A deployment answers on that hostname; a 307 is consistent with an auth redirect. This establishes *reachability only* — not that the app is functional, current, or correctly configured. Not treated as verifying U1. |
| U2 | `Sluglines-AI` CI currently passes | **BLOCKED** | Requires reading Actions runs in the `Sluglines-AI` repo, which is outside the D-5 identity set. |
| U3 | No `ANTHROPIC_API_KEY` exists in the Vercel env config | **BLOCKED** | Requires `vercel env ls` (or dashboard) against the **`sluglines-ai`** Vercel project. Only the `sluglines` Vercel project is authorised (D-5). Not attempted. |

**Tooling note (so the block is understood as scope, not capability):** the Vercel CLI (v50.44.0)
and Supabase CLI (v2.109.1) are both installed locally, and a local `Sluglines-AI` checkout exists
at `C:\Users\kalai\Projects\Sluglines-AI`. The blocker is **authorisation, not access.**

**To close U2/U3, the operator must supply one of:**
- explicit authorisation to run read-only checks against the `Sluglines-AI` repo and its Vercel
  project (for U3, `vercel env ls` lists variable *names* only — no values need to be read or
  printed), **or**
- the answers directly, recorded here with their source.

rev. 5.3 §11's Phase 0 edge rules apply once these are checked: a dead deployment is *recorded and
proceeded past* (Phase 2 rebuilds the deployment path), and an unexpectedly present
`ANTHROPIC_API_KEY` is *recorded and left untouched* (it matters only at P5).

**Status:** U1 PARTIAL/INCONCLUSIVE; U2 BLOCKED; U3 BLOCKED.

---

## D-7 — Staging environment

> **CLOSED 2026-08-22 by D-40.** The staging target is the Supabase preview branch
> `phase-3-4-staging` (`xqonrogwwytkmqfinszp`) — rev. 5.3's own default. The plan question this
> entry could not answer was settled by demonstration: the branch has existed and been healthy since
> 2026-08-14 (D-28), so branching is available and no second project is needed. Vercel's
> non-production environments now point off production accordingly. Original text preserved below.

**Decision:** **UNKNOWN / PENDING.** No staging choice is recorded, because none could be
established from repo evidence without a dashboard-side action.

**What was checked:** the repo's branches (`main`, `codex/phase-1`, `codex/phase-3-4`, plus local
`claude/*` working branches) contain **no `staging` branch**; `.vercel/project.json` links this
directory to a Vercel project but does not describe a staging target; there is no
`supabase/config.toml` declaring preview branches.

**rev. 5.3's default (§11 Phase 0):** *"Supabase preview branch of the production project; a second
project only if preview branches are unavailable on the plan."* That default is recorded here as
the **proposed** choice, but it is **not** confirmed, because confirming it requires knowing whether
the Supabase plan for project `bwpguotjzczmieeepczf` includes preview branches — a billing/plan
fact that is a dashboard read.

**Source needed to close:** the Supabase plan tier for `bwpguotjzczmieeepczf` (does it include
branching?). With that, this entry resolves to either "Supabase preview branch" or "second project"
without further discussion.

**Not urgent:** rev. 5.3 §11 explicitly makes P0 *record the choice only* — provisioning happens at
P3, the first phase that uses it.

**Status:** ~~PENDING (blocking nothing before P3).~~ **CLOSED 2026-08-22 — see D-40.**

---

## D-8 — OTP configuration values

> **CLOSED 2026-08-22 by D-45** (issue #24). The cooldown and an attempt cap are applied to
> `bwpguotjzczmieeepczf` and captured in `Docs/2026-08-22-supabase-auth-config.md`. Two sub-items
> close as **not applicable rather than done** — there are no test-OTP ranges to disable, and
> CAPTCHA has no provider credential — and one closes **elsewhere**: the per-IP daily cap is edge
> middleware. Read D-45 for what is genuinely enforced and what is not. Original text below.

**Decision:** the rev. 5.3 §8 M2 values are **recorded as the intended configuration**; **none has
been applied or verified.**

| Control | Intended value (rev. 5.3 §8 M2) | Status |
|---|---|---|
| Resend cooldown | 60 s | **PENDING** — not applied |
| Verify attempts per number per hour | ≤ 5 | **PENDING** — not applied |
| OTP sends per IP per day | ≤ 10 | **DEFERRED to P2** — rev. 5.3 assigns this to edge middleware, not auth config |
| CAPTCHA on send | enabled | **PENDING [H]** — needs a provider credential (e.g. Turnstile) the operator may not hold |
| Generic errors (anti-enumeration, T10) | required | **PENDING** — not applied |
| Test phone ranges with deterministic OTPs | disabled in production | **DEFERRED to P2** — rev. 5.3 assigns the measurement to P2 |

**Why nothing was applied:** every one of these is a change to the Supabase Auth configuration of
the production project `bwpguotjzczmieeepczf`. That is a dashboard-side / project-configuration
mutation, which this session is instructed to stop and report on rather than perform. **No OTP
config artefact was captured**, because capturing one requires the same authenticated read.

Per rev. 5.3 §11's Phase 0 edge rules, the CAPTCHA sub-item is *already* allowed to be `[H] pending`
without failing the gate. The other items are pending here for a different reason (authorisation),
and that difference is stated rather than blurred.

**Additional current-state fact:** this repo's `supabase/schema.sql` contains **no auth or OTP
configuration at all** — it defines `spot_status`, `profiles`, `commute_log`, `riders`, `drivers`,
and `alerts`. There is no phone-OTP identity in this repo today.

**Status:** ~~PENDING — requires explicit operator authorisation for auth-config changes.~~
**CLOSED 2026-08-22 — see D-45.**

---

## D-9 — Cost caps

**Decision:** the rev. 5.3 §11 Phase 0 provisional caps are recorded in **`Docs/costs.md`**:

| Cap | Value | Kind |
|---|---|---|
| Model spend per assistant turn | ≤ $0.10 / turn | hard cap (P5 gate) |
| Model spend per month | ≤ $50 / month | alarm |
| SMS sends per day | 500 / day | alarm |

All three are explicitly **provisional**. None is currently measured — the instruments
(`agent_traces`, `manual_metrics`) do not exist in this repo. `Docs/costs.md` states that gap.

**Status:** RECORDED (provisional, unmeasured).

---

## D-10 — Lint boundary rule: no subject in this repo yet

**Decision:** the rev. 5.3 §8 dependency rule's first slice — *"forbid `lib/ai/**` imports from
everywhere except `app/**/assistant/**` and `lib/ai/**` itself"* — is **NOT IMPLEMENTED**, because
its subject does not exist here.

**Verified current layout** (rev. 5.3 §11 requires verifying actual paths at execution rather than
assuming):

- `src/lib/` contains: `checkins.ts`, `community-channels.ts`, `legacy-content.ts`,
  `legacy-posts.ts`, `legacy-spot-media.ts`, `location-fallbacks.ts`, `locations.ts`,
  `site-content.ts`, `spot-directory.ts`, `spot-search.ts`, `supabase/`.
- **There is no `lib/ai`, no `lib/domain`, and no `assistant` route.**
- `src/app/` contains: `[...legacyPath]`, `about-slugging`, `about-us`, `app`, `blog`, `dashboard`,
  `how-it-works`, `news`, `slug_pickup`, `slugging-rules`, `slugging-rules-and-etiquette`, `spots`.

A `no-restricted-imports` rule against `lib/ai/**` here would restrict nothing, and rev. 5.3's P0
measurement *"boundary-violation commit fails lint (then reverted)"* would be unprovable — there is
no import to violate it with. Adding a rule that cannot fail would be a gate that only looks green.

**What WAS done instead (a real prerequisite that was missing):** `npm run lint` was **broken** —
see D-14. It is now working, which is the precondition for any future boundary rule.

**Allowlist recorded for when the paths exist** (so the future slice does not re-derive it):

```
lib/ai/**            importable ONLY by:  app/**/assistant/**  and  lib/ai/**
lib/domain/**        may import:          lib/supabase only (never React, never lib/ai)
everything else      may import:          lib/domain, lib/supabase (never lib/ai)
```

**Status:** DEFERRED — subject does not exist. Becomes actionable the moment `lib/ai/` is created.

---

## D-11 — Deferred / not attempted, with exact reasons

Each item below was in rev. 5.3's P0 and was **deliberately not done**. The reason is stated so a
later session does not re-litigate it or assume an oversight.

| # | Item (rev. 5.3 P0) | Status | Exact reason |
|---|---|---|---|
| 1 | `0025_product_events.sql` (+ `manual_metrics`, `metrics_weekly`) | **DEFERRED** | This repo has **no migrations directory and no migration harness** — the only schema artefact is a single hand-maintained `supabase/schema.sql`. Numbering a migration `0025` implies a sequence 0001–0024 that does not exist here; it exists in `Sluglines-AI`. Creating it would produce a file with no runner, a misleading ordinal, and no way to apply or test it. |
| 2 | RLS tests for new tables | **DEFERRED** | Requires (a) the tables from item 1 and (b) a live-database test harness. This repo's suite is pure Node assertions with no DB connection (D-4). Both prerequisites are absent. |
| 3 | Live Supabase migrations against production | **NOT ATTEMPTED** | rev. 5.3 §11 explicitly authorises P0 to target the production project. That authorisation is **not exercised**: there is no migration to apply (item 1), and this session is instructed to stop and report before destructive or production DB operations. The rev. 5.3 authorisation is recorded here as available to a future slice, not consumed by this one. |
| 4 | Full `lib/ai` boundary lint rule | **DEFERRED** | See D-10 — no `lib/ai` exists. |
| 5 | Port assets to `lib/legacy/` + `docs/legacy/` | **NOT DONE** | rev. 5.3 pins these ports as *"from `codex/phase-3-4` into the canonical repo"*. Under the D-2 override, `sluglines`/`codex/phase-3-4` **is** the canonical repo and branch — the assets are already here, in place, at `src/lib/` and `Docs/sluglines-content-inventory.md`. The port is a no-op; moving files into a `lib/legacy/` holding area would be a pure restructure with no consolidation value, and rev. 5.3 declares those files *inert until P1* anyway. P1's restructure should place them directly. |
| 6 | `SluglinesAgent`: git init + rotation artefact | **NOT TOUCHED** | Out of scope by explicit instruction for this session. rev. 5.3 §14 risk 2 (live credentials in plaintext, no VCS) **remains open and is High severity.** See D-15. |
| 7 | WhatsApp volume baseline | **PENDING [H]** | Human measurement. See D-15. |
| 8 | Founding-driver recruitment | **PENDING [H]** | Human task. See D-15. |

**Status:** RECORDED.

---

## D-12 — Draft PR #1

**Decision:** PR #1 is **left OPEN**. It was not closed.

**Facts:** `gh pr list` reports PR #1 — *"[codex] Build live slugline check-ins"* — state `OPEN`,
`isDraft: true`, head branch **`codex/phase-3-4`**.

**Why it was not closed**, despite rev. 5.3 P0 task (2) saying "Close draft PR #1 with a decision
reference":

1. **The premise inverted under D-2.** rev. 5.3 wanted PR #1 closed because, in its model,
   `sluglines` was a *non-canonical content repo* whose check-in tables (§14 risk 1) must never
   merge. Under the D-2 override, `sluglines` is the canonical repo and **`codex/phase-3-4` — PR
   #1's own head branch — is the active working branch**, the branch this P0-adapted slice is
   committed to.
2. **Closing it would be ambiguous.** Closing a PR while simultaneously committing new canonical
   work onto its head branch sends contradictory signals about the branch's status, and would need
   an immediate replacement PR.
3. **The instruction is conditional.** This session was told not to close PR #1 unless it could be
   done "safely without ambiguity". Condition not met.

**Still valid and NOT waived:** rev. 5.3 §14 risk 1 stands — PR #1's `riders`/`drivers`/`alerts`
tables allow any anonymous client to update or delete any other user's row. Confirmed directly in
`supabase/schema.sql`, which contains the policies `Anyone can update spot counts`,
`Public update own rider check-in`, `Public delete rider check-ins`, `Public update own driver
check-in`, and `Public delete driver check-ins`. **This schema must not reach production as
written**, regardless of what happens to the PR.

**To close this entry, the human must decide:** does `codex/phase-3-4` become the mainline of the
canonical repo (in which case PR #1 should be retargeted/retitled, not closed), or is it superseded
by a transplant from `Sluglines-AI` (in which case close it with a reference to D-2 and D-13)?
That is D-13.

**Status:** OPEN — deliberately, pending D-13.

---

## D-13 — CLOSED: the core is **rebuilt** inside `sluglines`, not transplanted

> **Decided 2026-08-14 by the human.** The original OPEN text is preserved below the decision, as
> the record of what the question was. First implementation slice: the rebuild-foundation slice
> recorded at the end of this file.

**Decision:** the application core is **rebuilt inside the `sluglines` repo from the rev. 5.3
specification**. `Sluglines-AI`'s code is **not** transplanted.

**Consequences — each is a commitment, not an aspiration:**

1. **`Sluglines-AI` becomes reference and documentation only.** It may be read for design intent;
   no file is copied into this repo as implementation, and D-5's "explicitly NOT an implementation
   target" now covers reading-for-transplant as well as writing. Where rev. 5.3 describes a
   `Sluglines-AI` artefact (a migration ordinal, a test count, a skills file), that description is
   a **content specification** to be satisfied here, not a file to be reproduced.
2. **This repo must grow its own migration harness, RLS posture, domain layer and test harness.**
   None of it arrives for free. Every D-11 deferral that was blocked on "the transplant brings it"
   is now blocked on nothing and must be built: see D-21 (migration harness), D-23 (RLS test
   harness), D-26 (`lib/domain`).
3. **`N` does not get replaced by `Sluglines-AI`'s ~98.** D-4 anticipated that a transplant would
   replace the baseline. It will not. This repo's `N` grows by the tests each rebuild slice adds
   (see D-25 for a correction to the recorded baseline itself).
4. **PR #1 is retargeted, not closed.** D-12's condition resolves in favour of the first branch:
   `codex/phase-3-4` is the mainline of the canonical repo. PR #1 should be retitled and
   retargeted rather than closed with a supersession reference. That is a GitHub-side action and
   was **not** performed by the rebuild slice, which was not authorised to push.
5. **The legacy schema is quarantined, not deleted.** See D-24.

**The concrete sequence to P1/P2**, in dependency order. Each item names its blocker so the next
session does not have to re-derive the ordering:

| # | Step | Blocked by | Status |
|---|---|---|---|
| 1 | Migration harness + static SQL security analyser | — | **DONE** (D-21) |
| 2 | Rebuild-foundation migration: `members`, `audit_events`, `presence_checkins`, default-deny RLS, SECURITY DEFINER writers | 1 | **DONE**, applied to preview (D-22 **CLOSED**, D-28) |
| 3 | `lib/domain` boundary + offer state machine as committed data | — | **DONE** (D-26) |
| 4 | Live-database RLS test harness (positive + negative), against a non-production target | staging choice (D-7) | **DONE** (D-28) — `tests/live-rls.test.mjs`, 38 assertions against `xqonrogwwytkmqfinszp` |
| 5 | Apply migrations `0001+` to a real database | 4, and explicit operator authorisation | **DONE for preview** (D-28, D-30) — `0001`–`0003` applied to the branch; production untouched, `0004` unapplied anywhere |
| 6 | M2 identity: phone-OTP wiring, `/login` `/verify` `/onboarding`, OTP abuse controls | 5, D-8 | **OPEN** |
| 7 | M3 offers/reservations tables + the state-machine SQL functions (revision checks, idempotency keys), checked against step 3's committed table | 5, 6 | **WRITTEN, unapplied and unproven** (D-27) — the SQL exists and is statically verified; 5 and 6 still gate any claim that it *works* |
| 8 | P1 restructure to §8 route groups; ESLint boundary rule completed once `lib/ai` exists | 3, 7 | **OPEN** (D-10) |
| 9 | `0026` 43-spot directory seed; `/[...legacy]` handler with the 165-route test | 8 | **OPEN** |
| 10 | Content preservation: the existing `src/lib/*` content libraries and 405 built routes survive the restructure unchanged in behaviour, asserted by the existing suite passing pre- and post-restructure | 8 | **OPEN** |
| 11 | P2 public aggregates (`0027`), the three anonymous-callable functions, and legacy write-path retirement | 9, 10 | **OPEN** |

**Content preservation is a hard constraint on all of the above.** The rebuild replaces the
*schema and domain core*; it does not replace the content site. The 405 built routes, the legacy
redirect inventory, and `src/lib/{spot-directory,legacy-content,site-content,...}.ts` are carried
forward. rev. 5.3 §11 P1's "behaviour-preserving; suite green before/after at count N" is the
instrument, and no rebuild slice may reduce the passing test set to satisfy a restructure.

**Status:** DECIDED (human), 2026-08-14. No longer blocks P1.

<details>
<summary>Original entry, as written when this was open</summary>

**This is the highest-value open question and D-2 does not answer it.**

D-2 settled the repo *name*. It did not settle whether this repo receives `Sluglines-AI`'s
application core — phone-OTP identity, the offer/reservation state machine, default-deny RLS, the
~98-test live-DB suite, the tool gate — or whether that core is rebuilt here.

rev. 5.3 §5's analysis is unchanged by the naming decision and is worth restating: porting this
repo's *content* onto that *core* is a content task; the reverse means rebuilding identity, the
state machine, the RLS suite, and the tool gate from scratch.

Almost every deferral in D-11 collapses the moment this is decided: the migration harness, the RLS
test harness, `lib/domain`, and `lib/ai` all arrive with the transplant.

**Status:** OPEN — human decision required. Blocks P1.

</details>

---

## D-14 — `npm run lint` was broken; fixed mechanically

**Finding:** `npm run lint` (`next lint`) did not run. With no ESLint configuration present, it
dropped into Next's **interactive setup prompt** ("How would you like to configure ESLint?"), which
in a non-interactive context is a hang or a non-zero exit. Exit code was **1**.

**This is a real gap, not cosmetic:** the repo had a lint gate that had never been executable, so
no lint signal had ever gated anything — and rev. 5.3's P0/P1 boundary-rule measurements are all
expressed as "fails lint".

**Fix:** added `.eslintrc.json` extending `next/core-web-vitals`, using the already-installed
`eslint@8` and `eslint-config-next@14.2.0` — no new dependencies. Non-source directories (`AI/`,
`Docs/`, `public/`, `.next/`) are ignored.

**Result:** `npm run lint` now exits **0**, reporting 4 warnings and 0 errors. The warnings
(`no-img-element` ×3, `react-hooks/exhaustive-deps` ×1) are in pre-existing and
currently-uncommitted UI work and were **deliberately left unfixed** — fixing them is not this
slice's scope and would alter the user's in-flight changes.

**Status:** FIXED.

---

## D-15 — `[H]` / `[C]` items outstanding

Per rev. 5.3 §11, `[H]` (human-performed) and `[C]` (calendar-scoped) items are out of an
implementing session's scope and must be reported as pending, never as done.

| Item | Tag | Status | Note |
|---|---|---|---|
| `SluglinesAgent` credential rotation | `[H]` rotation, `[S]` artefact | **PENDING** | rev. 5.3 §14 risk 2, **High**: live OAuth credentials in plaintext, no VCS. Out of scope for this session by instruction. rev. 5.3 §11 makes the rotation artefact a **Phase 1 entry criterion** if still pending at P0 exit — it is pending, so that criterion is now live. |
| Founding-driver recruitment (3–5 Horner drivers) | `[H]` | **PENDING** | Phase 3 gate requires ≥3 active. rev. 5.3 notes recruitment "starts now" — long lead time, worth starting before P1 completes. |
| WhatsApp volume baseline | `[H]` | **PENDING** | Template (rev. 5.3 §11): per group, **one integer per week, minimum two observation weeks, averaged**. Groups: **Horner Rd ↔ L'Enfant/GSA** and **Horner Rd ↔ 18th St**. Record **aggregate integers only** — no names, no numbers, no message content. This is the denominator for Phase 3's "≥25% of baseline" gate; without it that gate is uncomputable. |
| Pilot scope (§15 Q4) | `[H]` | **OPEN** | One group or both. Decides Phase 3 invite and gate denominators. |
| §15 Q2, Q3, Q5, Q6 | `[H]` | **OPEN** | Legacy archive; SluglinesAgent keep/retire; founding-driver thank-you; leaderboard keep/cut. |

**Status:** REPORTED PENDING.

---

## D-16 — Document overrides and inaccuracies found

Recorded per instruction. These are places where rev. 5.3 does not match the repo as it exists.

| # | Item | Type | Detail |
|---|---|---|---|
| 1 | Canonical repo | **Override** | rev. 5.3 targets `Sluglines-AI`; overridden to `sluglines` (D-2). rev. 5.3 §5 anticipated this. |
| 2 | `~98` test baseline | **Inapplicable** | Describes `Sluglines-AI`'s live-DB suite. This repo's `N` is 12 files / 137 assertions, a different instrument (D-4). |
| 3 | `0025_product_events.sql` | **Referent missing** | No migrations directory or harness in this repo; the `0025` ordinal presumes a sequence that exists only in `Sluglines-AI` (D-11.1). |
| 4 | `lib/ai/**` boundary rule | **Referent missing** | No `lib/ai`, no `lib/domain`, no `assistant` route in this repo (D-10). |
| 5 | *"the three new CI jobs green **alongside the pre-existing jobs**"* | **Inaccurate for this repo** | There were **no** pre-existing CI jobs — `.github/workflows/` did not exist. The three new workflows are this repo's first CI. |
| 6 | *"Update `AI/README.md` — its 'implementation: not started' claim is false"* | **Accurate, and corrected** | The claim was indeed false (`Sluglines-AI` is a substantially complete build). Corrected in place, not deleted, per rev. 5.3 (D-17). |
| 7 | `docs/` vs `Docs/` | **Path deviation** | rev. 5.3 says `docs/`. This repo already tracks **`Docs/`** (`Docs/sluglines-content-inventory.md`) and sits on a case-insensitive filesystem (`core.ignorecase=true`), where `docs/` and `Docs/` are the *same directory*. Committing both casings would create a tree that cannot be checked out cleanly on Windows or macOS. **All P0 documents therefore use the existing `Docs/` casing.** Read every rev. 5.3 reference to `docs/X` as `Docs/X`. |
| 8 | rev. 5.3 §5 comparison table, "CI: none" for the `sluglines` repo | **Confirmed** | Verified — no workflows existed. Now three exist. |
| 9 | rev. 5.3 §14 risk 1 / risk 4 (open anonymous write & delete) | **Confirmed in this repo** | `supabase/schema.sql` contains `Anyone can update spot counts`, plus public insert/update/**delete** policies on `riders` and `drivers` (D-12). |
| 10 | rev. 5.3 §2 "no working-tree state" caveat | **Material here** | rev. 5.3 assessed this repo from committed state only. At session start the working tree carried **uncommitted modifications** to `globals.css`, `layout.tsx`, `Navbar.tsx`, `SpotDetailLayout.tsx`, `SpotQuickFacts.tsx`, `spot-directory.ts`, `spot-directory.test.mjs`, plus untracked `public/` and `src/lib/legacy-spot-media.ts`. All were preserved untouched. |
| 11 | rev. 5.3 §11 Phase 0 "N baseline + new P0 tests, all green" | **Partially inapplicable** | This slice adds **no new tests** — it adds CI gates. There were no new tables or code paths to test (D-11.1, D-11.2). The baseline suite is green and unchanged at 12/137. |

**Status:** RECORDED.

---

## D-17 — `AI/README.md` corrected

**Finding:** `AI/README.md` stated *"Application implementation: not started"*. rev. 5.3 §14 risk 5
flags this as false, and it is: `Sluglines-AI` is a substantially complete build (24 migrations,
28 commits, a live-DB RLS suite).

**Action:** corrected in place. rev. 5.3 explicitly says **update, don't delete** — §11's deferred
list cites `AI/docs/specs/2026-07-18-sluglines-ai-phased-design.md`, a file inside that folder, so
deleting the directory would break a live reference. Scope kept tight: the status block was
corrected and a pointer to rev. 5.3 added; the rest of the file is unchanged.

**Status:** FIXED.

---

## D-18 — CI security workflows added

**Decision:** three GitHub Actions workflows were added — this repo's first CI.

| Workflow | Job(s) | Instrument |
|---|---|---|
| `.github/workflows/audit.yml` | `npm-audit` | `scripts/audit-check.mjs` over `npm audit --json`, high/critical threshold, with a documented exceptions file |
| `.github/workflows/static-analysis.yml` | `codeql`, `typecheck` | CodeQL (`javascript-typescript`, `security-and-quality`) + `tsc --noEmit` |
| `.github/workflows/secret-scan.yml` | `gitleaks`, `tracked-env-files` | gitleaks over full history (`fetch-depth: 0`) + a deterministic tracked-`.env` backstop |

**"static-analysis distinct from ESLint" — how the distinction is real:** ESLint is a
single-file style/pattern linter. CodeQL performs **interprocedural dataflow / taint tracking**
across the whole repo, which is the class of analysis ESLint structurally cannot do. `tsc --noEmit`
is whole-program type checking, isolated from `next build` so a type regression reports as a type
failure rather than a build failure.

**No heavyweight dependencies were added.** The audit gate is a single ~130-line Node script using
only Node built-ins. CodeQL and gitleaks are marketplace actions, not project dependencies.

### The audit exceptions mechanism

`.github/audit-exceptions.json`. Every entry requires `advisory` (GHSA) or `package` scope,
`reason`, `approvedBy`, and `expires` (YYYY-MM-DD). Design point: **an expired entry does not waive
anything and fails the job**, which forces a re-review rather than letting accepted risk become
permanent silently.

**Baseline at time of writing:** `npm audit` reports **14 vulnerabilities (2 low, 11 high, 1
critical)**. All high/critical findings are currently waived with dated, reasoned entries, so the
gate passes — see D-19 for the one that genuinely matters.

**Status:** ADDED. Verified locally (see "Verification" below). Not yet observed running on GitHub.

---

## D-19 — RESOLVED: critical `next@14.2.0` advisory fixed by the 14.2.35 bump

> **Update — 2026-08-14, dependency-security slice.** This is now **CLOSED**. `next` was bumped
> 14.2.0 → 14.2.35 and the critical advisory **GHSA-f82v-jwr5-mffw is cleared**. npm audit went
> from 14 vulnerabilities (2 low, 11 high, 1 critical) to **7 (2 low, 5 high, 0 critical)**, and
> nine waivers were deleted. The original entry is preserved below for the record; see **D-20**
> for the residual high-severity `next` advisories that a 14.2.x bump could not reach.

**Flagged prominently because it is the single most consequential finding of this slice.**

`next` is pinned at exactly **14.2.0** and carries a **critical** advisory —
[GHSA-f82v-jwr5-mffw, *Authorization Bypass in Next.js Middleware*](https://github.com/advisories/GHSA-f82v-jwr5-mffw)
— plus ~30 further high-severity advisories (cache poisoning, SSRF, DoS, XSS).

**The fix is small and non-breaking:** npm reports the fix as **`next@14.2.35`**, which is
`isSemVerMajor: false` — the same 14.2.x line. It also clears the `postcss` high-severity cluster.

**Why this slice did not apply it:** the working tree carried uncommitted UI work (D-16.10), and a
framework bump under someone else's in-flight changes is not a change to make unilaterally. It
needs its own reviewable commit with a full `test` / `lint` / `build` pass.

**It is therefore waived in `.github/audit-exceptions.json` with a deliberately short expiry of
2026-09-15**, after which the `audit` job fails until it is addressed.

**Remediation:** set `"next": "14.2.35"` in `package.json`, `npm install`, re-run
`npm run test && npm run lint && npm run build`, then delete the `next` and `postcss` entries from
the exceptions file.

**Status:** ~~OPEN — recommended as the immediate next slice.~~ **CLOSED 2026-08-14** by the
dependency-security slice. The remediation above was applied in full, with one correction to its
premise: deleting the `next` and `postcss` entries outright was **not** possible (see D-20).

---

## D-20 — Residual high-severity `next` advisories need a Next 15 migration

**Raised by the dependency-security slice, 2026-08-14, as the successor to D-19.**

D-19 predicted that `next@14.2.35` would clear the whole `next` + `postcss` cluster and let both
waivers be deleted. **That prediction was half right.** What the audit actually showed after the
bump:

| | Before | After |
|---|---|---|
| npm audit total | 14 (2 low, 11 high, 1 critical) | **7 (2 low, 5 high, 0 critical)** |
| `next` advisories ≥ high | 12 (1 critical, 11 high) | 8 high |
| `postcss` advisories ≥ high | 2 high | 2 high (nested copy only) |
| Waiver entries | 12 | **3** |

**Cleared by 14.2.35:** the critical GHSA-f82v-jwr5-mffw, plus GHSA-gp8f-8m3g-qvj9 (cache
poisoning), GHSA-7gfc-8cq8-jh5f (authorization bypass), GHSA-mwv6-3258-q52c and GHSA-5j59-xgg2-r9c4
(RSC DoS).

**Not cleared, and not clearable on the 14.2.x line:** eight high advisories whose fixed-in ranges
all begin at **15.5.x** — GHSA-h25m-26qc-wcjf, GHSA-q4gf-8mx6-v5v3, GHSA-8h8q-6873-q5fj,
GHSA-c4j6-fc7j-m34r, GHSA-36qx-fr4f-26g5, GHSA-m99w-x7hq-7vfj, GHSA-89xv-2m56-2m9x,
GHSA-p9j2-gv94-2wf4. npm reports the only fix as `next@16.3.1` (`isSemVerMajor: true`). A Next
15/16 jump was explicitly out of scope for this slice.

Likewise the two `postcss` highs: the direct devDependency was raised to `^8.5.26` and that
top-level copy is clean, but `next@14.2.35` hard-pins `node_modules/next/node_modules/postcss` to
exactly **8.4.31** in its own `dependencies`, which cannot be overridden while staying on Next 14.

**Reachability was measured, not assumed.** This app has no `middleware.ts`, no i18n config, no
Server Actions (`'use server'` appears nowhere in `src/`), no rewrites in `next.config.js`, and no
custom server. That structurally rules out four of the eight — the i18n proxy bypass, both Server
Actions issues, and the rewrite-destination SSRF. Residual exposure is the RSC / WebSocket-upgrade
DoS and SSRF cluster, against a build that is 405 static paths plus two dynamic routes.

**Waived with a 2026-10-15 expiry** — shorter than the dev-toolchain waivers because these are
runtime-reachable in principle. The waiver text names the reachability assumptions explicitly so
that introducing middleware, i18n, Server Actions, rewrites, or a custom server invalidates it
early rather than silently.

**Remediation:** plan a Next 15 migration slice — `next >= 15.5.21`, `eslint-config-next` bumped in
lockstep, App Router codemods, full `test` / `lint` / `typecheck` / `build` / `audit:check` pass.
That single bump also unpins the bundled `postcss` and, with the matching `eslint-config-next`
major, clears the last `glob` waiver.

**Status:** OPEN — recommended as a near-term slice, but materially larger than D-19 was.

---

## D-21 — Migration harness established (file-based; no runner)

**Decision:** `supabase/migrations/` is created as this repo's migration harness, with
`scripts/sql-lint.mjs` as its static security analyser and `supabase/migrations/README.md` as its
convention document. This closes the D-11.1 deferral, whose stated reason ("no migrations directory
and no migration harness") was itself the thing to fix once D-13 chose rebuild.

**Deliberately *not* included: a runner.** Nothing in this repo applies SQL to a database. There is
no `supabase db push`, no connection string, no live suite. The harness is a *file* convention plus
a *text* analyser, and both run offline.

**Why that split rather than wiring the Supabase CLI now:** the only database in the authorised
identity set (D-5) is the **production** project `bwpguotjzczmieeepczf`. A harness whose only
possible target is production is not a test harness. Wiring one would either sit unused or invite a
production apply, so the file/static half ships now and the live half waits for a non-production
target (D-7, D-23).

**Status:** ESTABLISHED.

---

## D-22 — Migration ordinals restart at `0001`; rev. 5.3 filenames are content specs

**Decision:** this repo's migration sequence starts at **`0001`**. rev. 5.3's migration filenames
are read as *content* specifications, not filenames to reproduce.

**Reason:** rev. 5.3 §11/§12 names `0025_product_events.sql`, `0026_full_spot_directory.sql` and
`0027_public_aggregates.sql`. Those ordinals index `Sluglines-AI`'s 24-migration history. Under
D-13 that history is not inherited, so reproducing the ordinals would encode a sequence that does
not exist here — exactly the objection D-11.1 raised, now resolved by renumbering rather than by
deferring.

**Mapping** (so no later session re-derives it). The right-hand column was "next free ordinal"
when this decision was written; every ordinal that has since been allocated is now named, which is
what closes it:

| rev. 5.3 filename | This repo | Phase | State |
|---|---|---|---|
| — (new; no rev. 5.3 equivalent) | `0001_rebuild_foundation.sql` | rebuild foundation | **APPLIED** to preview (D-28) |
| — (new; no rev. 5.3 equivalent) | `0002_ride_coordinator_state.sql` | M3 state machine | **APPLIED** to preview (D-28) |
| — (new; a correction to `0002`) | `0003_resolve_transition_conflicts.sql` | M3 conflict codes | **APPLIED** to preview (D-30) |
| `0026_full_spot_directory.sql` | **`0004_spot_locations_directory.sql`** | P1 | Written, `APPLIED: no` |
| `0027_public_aggregates.sql` | **`0005`** — next free ordinal | P2 | Not written. The two function *names* are already pinned by `lib/domain/public-counts.ts`, which is the contract this file must satisfy |
| `0025_product_events.sql` | next free ordinal when M10 is built | P0 content, deferred | Not written (D-11.1) |

**Why this closes rather than stays open.** The decision itself — renumber, treat rev. 5.3
filenames as content specs — was never in doubt after it was taken; what kept it open was that its
mapping pointed at ordinals nobody had allocated yet, so a later session still had to guess where
`0026`'s content would land. Two of the three unallocated rows are now allocated and one is pinned
by name from the TypeScript side. There is nothing left in this decision that a future session
could get wrong by reading it.

The `APPLIED:` state above is recorded here for navigation only. The rule in
`supabase/migrations/README.md` still stands: **only the session that applies a file changes that
file's header**, and no committed migration may claim `production` (enforced by
`tests/sql-migration-harness.test.mjs`).

### `0001_rebuild_foundation.sql` — what it contains and its applied state

Three tables, chosen because rev. 5.3 specifies them completely enough to write without inventing
anything: `members` (§8 M2), `audit_events` (§8 M7), `presence_checkins` (§8 M4). Plus seven
functions forming the entire write path.

**APPLIED: preview** (was `no` when this was written; D-28 applied it to the `phase-3-4-staging`
branch and changed the header). It has **not** been run against `bwpguotjzczmieeepczf`. The file
carries an `APPLIED:` header line, a test asserts no committed migration claims `production`, and
that line is only changed by the session that actually applies it.

Posture: RLS enabled on every table; **zero** insert/update/delete policies for any role; the three
SELECT policies are `to authenticated` with real predicates; every write goes through a
SECURITY DEFINER function that takes the actor from `auth.uid()` rather than from its arguments;
every function is revoked from `PUBLIC` before anything is granted back.

That last point is the one worth stating explicitly, because it is the easy thing to get wrong:
**Postgres grants `EXECUTE` on a new function to `PUBLIC` by default.** A migration can satisfy
every RLS rule and still hand anonymous callers a write path through the very functions that bypass
RLS. Analyser rule R9 exists for that, and it is the rule most likely to catch a future mistake.

**Status:** **CLOSED.** The renumbering is settled and every rev. 5.3 filename now maps to a named
ordinal in this repo or to a rule that names one. `0001` is applied to preview and proven live
(D-28); production is untouched.

---

## D-23 — Static SQL validation now; live RLS tests still owed

**Decision:** SQL security is currently enforced **statically**, by `scripts/sql-lint.mjs` under
`npm run test` and `npm run sql:check`. Positive/negative live-database RLS tests remain **owed**.

**The distinction matters and is not being blurred.** The analyser proves *"the SQL contains no
shape that grants an anonymous or authenticated client a direct table write."* It cannot prove
*"this policy predicate is correct."* A green `sql:check` is **not** an RLS verification, and
rev. 5.3 §12 constraint 2 ("default-deny RLS + positive and negative RLS tests in the same PR") is
therefore **partially satisfied only** — the default-deny half is evidenced; the tests half is not.

Eleven rules (R1–R11) are enforced and documented in `supabase/migrations/README.md`, together with
the analyser's known limits (overload-blind, shape-not-semantics, no catalogue awareness). Each rule
is exercised by a **negative** fixture in `tests/sql-migration-harness.test.mjs`, so the gate is
demonstrably able to fail — the D-10 objection to gates that only look green applies to this gate
too, and is answered rather than repeated.

**To close:** a non-production database target (D-7's staging choice), then a live suite asserting
anon-denied / member-denied / function-succeeds for each table.

**Status:** PARTIAL — static enforced, live owed. Step 4 of D-13's sequence.

---

## D-24 — Legacy `supabase/schema.sql`: quarantined, pinned, not dropped

**Findings, confirmed by reading the file rather than quoting rev. 5.3.** Eight write policies exist;
seven are reachable with no authentication whatsoever, because they carry no `TO` clause (Postgres
defaults that to `PUBLIC`) and an unconditional `using (true)`:

| Table | Command | Policy |
|---|---|---|
| `spot_status` | UPDATE | `Anyone can update spot counts` (rev. 5.3 §14 risk 4) |
| `riders` | INSERT | `Public insert riders` |
| `riders` | UPDATE | `Public update own rider check-in` |
| `riders` | DELETE | `Public delete rider check-ins` |
| `drivers` | INSERT | `Public insert drivers` |
| `drivers` | UPDATE | `Public update own driver check-in` |
| `drivers` | DELETE | `Public delete driver check-ins` |

(rev. 5.3 §14 risk 1 for the six `riders`/`drivers` rows.) The eighth, `Users update own profile`, is
at least scoped to `auth.uid() = id` and is not in the anonymous set. The policy names say "own", but
nothing in them is scoped to a person: identity in these tables is a **client-supplied `device_id`**,
so there is no principal to authorise against — any client can overwrite or delete any other
person's row.

**What this slice did:** added a `LEGACY SCHEMA -- QUARANTINED. DO NOT APPLY.` banner to the top of
the file (comment only; no SQL changed), and pinned the unsafe set in
`tests/legacy-schema-risks.test.mjs` so it cannot grow unnoticed and so removing an entry forces a
recorded decision.

**What this slice deliberately did NOT do:** drop or alter a single table, policy or function, in
the file or in any database. Two reasons. (1) These policies are the only write path the currently
deployed UI has; removing them before the replacement read/write path exists breaks a live site to
fix a schema that is already superseded on paper. (2) rev. 5.3 assigns the retirement to **Phase 2**
("Retire the legacy Supabase project's write paths", with a test proving the old policies are gone),
after the P2 public functions exist. Doing it early would be out of sequence, not ahead of schedule.

**The risk therefore remains live in production and is not mitigated by this slice.** It is
mitigated by P2. Recorded as open, not as handled.

**Status:** QUARANTINED IN REPO; **live risk OPEN**, owned by P2.

---

## D-25 — Correction to the D-4 baseline: `spot-directory.test.mjs` is 16 assertions, not 54

**Finding.** D-4 records `N` as 12 files / 137 assertions with a per-file table. Re-counting the
committed tree at `aa7b306` with the same instrument (source-level `assert.*` call sites) reproduces
**eleven of the twelve rows exactly**. The twelfth, `spot-directory.test.mjs`, contains **16**
assertion calls in 32 lines, not the recorded 54. `git log` shows the file's last change was
`be6ec65`, well before the P0 slice, and it contains no loops that could make executed assertions
exceed written ones.

Eleven exact matches and one 38-assertion gap is not a methodology difference; the recorded 54 most
plausibly counted a working-tree version of that file which D-16.10 lists as uncommitted at the time
and which never reached a commit.

**Correction.** The committed baseline is **12 files / 99 assertions**, not 12 / 137. Later gates
that reference `N` must use 99 for the pre-rebuild baseline. D-4's other eleven rows stand.

**After this slice:** **16 files / 178 assertions**, all green — the 12 baseline files unchanged, plus
four new files (`sql-migration-harness` 33, `offer-state-machine` 27, `legacy-schema-risks` 10,
`domain-boundaries` 9 = 79 new).

**Status:** CORRECTED. This is a bookkeeping fix, not a test regression: no test was deleted or
weakened by any slice, and the suite is green.

---

## D-26 — `lib/domain` created; its half of the boundary rule is now enforceable

**Decision:** `src/lib/domain/` is created with the rev. 5.3 §8 M3 offer state machine expressed as
committed data (`offer-state.ts`) and a barrel documenting the boundary (`index.ts`).

**This closes half of D-10, and only half.** D-10 deferred the boundary rule because its subject did
not exist — with no `lib/ai`, a `no-restricted-imports` rule against it could not be made to fail.
That reasoning still holds for the `lib/ai` half. But the rule has two halves, and the other one —
*`lib/domain/**` may import `lib/supabase` only; never React, never `lib/ai`* — now has a subject,
so it is enforced today by `tests/domain-boundaries.test.mjs` (allowlist check on every import
specifier, plus a `.tsx`/`'use client'` ban). That test also asserts `src/lib/ai` still does not
exist, so the day it appears, the test fails and the ESLint rule becomes due in the same change.

**Why a test rather than the ESLint rule:** the test fails inside `npm run test`, which is the gate
rev. 5.3 §12 constraint 7 requires output from. The ESLint rule lands with the P1 restructure, when
route groups and `lib/ai` paths exist for it to reference.

**On the state machine:** it is a transcription of the §8 M3 diagram, asserted edge-for-edge — the
test declares the spec's edge list independently and requires the module's table to equal it exactly,
so a stray edge fails as loudly as a missing one. It is a **reference, not an enforcement point**:
rev. 5.3 §12 constraint 6 makes the SECURITY DEFINER SQL functions authoritative. Those functions do
not exist yet (`offers` is a P1 table); pinning the machine first means they have something committed
to be checked against.

**Status:** DONE. D-10's `lib/ai` half remains DEFERRED, unchanged.

---

## D-27 — M3 state machine written in SQL, out of sequence, and verified only statically

**Decision:** `supabase/migrations/0002_ride_coordinator_state.sql` implements the rev. 5.3 §8 M3
Ride Coordinator state machine — `offers`, `reservations`, `offer_pickup_details`, and the two
tables rev. 5.3 §12 constraint 6 implies but does not name (`offer_transitions`,
`offer_idempotency_keys`) — with every transition a SECURITY DEFINER function carrying a revision
check and an idempotency key.

**It is taken out of the D-13 order deliberately, and the cost is stated first.** D-13 sequences
step 7 behind step 5 (a real database) and step 6 (M2 identity). Neither exists. This slice was
directed to proceed on the static harness anyway, which is a legitimate call — the SQL is fully
writable without a database and the *shape* properties are fully checkable without one — but it
means the following are **written and unproven**, not done:

| Claim | Status |
|---|---|
| The SQL contains no anonymous or authenticated direct write path to `offers`/`reservations` | **Proven statically** — `sql:check` + `tests/sql-migration-harness.test.mjs` |
| The SQL edge list is the rev. 5.3 §8 M3 graph and matches `lib/domain` | **Proven statically** — the test parses `offer_transition_allowed()` and compares it |
| Every transition takes a revision and an idempotency key, claims before applying, completes after | **Proven statically** — asserted per function, including ordering within each body |
| Any policy predicate is *correct* | **Unproven.** Needs a live Postgres (D-23) |
| The SECURITY DEFINER visibility helpers actually break RLS recursion | **Unproven.** The construction is standard; it has not been executed |
| The `FOR UPDATE` + revision pairing actually stops a concurrent oversell | **Unproven.** Concurrency is not observable in a text analyser |
| The file parses as SQL at all | **Unproven.** No Postgres has read it |

That last row is not pedantry. A static analyser proves things about the *text*; it does not
compile SQL. Nothing in `0002` may be described as working until step 5 exists.

### Design decisions taken while writing it, each with its reason

1. **`RELEASED` is transient, and two outcomes are two hops.** §8 M3 has no `OPEN -> RESERVED`
   edge, yet a one-seat offer plainly fills in one call; and it draws release as
   `RESERVED -> RELEASED -> OPEN`. Rather than invent a shortcut edge, both cases apply two hops
   through the same choke point inside one transaction. Each hop is revision-checked and recorded,
   and no client ever observes an offer sitting in `RELEASED`. The alternative — adding
   `OPEN -> RESERVED` to the graph — was rejected because the graph is a transcription, and a
   transcription that adds convenient edges is not one.
2. **The partial-unique index covers `ACTIVE` *and* `CONFIRMED`, not `ACTIVE` alone.** rev. 5.3's
   one-line summary says "partial-unique ACTIVE constraint". Read literally, the index stops
   holding the moment a reservation is confirmed, and a rider could take a second seat on the same
   offer. The index covers every state that occupies a seat, which is the constraint the summary
   describes. This is a strengthening, recorded because it is a deviation from the literal text.
3. **Idempotency claims are a separate table from the hop ledger.** One operation applies zero, one
   or two hops; a client retries *operations*. Keying idempotency off the ledger would leave a
   zero-hop operation (a rider taking one of three seats — seats move, state does not) with nothing
   to replay against. The claim's primary key is the serialisation point: a concurrent duplicate
   blocks on it rather than double-applying.
4. **A seat change with no state change still bumps the revision.** Otherwise two callers holding
   revision 4 both act on a seat count only one of them can still see.
5. **Corridor scoping of `offers_visible_for_caller` is NOT implemented.** rev. 5.3 §8 M3 scopes
   board visibility to "corridor pairs touching their active location set", which is defined
   against the §11 P1 locations directory — a table that does not exist. The committed policy is
   the strictly wider read (every `OPEN`/`PARTIALLY_RESERVED` offer) plus the participant clause
   exactly as specified. During the pilot's single corridor pair these are the same set, and the
   later change is a *narrowing*, so no member gains visibility by the deferral. Writing a scoping
   predicate against an absent table would have been a guess.
6. **`NO_SHOW` is absent from the reservation CHECK list.** rev. 5.3 §11 Phase 4 owns the no-show
   flow and this slice ships no writer for it. A state with no writer cannot be reached; committing
   it would make the machine look more complete than it is.
7. **`apply_offer_transition()` and `offer_expire_sweep()` are granted to nobody.** A
   client-callable "apply any transition" function would be a hole straight through every
   authorisation check in the entry points that call it. The test asserts the ungranted set by name.

**Status:** DONE as a static artefact. **Not applied, not executed, not behaviourally verified.**
D-23 is unchanged and now covers more surface than before.

---

## Changes made in this slice

| File | Change |
|---|---|
| `Docs/DECISIONS.md` | **New** — this file |
| `Docs/consolidated-architecture.md` | **New** — rev. 5.3 committed to the repo (byte-identical copy) |
| `Docs/costs.md` | **New** — provisional cost caps |
| `.eslintrc.json` | **New** — repairs the broken `next lint` gate (D-14) |
| `.github/workflows/audit.yml` | **New** — dependency audit gate |
| `.github/workflows/static-analysis.yml` | **New** — CodeQL + typecheck |
| `.github/workflows/secret-scan.yml` | **New** — gitleaks + tracked-`.env` backstop |
| `.github/audit-exceptions.json` | **New** — documented, dated audit waivers |
| `scripts/audit-check.mjs` | **New** — audit gate implementation |
| `package.json` | Added `typecheck` and `audit:check` scripts. **No dependency changes.** |
| `AI/README.md` | Corrected the false "implementation: not started" status (D-17) |

**Untouched, as instructed:** all pre-existing uncommitted user work; `SluglinesAgent`; every
`.env*` file; the `Sluglines-AI` repo; production Supabase; Vercel; DNS.

---

## Verification run in this slice

| Command | Result |
|---|---|
| `npm run test` | **PASS** — exit 0; 12 files / 137 assertions, unchanged from baseline |
| `npm run lint` | **PASS** — exit 0; 4 warnings, 0 errors (was **broken**, exit 1, before D-14) |
| `npm run build` | **PASS** — exit 0; 405 static paths generated |
| `npx tsc --noEmit` | **PASS** — exit 0 |
| `node scripts/audit-check.mjs` | **PASS** — exit 0; all high/critical waived with dated reasons |
| `node scripts/audit-check.mjs --exceptions=<absent>` | **FAIL as designed** — exit 1 (negative test proving the gate can fail) |
| Workflow YAML + exceptions JSON parse | **PASS** — all 3 workflows parse; all 12 exception entries carry reason/approvedBy/expires |

**Not verified:** the three workflows have not been observed executing on GitHub. YAML validity and
local equivalents of the audit/typecheck steps were confirmed; the CodeQL and gitleaks actions
themselves run only on GitHub.

---

## Recommended next slice

1. ~~**D-19** — bump `next` to 14.2.35 (critical advisory), verify all gates, drop the waivers.~~
   **DONE 2026-08-14** — see the dependency-security slice record below. Superseded by **D-20**
   (Next 15 migration for the eight residual high advisories), which is no longer the *smallest*
   next slice and should be sequenced against the items below rather than ahead of them.
2. ~~**D-13** — human decision: transplant `Sluglines-AI`'s core into this repo, or rebuild here.~~
   **DECIDED 2026-08-14 — rebuild.** See D-13 and the rebuild-foundation slice record below.
3. **D-6** — authorise the two blocked verification reads (U2, U3).
4. **D-15** — start the `[H]` long-lead items now: `SluglinesAgent` rotation (High severity, and a
   Phase 1 entry criterion), founding-driver recruitment, and the two-week WhatsApp volume baseline.

---

## Dependency-security slice — 2026-08-14

Follow-on to D-19. Scope deliberately limited to dependency versions; no application code touched.

### Version changes

| Package | Before | After | Kind |
|---|---|---|---|
| `next` | `14.2.0` | `14.2.35` | patch, same 14.2.x line |
| `eslint-config-next` | `14.2.0` | `14.2.35` | patch, kept in lockstep with the Next 14 runtime |
| `postcss` (direct devDep) | `^8.4.38` (resolved 8.5.8) | `^8.5.26` | minor, within existing range |
| transitive (`npm audit fix`) | — | — | non-breaking only; cleared `nanoid`, `ws`, `brace-expansion`, `minimatch`, `js-yaml` |

`eslint-config-next` was held on the 14.2 line on purpose: npm's suggested fix is `16.3.1`, which
would outpace the pinned Next 14 runtime. It moves with the runtime in the D-20 migration.

### Files changed

| File | Change |
|---|---|
| `package.json` | `next`, `eslint-config-next`, `postcss` version bumps |
| `package-lock.json` | regenerated by `npm install` + `npm audit fix` |
| `.github/audit-exceptions.json` | 12 entries → 3; `next` and `postcss` rewritten and narrowed |
| `Docs/DECISIONS.md` | D-19 closed; D-20 added; this record |

### Waivers removed (advisories no longer reported)

`@next/eslint-plugin-next`, `eslint-config-next`, `@typescript-eslint/parser`,
`@typescript-eslint/typescript-estree`, `brace-expansion`, `minimatch`, `js-yaml`, `nanoid`, `ws`.

### Waivers retained (narrowed, with re-checked reasons)

`next` (8 high, need ≥ 15.5.21 — expiry 2026-10-15), `postcss` (2 high, next-bundled 8.4.31 only —
expiry 2026-10-15), `glob` (1 high, dev lint toolchain — expiry 2026-11-14).

**No new waivers were added, and no waiver expiry was extended.**

### Verification

| Command | Result |
|---|---|
| `npm run test` | **PASS** — exit 0 |
| `npm run lint` | **PASS** — exit 0; same 4 pre-existing warnings, no regression |
| `npm run typecheck` | **PASS** — exit 0 |
| `npm run build` | **PASS** — exit 0; 405 static paths, unchanged from the pre-bump baseline |
| `npm run audit:check` | **PASS** — exit 0; 11 advisories ≥ high, 11 waived, 0 unwaived, 0 expired |
| `npm audit` | 14 vulns (2 low, 11 high, **1 critical**) → **7 (2 low, 5 high, 0 critical)** |

**GHSA-f82v-jwr5-mffw (critical, Authorization Bypass in Next.js Middleware) no longer appears in
`npm audit` output.** The repo now has zero critical advisories.

---

## Rebuild-foundation slice — 2026-08-14

The first implementation slice under D-13. Scope held deliberately narrow: establish the harness
and the security posture, not the product.

### Files changed

| File | Change |
|---|---|
| `Docs/DECISIONS.md` | D-13 closed (rebuild, consequences, 11-step sequence to P1/P2); D-21..D-26 added; this record |
| `supabase/migrations/README.md` | **New** — harness conventions, rules R1–R11 with sources, analyser limits, apply policy |
| `supabase/migrations/0001_rebuild_foundation.sql` | **New** — `members`, `audit_events`, `presence_checkins`; default-deny RLS; 7 SECURITY DEFINER functions. `APPLIED: no` |
| `scripts/sql-lint.mjs` | **New** — static SQL security analyser + CLI. Node built-ins only |
| `src/lib/domain/offer-state.ts` | **New** — rev. 5.3 §8 M3 state machine as committed data |
| `src/lib/domain/index.ts` | **New** — barrel + boundary documentation |
| `tests/sql-migration-harness.test.mjs` | **New** — 33 assertions; positive + one negative fixture per rule |
| `tests/legacy-schema-risks.test.mjs` | **New** — 10 assertions; pins the D-24 unsafe set |
| `tests/offer-state-machine.test.mjs` | **New** — 27 assertions; edge-for-edge against §8 M3 |
| `tests/domain-boundaries.test.mjs` | **New** — 9 assertions; §8 dependency rule for `lib/domain` |
| `supabase/schema.sql` | Quarantine banner only — a leading SQL comment block. **No SQL statement was added, removed or altered** (D-24) |
| `package.json` | Added the `sql:check` script. No dependency changes |

Two pre-existing tracked files were touched, both minimally and both because the task required it:
`supabase/schema.sql` (comment-only banner — the slice's whole point is that this file must not be
applied, and the file itself is where that has to be said) and `package.json` (one script line).
Nothing else in the working tree was modified; the tree was clean at slice start, the earlier
in-flight UI work having landed in `698ce45`.

### Not done, deliberately

| Item | Why |
|---|---|
| Applying any migration to `bwpguotjzczmieeepczf` | Out of scope and unauthorised. `APPLIED: no` |
| Dropping the legacy unsafe policies | rev. 5.3 Phase 2 work; would break the live write path (D-24) |
| Live RLS tests | No non-production target exists (D-7, D-23) |
| `lib/ai` or any assistant path | Phase 5. D-10's `lib/ai` half stays deferred |
| Wiring `lib/domain` into the UI | Not needed by any test; would enlarge the review surface |
| Retargeting PR #1 per D-13 consequence 4 | GitHub-side action; this slice was not authorised to push |
| `0025_product_events.sql` content | Still deferred; the harness that blocked it now exists (D-22) |

### Verification

| Command | Result |
|---|---|
| `npm run test` | **PASS** — exit 0; 16 files / 178 assertions (12 baseline files unchanged + 4 new) |
| `npm run lint` | **PASS** — exit 0; the same 4 pre-existing warnings, no new ones |
| `npm run typecheck` | **PASS** — exit 0 |
| `npm run build` | **PASS** — exit 0; route table unchanged, `/dashboard` and `/spots/[slug]` dynamic, the rest static |
| `npm run audit:check` | **PASS** — exit 0; 11 advisories >= high, 11 waived, 0 unwaived, 0 expired. No waiver added, removed or extended |
| `npm run sql:check` | **PASS** — exit 0; 1 migration, 47 statements, 0 violations |

The analyser's ability to fail is evidenced inside `npm run test` rather than by a manual negative
run: every rule R1–R11 has an unsafe in-memory fixture asserting the exact rule set it triggers.

**Not verified, and not claimed:** no database was contacted; no Supabase, Vercel or GCP state was
read or changed; the CI workflows were not observed running on GitHub.

### Recommended next slice

**Stand up a non-production database target, then apply `0001` to it and write the live RLS tests**
(D-13 steps 4–5, closing D-23 and D-7). That is the single highest-value next move, because every
remaining rebuild step depends on being able to prove a policy *behaves*, and right now nothing in
this repo can.

It needs two human inputs first, neither of which an implementing session can supply:

1. **D-7** — does the Supabase plan for `bwpguotjzczmieeepczf` include preview branches? Answer
   picks preview-branch vs. second project.
2. **Explicit authorisation** to create and write to that target.

If both are blocked, the next-best slice is **D-13 step 7** — the M3 `offers`/`reservations`
migration with its state-machine SQL functions, checked against the now-committed
`src/lib/domain/offer-state.ts`. It is fully static work, needs no database, and extends the same
harness this slice built.

> **Taken 2026-08-14.** Both human inputs were still blocked, so the fallback was executed. See the
> M3 ride-coordinator slice record below and **D-27**.

---

## M3 ride-coordinator slice — 2026-08-14

D-13 step 7, executed on the static harness because steps 4–5 remain blocked on the two human
inputs above. Full rationale and the honest limits of what this proves are in **D-27** — read that
before treating any of it as working software.

### Files changed

| File | Change |
|---|---|
| `supabase/migrations/0002_ride_coordinator_state.sql` | **New** — 5 tables, 5 read-only policies, 18 functions (12 client-callable), the §8 M3 edge list. `APPLIED: no` |
| `src/lib/domain/offer-transitions.ts` | **New** — the operation catalogue (which function owns which edge), revision and idempotency guards, SQLSTATE map, reservation states |
| `src/lib/domain/offer-state.ts` | Added `transitionPath()`, `stateAfterReservation()`, `stateAfterRelease()`; header now points at the SQL that enforces the machine |
| `src/lib/domain/index.ts` | Barrel re-exports for the above |
| `tests/offer-state-machine.test.mjs` | 27 → 127 assertions; adds the operations invariant, the guards, and the SQL↔TypeScript cross-check |
| `tests/sql-migration-harness.test.mjs` | 33 → 48 assertions; per-table M3 write-path proof, the granted-function allowlist, and an unsafe-`offers` negative fixture |
| `Docs/DECISIONS.md` | D-13 step 7 status; **D-27**; this record |

No other file was touched. No dependency changed. `supabase/schema.sql` was not read into anything
and not modified.

### What is actually enforced, and by which gate

| Property | Gate |
|---|---|
| Zero anonymous or authenticated direct write to `offers`, `reservations`, `offer_pickup_details`, `offer_transitions`, `offer_idempotency_keys` | `sql:check` R4/R7/R11 + a per-table block in `sql-migration-harness.test.mjs` naming each table, its RLS, its revokes, its single SELECT-only policy |
| Nothing in `0002` is granted to `anon` or `public` | harness test, over every `grant` statement in the file |
| Every SECURITY DEFINER function is revoked from `PUBLIC` | `sql:check` R9 |
| Only 12 named functions are callable by `authenticated`; the choke point and sweep are callable by nobody | harness test, by exact list |
| The SQL edge list equals the rev. 5.3 §8 M3 graph and `lib/domain`'s table | `offer-state-machine.test.mjs` parses `offer_transition_allowed()`'s `VALUES` list |
| `offers.state` CHECK equals the domain state set; `reservations.state` CHECK equals the domain reservation set | same test |
| Every client transition takes `p_expected_revision` and `p_idempotency_key`, claims the key before applying, completes it after, and returns early on replay | same test, per function, asserting order of operations inside each body |
| The choke point locks, *then* compares the revision, *then* checks the edge, *then* writes | same test, by index ordering in `apply_offer_transition()`'s body |
| A revision steps by exactly one | the ledger CHECK constraint, asserted by the test |
| No client entry point lets a caller name the actor (it is always `auth.uid()`) | same test — this is rev. 5.3 §14 risk 1 in a new shape |
| Every rule above can fail | negative in-memory fixtures, including an unsafe `offers` migration that must trip R4/R5/R6/R7 |

### Verification

| Command | Result |
|---|---|
| `npm run test` | **PASS** — exit 0; 16 files / 293 assertions (was 178) |
| `npm run lint` | **PASS** — exit 0; 0 errors, 2 warnings, both pre-existing in `.tsx` files this slice does not touch |
| `npm run typecheck` | **PASS** — exit 0 |
| `npm run build` | **PASS** — exit 0; 405 static paths, unchanged |
| `npm run sql:check` | **PASS** — exit 0; 2 migrations, 137 statements, 0 violations |
| `npm run audit:check` | **PASS** — exit 0; unchanged, no waiver added, removed or extended |

### Not done, deliberately

| Item | Why |
|---|---|
| Applying `0002` (or `0001`) to any database | Out of scope and unauthorised. `APPLIED: no` |
| Live RLS tests, and any claim that `0002` executes | No target exists (D-7, D-23). See D-27's table of unproven claims |
| Corridor scoping of offer visibility | Needs the §11 P1 `locations` table. D-27 item 5 |
| Waitlist, ETA/running-late, no-show, recurring templates, `completed_rides`, `app_settings` | rev. 5.3 §11 Phase 4+ |
| `/api/offers/*` and `/api/reservations/*` routes | Need M2 identity (D-13 step 6) to have a session to act as |
| Wiring `lib/domain` into any UI | Not needed by any test; would enlarge the review surface |

### Recommended next slice

**Unchanged: stand up a non-production database target and apply `0001`+`0002` to it** (D-13
steps 4–5). This slice has made that more valuable, not less — there is now a whole state machine
whose behaviour nothing in this repo can check, and every static gate above stops exactly at the
line where a live Postgres would begin. The two human inputs it needs are still the two named
above: the D-7 staging answer, and explicit authorisation to write to the target.

If those remain blocked, the next fully-static slice is **D-13 step 9's `0003` locations
directory** — the 43-spot seed. It has no database dependency, it is specified completely enough to
write without inventing anything, and it unblocks the corridor-scoping narrowing this slice had to
defer (D-27 item 5) as well as the `location_id` foreign keys `0001` and `0002` both left open.

---

## D-28 — A database exists: preview branch `phase-3-4-staging`, `0001`+`0002` applied, live RLS proven

D-23 recorded the harness's central limitation: *"a static analyser cannot prove a policy behaves
correctly"*, and D-27 closed on the same blocker — no target. Both are now discharged.

### The target

| | |
|---|---|
| Preview branch name | `phase-3-4-staging` |
| Branch project ref | `xqonrogwwytkmqfinszp` |
| Branch id | `0a891990-d161-4ee2-8b9c-37b92232455f` |
| Parent (production) | `bwpguotjzczmieeepczf` — **not written to** |
| Region / size | `us-east-2`, `micro` |
| Persistent | No. Ephemeral, billed while it exists |
| Created | 2026-08-14, `supabase branches create`, under the D-7 authorisation |

Recorded in `supabase/config.toml` as a named remote (`[remotes.staging]`) so `--remote staging`
resolves to the branch and never to the parent. Credentials are **not** in the repo: they are
fetched into `.env.preview.local`, which `.gitignore` already excluded via `.env.*`.

**The branch was a clean slate, which was checked rather than assumed.** It inherited two migration
history rows from the parent (`20260719025630 create_sluglines_ai_schema`,
`20260719031015 drop_stray_sluglines_ai_schema`) whose net effect is nothing — the branch's `public`
schema contained 0 tables, 0 functions and 0 policies. Because those two versions sort *after* the
local `0001`/`0002`, `db push` refused to run out of order. They were marked `reverted` with
`supabase migration repair` **on the branch only**; no SQL in this repo was skipped, altered or
forced, and the parent's history was not touched. This is the reconciliation the CLI itself
prescribes, and it is recorded because it is the only command in this slice that changed state
without applying a repo file.

### Migration result

`supabase db push` applied both files, in order, without error. The only output was three
`does not exist, skipping` NOTICEs from the files' own `drop trigger if exists` guards.

Post-condition, read back from the branch catalogue rather than inferred from the exit code:
**8 tables, all with `relrowsecurity = true`; 8 policies, every one `SELECT`-only and every one
`{authenticated}`; zero INSERT/UPDATE/DELETE/ALL policies; zero grants to `anon`.** The rev. 5.3 §12
constraint 2 and §6 posture holds in a real catalogue, not only in the file text.

Both files' `APPLIED:` headers now read `preview` and name the branch, per the rule in
`supabase/migrations/README.md` that only the applying session changes that line. The header
vocabulary is now `no | preview | production`, and `tests/sql-migration-harness.test.mjs` enforces
that **no committed migration may claim `production`** — that remains a separately authorised act.

### Live RLS evidence

`tests/live-rls.test.mjs` — **36 assertions, green, 4.2 s**, run as part of `npm run test`. It uses
real JWTs over PostgREST rather than `set role`, so it exercises the path the app will use. It skips
silently without credentials (so CI stays green) and **refuses to run against the production ref** —
both behaviours verified, the guard by pointing it at the parent and watching it abort before any
network call.

Negative — anonymous. Every one a database refusal (`42501`), not an empty result:

| Attempt | Result |
|---|---|
| `INSERT offers` / `INSERT reservations` | `42501 permission denied for table …` |
| `UPDATE offers` / `DELETE reservations` | `42501 permission denied for table …` |
| `SELECT offers` / `SELECT members` | `42501 permission denied for table …` |
| `RPC offer_create` | `42501 authentication required` — R10, no execute grant to `anon` |

Negative — **authenticated**, which is the case that matters, because a logged-in member is the
realistic attacker and holds a valid JWT:

| Attempt | Result |
|---|---|
| `INSERT offers`, `INSERT reservations` | `42501 permission denied for table …` |
| `INSERT offer_transitions` (ledger forgery) | `42501 permission denied for table …` |
| `UPDATE offer_transitions` (rewriting history) | `42501 permission denied for table …` |
| `UPDATE members SET role='moderator'` (self-promotion) | `42501 permission denied for table members` |

Positive — the same clients, the same JWTs, writing through the SECURITY DEFINER entry points. The
full rev. 5.3 §8 M3 happy path executed end to end, and the ledger recorded exactly seven hops, in
order, each bumping `revision` by exactly one:

`DRAFT→OPEN → OPEN→PARTIALLY_RESERVED → PARTIALLY_RESERVED→RESERVED → RESERVED→CONFIRMED →
CONFIRMED→ARRIVING → ARRIVING→PICKED_UP → PICKED_UP→COMPLETED` (revision 1 → 8).

Behaviours proven live that the static gate could not reach:

- the one-seat fill really is **two hops inside one transaction** (revision 2 → 4);
- a **replayed idempotency key** returns the first call's revision and moves nothing;
- `offer_confirm` also confirms the live reservation;
- **authorisation inside the functions**: a poster cannot reserve a seat on their own offer; a rider
  cannot confirm (`42501 only the poster may confirm this offer`);
- the **visibility predicate behaves as a predicate**, not as a blanket: a non-participant cannot see
  a `DRAFT`, *can* see the offer while `OPEN` (the board-read half), and cannot see it again once
  `RESERVED`, nor its reservations, nor its ledger;
- **pickup details are confirmed-participants-only** — the confirmed rider reads them, the outsider
  gets zero rows.

**Status:** APPLIED to preview and PROVEN live. D-23's owed live suite is delivered. Production
remains untouched and unproven.

---

## D-29 — Revision conflicts raise SQLSTATE `40001`, which PostgREST retries into a 125-second timeout

**Found by the D-28 suite on its first run, and it is the reason that slice was worth doing.**

`apply_offer_transition` raises a revision conflict with `errcode = '40001'`
(`serialization_failure`), and `claim_offer_operation` uses the same code for an in-flight key.
`src/lib/domain/offer-transitions.ts` publishes it as `TRANSITION_ERRCODES.CONFLICT`. The name reads
correctly — this *is* an optimistic-concurrency failure — but `40001` is the class the stack treats
as **transient and automatically retryable**, and a revision conflict is permanent: every retry
re-reads the same revision and fails identically.

Measured on the branch — same offer, same call:

| Path | Elapsed | Result |
|---|---|---|
| PostgREST `rpc offer_publish`, stale revision | **125,058 ms** | `upstream request timeout`, **no SQLSTATE** |
| The same call, direct SQL | 382 ms | `40001: revision conflict: offer … is at revision 2, caller expected 1` |
| PostgREST, illegal transition (`55000`) | 209 ms | clean structured error |

So the SQL is correct and the SQLSTATE *choice* is wrong. The impact is not cosmetic:

1. The most ordinary contention outcome in the whole design — two members acting on one offer, one
   holding a stale revision — becomes a two-minute hang ending in a 504.
2. It defeats the stated purpose of `TRANSITION_ERRCODES`. That constant's own doc-comment says the
   §10 UI distinction *"seat just taken vs. a network failure"* is `CONFLICT` versus a transport
   error. Through the data API the conflict **is delivered as** a transport error, so the UI cannot
   tell them apart and will show "something went wrong" for the one case rev. 5.3 asks it to explain.
3. Each occurrence holds a connection for ~125 s, so modest contention is a pool-exhaustion risk.

**A second finding, about the test rather than the code.** The assertion covering this path *passed*
on the first run — it asked only "was there an error?", and a gateway timeout is an error. A codeless
transport failure is not evidence that a policy or a revision check did anything. `expectRefused` now
requires the error to carry a SQLSTATE, so this class of false green cannot recur; that change is why
the run reports 36 assertions rather than 37.

**Not fixed in this slice, deliberately.** The fix is a one-token change to the raised code, but that
code is a published cross-file contract (SQL × `lib/domain` × `offer-state-machine.test.mjs`), and
choosing its replacement — and the HTTP status it should map to — is a design decision belonging to
the M3 author, not to the session that happened to stand up a database. `0002` is applied, so the
harness's append-only rule makes the vehicle a new `0003`, not an edit.

The live check is therefore committed but **gated off** (`LIVE_RLS_CONFLICT_PATH=1`), because it
costs over two minutes per run. It asserts the property that matters — that a conflict is refused
*promptly* and *with a SQLSTATE* — rather than any particular replacement code, so it will pass on
the fix and needs no rewrite. Both `0002`'s header and this entry record the defect so it cannot be
rediscovered as a surprise in production.

**Status:** ~~OPEN. Present in `0002` as applied to preview; **not** in production, which has no
migration applied. Owned by the next slice.~~ **CLOSED 2026-08-14** by
`0003_resolve_transition_conflicts.sql`, applied to preview and proven live. The replacement codes,
the reasoning behind them and the measurements are in **D-30**.

---

## D-30 — D-29 closed: conflicts raise `PT409` / `PT425` and are refused in 80 ms

**Decision:** the two conflict paths in the M3 write path stop raising SQLSTATE `40001` and raise
PostgREST's `PTnnn` form instead. `0003_resolve_transition_conflicts.sql` re-creates the two
functions that raised it:

| Path | Was | Now | Meaning to a caller |
|---|---|---|---|
| `apply_offer_transition` — revision conflict | `40001` | **`PT409`** → HTTP 409 | Permanent for the revision held. Re-read the offer and decide again. **Never retry.** |
| `claim_offer_operation` — key still in flight | `40001` | **`PT425`** → HTTP 425 | Genuinely transient: the first call is mid-transaction. Retrying the *same key* is safe and returns that call's result. |

**Why not `40001`.** It is `serialization_failure`, the class the stack treats as transient and
retries automatically. A revision conflict is permanent — every retry re-reads the same revision and
fails identically — so the retry loop ran until the gateway gave up. D-29 measured it: **125,058 ms,
`upstream request timeout`, no SQLSTATE at all.** The conflict was therefore delivered to the client
as precisely the transport error that `TRANSITION_ERRCODES` exists to be distinguishable from, which
is the rev. 5.3 §10 requirement ("seat just taken" vs. "something went wrong") failing in the one
case it was written for.

**Why `PTnnn` and not `P0001`.** Both fail fast, which is the property that matters. `PTnnn` is
PostgREST's documented escape hatch: the code sets the HTTP status of the response, so the refusal is
a `409` to a caller that only reads the status line *and* carries its SQLSTATE to one that reads the
body. `P0001` was rejected because it is what every un-coded `RAISE` in Postgres produces, so it
cannot serve as the stable published contract `src/lib/domain/offer-transitions.ts` needs — a UI
branching on `P0001` would be branching on "some function raised something".

**Why a new file rather than an edit.** `0002` is applied to preview and this harness is append-only
(D-21), so the correction is a later `create or replace` on an unchanged signature. `0002` keeps its
`KNOWN DEFECT` header, which is now the historical record of a closed defect rather than a live
warning; `tests/offer-state-machine.test.mjs` was changed to read the **last** definition of each
function across the sequence, because reading `0002` alone would now assert a definition no database
runs. That test also asserts `0003` re-creates `0002`'s exact signature — a changed parameter would
create an overload and leave the defect live — and that normalising the codes back makes the two
bodies identical, i.e. that nothing else moved.

**Measurement, same call, same offer, on the preview branch:**

| Path | Before (D-29) | After (`0003`) |
|---|---|---|
| PostgREST `rpc offer_publish`, stale revision | 125,058 ms, `upstream request timeout`, no SQLSTATE | **80 ms, HTTP 409, `PT409: revision conflict: offer … is at revision 2, caller expected 1`** |

**Evidence.** `tests/live-rls.test.mjs` — the D-29 block is **no longer gated**. `LIVE_RLS_CONFLICT_PATH`
is gone; the check runs on every live run and asserts all three properties that were broken: the
refusal is prompt (< 15 s), it carries `TRANSITION_ERRCODES.CONFLICT`, and it arrives as HTTP 409. It
also asserts the refused call applied nothing — revision and state unmoved. **38 assertions passed
against `xqonrogwwytkmqfinszp`.**

**Caller-side half.** `lib/domain` now publishes `isConflictError()`, `isRetryableError()`,
`transitionErrcodeOf()` and `isTransitionErrcode()`, so the §10 distinction is a function call rather
than a string comparison each call site reinvents. `transitionErrcodeOf()` returning `undefined` is
load-bearing, not a fallback: a refusal with no SQLSTATE is a transport failure, and D-29 was exactly
the bug where a real conflict arrived looking like one.

**Status:** CLOSED. `0003` APPLIED to preview and PROVEN live. Production remains untouched: it has
no migration applied at all, so it has never carried the defect.

---

## D-33 — `/dashboard` rebuilt on the M1 aggregates and the `presence_checkins` writer

> **Numbering note.** This entry is D-33 because **D-31 and D-32 are cited by shipped code and
> tests but were never written into this log** — `lib/domain/locations.ts`, `SpotDetailLayout.tsx`,
> `0004_spot_locations_directory.sql` and four test files cite D-31 for the nullable-coordinate
> rule; `lib/legacy-redirects.ts` and two test files cite D-32 for the `/blog/**` `410` rule.
> Both numbers are therefore **reserved, not free**, and writing this slice into either one would
> silently redirect a dozen live citations at the wrong decision. Recording the gap rather than
> closing it over: the two entries are owed by whoever holds the context that produced them.

**Decision:** `/dashboard` is rebuilt as a **server-rendered** page over the §8 M1 public
aggregates and the `presence_checkins` row, and the client component that backed it is deleted.

### What was actually wrong with the page it replaces

`DashboardClient.tsx` mounted in the browser and issued `select` against **`riders`** and
**`drivers`**, matching on a `device_id` column, then rendered `LocationCard`s over a `spot_status`
table. All three tables were dropped by the rebuild (D-13). The consequences were not cosmetic:

| Symptom | Cause |
|---|---|
| Every spot showed 0 riders, 0 drivers | The tables the counts came from do not exist. A zero from a missing table is indistinguishable on screen from a quiet line — the exact confusion `SpotLiveCounts` was written to avoid on the public side |
| "Check out" appeared to work and cleared nothing | It issued `.delete()` on `riders`/`drivers`. Against the current schema there is nothing to delete; against `presence_checkins` there is **no delete policy for any role**, so a direct delete is refused by design (§6 default-deny) |
| Nothing rendered until after hydration | The counts, the check-in state and a realtime subscription were all client-side, on the one page whose audience is a commuter looking at a phone for a few seconds |

**This is the same defect class as the one M1 fixed on `/spots/[slug]`**, left behind on the
member-facing route because M1's scope stopped at the public surface.

### The four decisions inside this one

**1. Counts come from the M1 public functions, not from a second counting path.**
`get_public_spot_counts()` / `get_public_open_offer_counts()` via `lib/domain/public-counts.ts` —
the same source as the homepage strip and the spot pages. A signed-in member is deliberately *not*
shown a richer count than the aggregates support: a second path would be a second thing to keep
honest, and the §8 note that accepts corridor roll-ups as non-identifying was written about these
functions. They are §11 Phase 2 objects and are **not deployed**, so the board's live state today
is `unavailable`, and it says so instead of printing 41 rows of zero. On this page the fabricated
zero is worse than on the public one: a commuter who reads "0 waiting" and drives past has been
handed a measurement nobody took.

**2. Presence is read from `presence_checkins`, scoped by `auth.uid()`, and expiry is computed.**
The table is keyed by `member_id`, so the panel is singular by schema. `expires_at` comes from
`presence_checkin(..., p_ttl_minutes)`; an expired row stays readable until
`sweep_expired_presence()` runs, so "am I checked in" is computed against `expires_at` rather than
inferred from the row existing. The old two-hour client-side staleness window over `device_id` is
gone with the tables that held it.

`MemberPresence` has **four** states and they are rendered as four:

| State | Means | Rendered as |
|---|---|---|
| `checked-in` | A live row | Spot, direction, minutes left, the checkout button |
| `none` | Signed in, database answered, no live row | "You are not checked in anywhere" |
| `signed-out` | No session | "Your check-in is not visible here" — **not** "you are not checked in" |
| `unavailable` | The read or the auth call failed | "This panel is not saying whether you are checked in" |

Collapsing the last two into `none` would tell a member they are clear on the strength of a network
error, on the screen they check before walking away from a curb. That is the whole reason the
distinction is in the type rather than in a comment.

**3. Checkout is a Server Action calling `presence_clear()`.** Not a browser Supabase call, and
never a direct table write. Two independent reasons, and either would have been enough:

- **Correctness.** `presence_clear()` is the 0001 SECURITY DEFINER writer; it takes the actor from
  `auth.uid()` and deletes only that member's row. It is the only path RLS permits.
- **Weight.** Importing `@supabase/ssr` into the page cost **62 kB of route JavaScript / 162 kB
  first load**, measured by `next build`, to parse one button press. Server-side the same build
  reports **1.11 kB / 97.1 kB** — a 40% cut in first-load bytes on the page whose entire audience
  is someone on a commuter-lot cell signal. The form also works with JavaScript disabled.

A failed checkout redirects to `?checkout=failed` and is rendered; it is not swallowed. There is no
confirmation dialog, deliberately — checking out is cheap and reversible, and the failure it
prevents (a member who has driven off still showing as waiting) costs a driver a detour.

**4. Ordering is a product decision, and it is tested.** The caller's own check-in is pinned first;
then, when counts are `live`, busiest first with ties broken on riders waiting and then on name, so
two identical loads do not reshuffle rows a commuter is scanning by position. When counts are
`unavailable` there is nothing to rank by, so the board falls back to corridor → direction → name —
the grouping a commuter already knows — rather than an arbitrary order that *looks* like a ranking.
Alphabetical would put Bob's first every morning regardless of whether anyone is there.

### What this does *not* claim

- **Nothing here is proven against a database.** The domain half runs against fixtures; the wiring
  half is structural assertions on the route files. `presence_checkins` is applied to preview and
  its RLS is proven (D-28), but no test in this slice signs a member in and reads the panel.
- **`locations` (0004) is unapplied everywhere**, so the `presence_checkins.location_id` (uuid) →
  spot lookup is expected to fail today. An unresolved check-in is a first-class outcome: it is
  reported, and it is clearable. A member whose row cannot be *labelled* must not thereby lose the
  button that *deletes* it.
- **There is no sign-in surface** (§8 M2), so the state a real visitor lands in is `signed-out`.
  The board below the panel needs no account and renders regardless.

**Status:** DONE. Four gates green; no database was written.

---

## M3 dashboard slice — 2026-08-15

Rationale, and the limits of what it proves, are in **D-33**. D-22 is closed in the same change.

### Files changed

| File | Change |
|---|---|
| `src/lib/domain/fast-board.ts` | **New** — presence mapping (`presenceFromRow`, `isPresenceLive`, `minutesRemaining`), the `MemberPresence` four-state type, `buildFastBoard` and its ordering rule. Pure; no IO |
| `src/lib/dashboard.ts` | **New** — the IO half: `auth.getUser()`, the `presence_checkins` select, the `locations` id→spot lookup. Resolves every failure to a state; never throws. Re-exports `getPublicSpotCounts` |
| `src/app/dashboard/page.tsx` | **Rewritten** — server component; issues the counts and presence reads together, renders the panel and the board |
| `src/app/dashboard/actions.ts` | **New** — `clearPresence()` Server Action over `presence_clear()` |
| `src/components/FastBoard.tsx` | **New** — server-rendered table of every active line, with the `live` / `unavailable` split |
| `src/components/CheckInStatusPanel.tsx` | **New** — server-rendered status panel; the checkout form |
| `src/components/CheckOutButton.tsx` | **New** — the only client component on the page; `useFormStatus` pending state |
| `src/components/DashboardClient.tsx` | **DELETED** — read `riders`, `drivers` and `spot_status`, all dropped by D-13 |
| `src/lib/domain/index.ts` | Barrel re-exports for `fast-board.ts` |
| `tests/dashboard-fast-board.test.mjs` | **New** — 78 assertion calls (more at run time; several are inside loops): presence states, board ordering, the wiring, and the accessibility rules |
| `Docs/DECISIONS.md` | D-22 **CLOSED** (mapping completed, applied state corrected); sequence-table rows 2, 4, 5 brought in line with D-28/D-30; **D-33**; this record |

No dependency changed. No migration was written, edited or applied.

### What is enforced, and by which gate

| Property | Gate |
|---|---|
| The dashboard reads the M1 aggregate functions, not a second counting path | `dashboard-fast-board.test.mjs` — `getPublicSpotCounts` / `buildFastBoard` in the route file |
| It reads none of `spot_status`, `riders`, `drivers`, `alerts` | same test, by exact string, the same list `public-directory-ui.test.mjs` uses for the spot page |
| `DashboardClient.tsx` is gone, not merely unused | same test, `fs.existsSync` |
| Presence is scoped by `auth.uid()`, not by a device id | same test, over `src/lib/dashboard.ts` |
| Checkout goes through `presence_clear()`; no `.delete()` from any client | same test, over the action and the panel, with comments stripped so the prose about the ban does not satisfy it |
| The Supabase **browser** client is not imported by any dashboard file | same test, over all four page/component files |
| `unavailable` never renders as measured zero | same test — `activeFastBoardRows` returns `[]`, `spotsWithActivity` is 0, and the component carries both the "Quiet right now" and "not switched on yet" strings |
| An expired or unparseable `expires_at` is not a check-in | same test |
| An unresolved spot is still a check-in, and still clearable | same test |
| Exactly one row can be flagged `isCheckedIn` | same test, both availabilities |
| Ordering is stable between identical builds | same test, two builds compared |
| Counts are labelled in text and column-headed (§10, WCAG 1.4.1) | same test |
| `lib/domain/fast-board.ts` imports no React, no Next, no `lib/ai` | `domain-boundaries.test.mjs`, which walks the whole directory |

### Verification

| Command | Result |
|---|---|
| `npm run test` | **PASS** — exit 0; 24 files, `dashboard-fast-board: ok` among them. `live-rls` ran and reported **38 assertions passed against `xqonrogwwytkmqfinszp`** (unchanged by this slice) |
| `npm run lint` | **PASS** — exit 0; 0 errors, 2 warnings, both pre-existing and in files this slice does not touch (`how-it-works/page.tsx`, `RealTimeBoard.tsx`) |
| `npm run typecheck` | **PASS** — exit 0 |
| `npm run build` | **PASS** — exit 0; route table unchanged except `/dashboard`, which goes from **62 kB / 162 kB** to **1.11 kB / 97.1 kB** |

**No production database write.** No migration applied; `supabase db push` was not run. The only
database contact in the whole run is `tests/live-rls.test.mjs`, which targets the preview branch
under the existing D-7/D-28 authorisation and is unchanged by this slice.

### Not done, deliberately

| Item | Why |
|---|---|
| Check-*in* from the dashboard | `presence_checkin()` needs a `location_id` **uuid**, which only the unapplied `0004` `locations` table can supply. Checking *out* needs no id, which is why it ships and check-in does not |
| A signed-in end-to-end test of the panel | Needs M2 identity to have a session to be. The states are covered as fixtures |
| Realtime count updates | The M1 aggregate functions do not exist yet; a subscription to nothing is what the deleted component had |
| `HomeLocationGrid.tsx`, `LiveBoardPreview.tsx`, `RealTimeBoard.tsx`, `CheckIn.tsx` | **Dead code that still reads the dropped tables.** No route imports any of them (`RealTimeBoard` is the source of the one pre-existing lint warning). They are the same defect class as `DashboardClient`, but they are not this slice's route, and deleting four unrelated components inside a dashboard change would hide it. **Owed, and named here so it is not rediscovered as a surprise** |
| Writing D-31 and D-32 | See the numbering note in D-33. They are cited by shipped code; reconstructing someone else's reasoning into a decision log is how a log stops being evidence |

### Recommended next slice

**Write `0005_public_aggregates.sql`** — the two functions `lib/domain/public-counts.ts` has been
holding a typed contract for since M1, and which `tests/public-counts.test.mjs` already exercises
against a fake client.

It is the highest-value next step because it is the single unblock for **three** finished surfaces
at once: the homepage corridor strip, `/spots/[slug]`, and now the dashboard board are all written,
tested and rendering their `unavailable` state for want of the same two functions. Every one of
them turns from "the directory" into "what is happening right now" the moment it lands — and none
of them needs a line of UI changed to do it, which the `availability` split was designed for.

It is also fully specified and fully gated before it touches anything: the names, the row shape and
the string→number coercion are pinned in the domain module; `sql:check` R1–R11 apply; the preview
branch exists and `0001`–`0003` are proven on it (D-28, D-30). The one thing it must get right is
the §6 posture the analyser exists to check — SECURITY DEFINER, `revoke ... from public` before any
grant, and **counts only** in the return type, no member id and no timestamp.

Then, in order: **apply `0004`** to preview (it unblocks the uuid→spot lookup, dashboard check-in,
and corridor scoping), and **delete the four dead components** listed above.

---

## D-34 — One lineage, and it is this repo's `0001`–`0007`

**Decision:** the competing-`0001` question (issue #4) closes in favour of **`sluglines`'
`supabase/migrations/0001`–`0007`**. `Sluglines-AI`'s 24 migrations are **not** adopted, squashed,
or replayed. This is the lineage that `0001`–`0003` proved live on the preview branch (D-28, D-30)
and the one authorised for production on 2026-08-21.

**This supersedes one bullet of `Docs/2026-08-20-adr-sluglines-is-the-host-repo.md`** — *"Schema
ancestry: `Sluglines-AI`'s"* — and its two dependent bullets (*"Squash, don't reconcile"*,
*"`codex/phase-3-4` is demoted to a content contribution"*). Every other part of that ADR stands:
`sluglines` is the host repo, there is one Supabase project, and there is one lineage. The ADR was
right about the shape and wrong about which lineage fills it.

**Why the reversal, stated rather than assumed:**

1. **It contradicts D-13, which was never revisited.** D-13 decided (human, 2026-08-14) that the
   core is *rebuilt* in `sluglines`, not transplanted, and enumerated the consequences as
   commitments. `0001`–`0006` **are** that rebuild. The ADR's schema-ancestry bullet re-opened the
   question six days later without executing it, so the repo has been carrying two contradictory
   decisions and one implementation.
2. **The implementation is the one with evidence behind it.** `0001`–`0003` are applied to
   `xqonrogwwytkmqfinszp` with 38 live RLS assertions green (D-28, D-30). `Sluglines-AI`'s 24
   migrations have never been applied to any Sluglines project — the correction notice in the
   architecture doc establishes that as verified-and-false, not merely unverified.
3. **Adopting the other lineage is a different project.** The ADR itself says the absorption is
   also a Next 14→16 / React 18→19 / Tailwind 3→4 upgrade that "cannot be done incrementally". The
   app layer it would bring — the AI/chat layer and the ride-coordinator UI — is explicitly out of
   scope for P2. Nothing in the content cutover depends on it.
4. **Reversal stays cheap.** The ADR's own argument is that the decision is free while the database
   is empty and expensive afterwards. It is still empty. Whichever way this goes it must go before
   the pilot, and only one of the two candidates can be evidenced today.

**What is NOT decided here:** whether `Sluglines-AI` is absorbed *at all*, and on what timetable.
That question survives this entry intact; it is a repo-topology and upgrade decision, and it no
longer blocks applying a schema to production. Issue #3 (the per-tool kill switches) remains tied to
it.

### The three legacy tables, and why `0007` must land before `0001` reaches production

Read from `bwpguotjzczmieeepczf` on 2026-08-22, not inferred:

| Object | State |
|---|---|
| `spot_status`, `profiles`, `commute_log` | 3 tables, **0 rows each** |
| `spot_status` UPDATE policy `Anyone can update spot counts` | `to public`, `using (true) with check (true)` |
| `commute_log` INSERT `Auth insert commute log` | `to public`, `with check (true)` |
| `commute_log` SELECT `Public read commute log` | `to public`, `using (true)` |
| `profiles` SELECT/UPDATE | `to public`, scoped `auth.uid() = id` |
| Trigger `on_auth_user_created` on `auth.users` | live, runs `public.handle_new_user()` |
| `public.handle_new_user()` | body is `insert into public.profiles (id, email) values (new.id, new.email)` |
| `public.reset_daily_counts()` | zeroes `spot_status` counters |

Two consequences, and the second is the load-bearing one:

1. **Three unauthenticated write/read paths are live in production today.** rev. 5.3 §14 risk 4 and
   the live half of D-24, still open because D-24 correctly declined to drop them before a
   replacement existed. The replacement exists now.
2. **`0001` does not remove the legacy auth trigger; it adds a second one.**
   `on_auth_user_created_member` and `on_auth_user_created` would both be armed on `auth.users`
   insert. The moment identity works (#24), **every signup writes the member's email address into
   `profiles.email`** — `text unique not null` — which is precisely the duplication of an identity
   attribute into an application table that rev. 5.3 §6 forbids and that `0001`'s own comment on
   `handle_new_member()` singles out. This is not cleanup that can follow the apply; it is a
   precondition of it.

`0007_retire_legacy_tables.sql` drops the trigger, both functions, and the three tables, and asserts
its own post-condition so a partial apply cannot report success. It creates nothing, so R3–R11 have
no subject; `sql:check` reports 7 migrations, 173 statements, 0 violations.

`riders`, `drivers` and `alerts` are deliberately **not** in `0007`: they exist only in the
quarantined `supabase/schema.sql` and were never applied to production, which holds three tables and
not six. That file stays quarantined and `tests/legacy-schema-risks.test.mjs` keeps pinning its
unsafe set.

**Consequence for #19:** the production apply is `0001`–**`0007`**, not `0001`–`0006`. Applying the
authorised six without the seventh would arm the email-copying trigger described above.

**Status:** DECIDED. `0007` written, `APPLIED: no`. Nothing applied to any database by this entry.

---

## D-35 — Baseline `N` recounted to 28 files / 872 assertion call sites, and made machine-checked

**Supersedes D-25** (12 files / 99 assertions), which in turn corrected D-4 (12 / 137). This entry
is written rather than editing either, per the append-only rule D-25 itself followed.

**The recount, taken 2026-08-22 with D-25's instrument** — source-level `assert(` / `assert.method(`
call sites, counting what is *written* rather than what executes, which is the distinction that made
D-4's 137 unreproducible:

| | Files | Assertion call sites |
|---|---|---|
| D-4 (2026-08-14) | 12 | 137 — included a working-tree file that never landed |
| D-25 (2026-08-14) | 12 | 99 |
| Architecture header (2026-08-20) | 26 | not recomputed |
| **This entry (2026-08-22)** | **28** | **872** |

The 28th file is `tests/baseline-n.test.mjs`, added by this change; the 27th is the count the repo
already carried when issue #7 measured 26 — one further test file landed between that review and
this recount.

**Why the number keeps drifting, and what actually stops it.** Three sessions have now recorded a
different `N`, and each correction was itself prose in a document nothing checks. §11's gates are
written as *"no gate may reduce `N`"*, so a stale baseline is not a bookkeeping annoyance: it means
every gate compares against the wrong number **in the permissive direction**. At `N = 12`, a change
could have deleted sixteen test files and still cleared the gate.

So the number stops living only in prose. The architecture document's header is the single source of
truth, and `tests/baseline-n.test.mjs` re-measures the repo and fails when the two disagree. Adding
or removing a test file, or adding assertions, now fails the suite until the header is updated in
the same change. That is the third work item of issue #7, and it is the only one of the three that
prevents a fourth recount.

The same file carries a floor (`>= 28` files, `>= 872` sites) so that lowering the repo and the
header together in one edit is still a deliberate act rather than a silent one, and two structural
assertions that were previously nobody's job: every test file matches `^[a-z0-9-]+\.test\.mjs$`, and
`tests/` is flat. `scripts/run-tests.mjs` globs exactly that pattern and does not recurse, so a file
named `.test.js` or placed in a subdirectory would count nowhere and run nowhere — which is a way to
lose coverage that no count would catch.

**Not claimed:** that 872 is a measure of coverage. It counts call sites in source. Two files with
identical assertions over the same code path count twice, and a loop asserting fifty times counts
once. It is a drift detector, which is what `N` is used for.

**Status:** RECORDED and ENFORCED.

---

## D-36 — Phone-OTP identity (M2): two JSON routes, one new writer, and a session-only onboarding page

> **Folded in from `tmp/m2-decisions-addendum.md` on 2026-08-22 (issue #12), and renumbered.** The
> addendum was written as D-34 by the M2 slice but never landed in this log, so that number was
> still free when D-34 (one migration lineage) and D-35 (baseline `N`) were written and merged. The
> content below is the addendum verbatim; only the heading number changed. Nothing in `src/`,
> `tests/` or `supabase/` cited D-34, so no live reference is redirected by the renumber — checked
> with `git grep -nE 'D-3[0-9]'` before moving it, which is the check the D-33 numbering note asks
> for. The addendum's closing line refers to "the slice record below"; no such record was in the
> file, and one is not invented here.

**Decision:** rev. 5.3 §8 M2 ships as two `/api/auth/*` route handlers over Supabase Auth's phone
OTP (`signInWithOtp` / `verifyOtp`), a new SECURITY DEFINER writer (`set_home_spot`, `0006`), and
three pages (`/login`, `/verify`, `/onboarding`) that hand off to each other by URL, not by shared
client state.

### Why two JSON routes, not a Server Action, for the OTP exchange

Every other write in this app (`clearPresence()`, the M3 transitions) is a Server Action or a
route handler reached by a same-origin `<form>`, chosen specifically to avoid shipping
`@supabase/ssr` to the browser (D-33's 62 kB/162 kB → 1.11 kB/97.1 kB figure). The OTP exchange
breaks that pattern on purpose:

- The task this slice was scoped from asks for `/api/auth/send-otp` and `/api/auth/verify-otp` as
  a stable, machine-readable contract — not only a page that happens to work.
- A plain `<form action="...">` POSTs as `x-www-form-urlencoded`/`multipart`, not JSON; supporting
  it would mean a second body-parsing path in every handler for a flow that is inherently
  multi-step (send, wait, receive a text, type a code, get told it was wrong) and already needs
  client JS for a usable resend timer and inline error text. The "works with JS off" argument that
  justified a Server Action for checkout does not transfer cleanly here, so it was not forced.
- `LoginForm.tsx` and `VerifyForm.tsx` are therefore the only two client components this slice
  adds. Both `fetch()` the JSON routes and hold no Supabase import — the client never sees a
  service key or talks to Supabase directly, only to this app's own routes.

### Anti-enumeration (D-8, threat T10) has a smaller job than it looks like

Phone OTP has no separate "sign up" step — `signInWithOtp` creates the `auth.users` row
transparently on first use — so there is no "does this number already have an account" branch for
`/api/auth/send-otp` to leak in the first place; its success body is unconditionally `{ ok: true }`
(asserted in `auth-otp-routes.test.mjs`). What the anti-enumeration discipline actually buys here is
narrower and still real: `otp-http.ts` classifies every Supabase Auth error into one of four kinds
(`invalid_argument` / `invalid_code` / `rate_limited` / `unavailable`) and authors its own message
for each, the same D-30 rule `transition-http.ts` set for the M3 write path — GoTrue's raw error
text is never forwarded to the client.

### Rate limiting is honestly scoped, not fully built

D-8 assigns "≤10 OTP sends per IP per day" to **edge middleware, built in P2** — the same deferral
`0005_public_aggregates.sql`'s own header records ("a SQL function cannot see caller IPs"). This
slice does not build that. `lib/api/rate-limit.ts` is an in-memory, single-process, fixed-window
limiter: 5 sends/hour and 5 verify-attempts/hour per phone number (the D-8 number, applied to
verify), 10 sends/hour and 20 verify-attempts/hour per IP. It resets on every redeploy and does not
coordinate across instances — read as defence-in-depth on top of Supabase Auth's own per-number
limits and 60s resend cooldown (dashboard config, still D-8 `PENDING`), not as the durable control.
The module's own header says this in as many words, so a later session does not mistake it for the
P2 work.

### `set_home_spot(uuid)` — 0006, and why it waits on 0004 the same way 0005 did

`members.location_id` has carried no writer since 0001 ("`set_display_name` is the only
client-reachable write to members ... Note what it cannot touch: role and location_id"). `0006`
adds the other one: SECURITY DEFINER, `auth.uid()`-scoped, and it re-validates
`locations.is_active` itself rather than trusting the client only ever submits an id the picker
showed it — rev. 5.3 §8 M3's "only active locations ... can be selected as home" is enforced
server-side, not merely by the `<select>` options. Like 0005, it cannot mean anything until 0004
(`locations`) is applied — there is nothing to look up `is_active` on until then.

### The home-spot picker degrades the same way the dashboard's presence panel does

`locations` (0004) is unapplied everywhere, so `getActiveHomeSpotOptions()` (`lib/onboarding.ts`)
resolves to `[]` today rather than throwing — the same "unresolved is a first-class outcome"
discipline `lib/dashboard.ts` uses for the same table (D-33). The onboarding form's home-spot field
is **absent**, not merely empty, when the list is empty, and the field is optional either way: a
visitor completes onboarding with just a display name. Once 0004 is applied, the field appears with
no UI change, the same "turns live the moment the migration lands" property D-33 records for the
board.

### Where the session comes from

`verify-otp-route.ts` uses the cookie-bound server client (`lib/supabase/server.ts`), so a
successful `verifyOtp()` writes the session cookie through the same adapter every M3 write route's
`getUser()` reads from — there is no separate "log the member in" step distinct from verifying the
code. `/onboarding` requires that session (redirects to `/login` otherwise); `/login` and `/verify`
do not, and nothing before `/onboarding` in this flow requires one — rev. 5.3 §7.1 risk 9 ("OTP wall
in front of reading") stays satisfied because `/spots` and the aggregates were never behind this
gate to begin with.

### A pre-existing gap this slice closed in passing

`npm run test` was **red on this branch before this slice touched anything**:
`tests/sql-migration-harness.test.mjs`'s global "every `grant execute` targets `authenticated`
only" assertion was never updated when `0005_public_aggregates.sql` landed (`bfab2c6`), and that
migration deliberately grants its two functions to `anon` too (R10's own named exception). The
assertion now reads `ANON_CALLABLE_FUNCTIONS` — `sql-lint.mjs`'s own allowlist — instead of a
blanket `['authenticated']`, so the exception is checked rather than merely permitted. This is not
new scope; `npm run test` had to be green for this slice's own gate to mean anything, and the fix
is two lines against a list the analyser already exports.

**Status:** DONE for what a static harness and a preview-less database can prove. Not proven
against a live database.

---

## D-37 — Architecture doc cut to rev. 6, corrected in place, and renamed off its dated path

**Decision:** `Docs/2026-08-14-consolidated-architecture.md` becomes **`Docs/consolidated-architecture.md`**
at **rev. 6**, with the rev. 5.4 corrections folded into §3.4, §5 and §15 rather than carried as a
banner above them. Issue #6.

**The problem rev. 5.4 left behind.** It verified three claims against live infrastructure, found
all three false, and recorded that in a correction notice at the top — leaving the wrong text
standing underneath it. A document whose first section tells you not to trust three of its own
sections is annotated, not corrected, and every reader after that pays the cost of reconciling the
two. Rev. 6 rewrites the sections and deletes the notice. What replaces it is the single fact those
corrections all turned on: **the production database is empty.**

**What changed, section by section**, is in the document's own §18 changelog and is not duplicated
here. Two items are worth restating because they are decisions rather than edits:

1. **§5 reverses a second time.** Rev. 5.4 kept `Sluglines-AI`'s migration lineage as the schema
   ancestry; D-34 reverses that. §5 now retains the 2026-08-14 comparison table — explicitly dated
   — with a row-by-row account of what has since closed inside `sluglines`, because *that* is the
   reason the schema half reversed and it is not obvious from the table alone.
2. **§15 Q1 is narrowed, not just closed.** The genuinely open remainder — *absorb `Sluglines-AI`
   at all?* — is split out as **Q7**. Leaving it inside a question marked CLOSED is how it would
   have been lost.

### The one edit that needed permission from a rule

`supabase/migrations/0001_rebuild_foundation.sql` cited the old filename in a header comment, and
`0001` is `APPLIED: preview`. `supabase/migrations/README.md` says an applied migration is never
edited, because *"a file whose `APPLIED:` header names a database is a record of what that database
ran — editing it makes the record false without changing the database."*

That reasoning is about **statements**, and it holds. A comment carrying a path that no longer
resolves makes the record *less* usable, not more faithful, so the path was corrected and nothing
else in the file was touched — the same comment-only carve-out D-24 used when it added the
quarantine banner to `supabase/schema.sql`. The rule in the README is amended to say so explicitly,
so the exception is bounded rather than precedent for editing applied SQL in general. `sql:check`
reports the same 7 migrations / 173 statements / 0 violations before and after.

All 13 references to the dated path across seven files were updated in the same change, including
`tests/baseline-n.test.mjs`, which reads the header this document now owns — so a rename that missed
a reference would fail the suite rather than rot quietly.

**Not done:** the three cold-reader loops were not re-run, the same limit rev. 5.4 recorded. Rev. 6
consolidates verified decisions; it introduces no new design to certify.

**Status:** DONE.

---

## D-38 — `codex/phase-1` triaged: one document adopted, four issues filed, branch archived as a tag

**Decision:** the unreviewed `codex/phase-1` snapshot (`e7b0f49`, 116 files, committed 2026-08-20
purely to make its worktree removable) is triaged and retired. Issue #11.

**What it was.** A fourth parallel implementation, dated 2026-06-21 by its own plan documents:
email/password auth over Supabase Auth, a nine-table Phase 1 schema
(`supabase/migrations/202606210001..03`), `src/app/{auth,account,advisories,report,find,locations}`,
a Vitest + Playwright harness, and six documents. It predates every decision in this log from D-13
onward and was never reviewed.

### Adopted

**`Docs/asset-register.md`**, copied in verbatim under a provenance header. It is the only written
image-rights and image-privacy policy the project has, and issue #18 is migrating photographs from
`sluglines.com` right now. Two of its rules are directly load-bearing for that issue:

- *"Location pages: reserve a stable 4:3 media area, but show a neutral route graphic until a
  current approved photograph exists."* 18 of the 50 spots have no photograph and will not get one
  from migration. This is the designed no-image state, already specified, and it is the same
  discipline as D-31 (never guess a coordinate) and D-33 (`unavailable`, never a fabricated zero).
- *"Photos with commuters, readable plates, or incident details — do not publish without
  remediation"*, and *"never ship an image directly from the OneDrive archive path"*.

### Filed as issues rather than folded in

Outstanding work belongs in the tracker, not in a log entry nobody revisits.

| Issue | From | Why not now |
|---|---|---|
| **#33** — browser security headers | `Docs/security-review.md` listed CSP, frame denial, nosniff, referrer and permissions policy as **shipped** controls. This repo sets **none**: `next.config.js` defines no `headers()`. Recorded as §14 risk 15. | A CSP needs a report-only period against a real deployment. It is a behavioural change, not a config line, and does not belong in a content-cutover PR. |
| **#34** — commit-pin GitHub Actions | Same review recorded first-party actions as commit-pinned. All eleven `uses:` lines here are mutable tags, so the workflows that gate every merge are themselves unpinned. §14 risk 16. | Small and safe, but unrelated to the cutover. |
| **#35** — public-surface Playwright harness | The repo has no browser-level test at all. | See the decision below. |
| **#36** — content-provenance model | `Docs/content-sources.md`: source hierarchy plus four publication states (verified / community reported / needs review / historical). | A data-model and editorial-workflow change, not a cutover step. |

**On the Playwright harness — port the idea, not the files.** Two of its five spec files drive an
email/password auth journey this app does not have and will not have (identity is phone OTP, D-36),
and #24 disables the test-number ranges that would be the only way to drive OTP in CI. Copying them
in would be porting a harness for a different application. What transfers is the half needing no
session: console-error, accessibility, and public-surface specs. That is #35's scope.

### Discarded, with reasons

- **The auth layer** (`src/lib/auth/`, `src/app/auth/**`): email/password, superseded by phone OTP
  (D-36). Not a partial overlap — a different identity model.
- **The nine-table Phase 1 schema and `supabase/tests/phase1_rls.sql`**: a third competing lineage.
  D-34 settled that there is one, and it is `0001`–`0007`.
- **`Docs/phase-2-roadmap.md`**: its assistant design is superseded by §8 M8, and its "do not scrape
  WhatsApp groups" rule is already §12 constraint 4. Nothing novel survived.
- **`Docs/superpowers/{plans,specs}/2026-06-21-*`**: plan and design documents for the above.

### The branch itself

Deleted, after tagging the commit as **`archive/codex-phase-1`**. The tag is the point: the issue
asks for the branch to go so no folder becomes a backlog, and nothing here is worth destroying the
snapshot over — a tag keeps `e7b0f49` reachable permanently while removing it from the working set.
Every claim above is checkable against it.

**Status:** DONE. Four issues open; one document adopted; branch archived.

---

## D-39 — There are no per-location photographs to migrate. All 50 spots get the reserved no-photograph state

**Decision:** issue #18's infrastructure ships — an optional `image` field on `SpotLocation`, a
reserved 4:3 media area, `next/image` with explicit dimensions, and a test that refuses any image
not sourced from `sluglines.com/images/slugging_locations/` — and **zero images are migrated**,
because the legacy site has none of the kind the issue is about.

### What was actually found

All 27 distinct assets under `sluglines.com/images/slugging_locations/` were pulled and **visually
inspected** on 2026-08-22, not classified from filenames. All 42 legacy spot pages were reachable
and **no URL was dead**. The full classification is the appendix to `Docs/asset-register.md`.

| Kind | Count |
|---|---|
| Google satellite / aerial tile (several with a visible `Google` credit and `Map data ©2016 Google`) | 12 |
| Third-party transit or parking schematic (VDOT, VRE, WMATA, Fairfax County) | 8 |
| Annotated aerial route diagram, 2018–2019 change notices | 6 |
| Promotional flyer carrying a Facebook URL, a Twitter handle and an email address | 1 |
| **Photograph of a location** | **0** |

`Horner_Road.jpg` is a Google satellite tile with slug-line labels drawn on it and a `sluglines.com`
watermark. `Route17.jpg` is an unannotated satellite tile. `Bobs.jpg` is a bus-bay and parking
schematic. `Crystal_City_12th_St.jpg` and `Crystal_City_23rd_St.jpg` are the same WMATA station map.

### Why none of it ships

The instruction for this milestone is explicit that the spots without a photograph get a designed
no-image state — *"not a broken img, not stretched filler, **not a satellite tile posing as a
photograph**"*. The finding is that **every** candidate is one of those. Applying the rule to what
was actually there yields "migrate none"; migrating them anyway would be the exact failure the rule
names, applied to 25 spots instead of avoided on 18.

Three independent lines converge on the same answer, which is why this is not a close call:

1. **The satellite tiles are Google Maps imagery.** `Docs/asset-register.md` already says *"embedded
   map imagery has separate terms"*, and several files carry Google's credit inside the pixels.
2. **The route diagrams are already classified `Historical only`** by that register — *"Staffordboro
   and Pentagon route diagrams from 2018-2019 … operational directions may have changed"*. Two are
   dated 2018 in their own filenames. Publishing a 2018 traffic-change notice as a spot's current
   image tells a commuter something operational that may be years wrong.
3. **The transit schematics are third-party operator material**, which `Docs/content-sources.md`
   says to link to rather than copy.

This is the same discipline as D-31 (a `null` coordinate is never guessed, because a plausible guess
is indistinguishable from a surveyed one) and D-33 (`unavailable`, never a fabricated zero). An
aerial view of a car park in the slot labelled "photograph of this spot" is a fabricated answer to
the question the slot asks.

### The audit was wrong, in a specific and instructive way

Issue #18 records *"32 legacy spots with a photo, 10 without"*. The real figure is **25 with an
asset under `slugging_locations/`, 17 without** — and the seven-spot gap is made up entirely of the
assets the issue's own guidance excludes:

| Excluded | Spots | Why |
|---|---|---|
| Image at `sluglines.com/images/` rather than `…/slugging_locations/` | `franconia-springfield`, `landmark-mall`, `van-dorn-st` | Outside the one permitted path |
| Only image is an `lh5.googleusercontent.com` avatar | `mark-center`, `navy-yard`, `rosslyn` | A commenter's face — the trap the issue names |
| Only image is `direction.png` | `telegraph-rd` | A UI icon, used on 8 pages |

25 + 3 + 3 + 1 = 32. The audit counted the avatars it warned about.

One further correction: the live site now references an asset the 2026-07-11 snapshot missed —
`sydenstricker-rd` also loads `Saratoga.jpg`, the same schematic the `saratoga` page uses. Not a new
photograph.

### What ships instead

The reserved 4:3 media area from `Docs/asset-register.md` — *"reserve a stable 4:3 media area, but
show a neutral route graphic until a current approved photograph exists"* — rendered by
`src/components/SpotPhoto.tsx`. The box is reserved in **both** branches, so adding a photograph
later reflows nothing, and the empty branch is a drawn graphic and a sentence that says what it is
rather than implying a missing file.

`image` stays out of `SEED_COLUMNS`, so `0004_spot_locations_directory.sql` is byte-identical and
`sql:check` still reports 7 migrations / 173 statements / 0 violations. `locations` has no image
column and `LOCATION_COLUMNS` does not ask for one; both mappings in `public-location.ts` resolve
the field from the committed directory, so the table and the file still produce the same record.

**Consequence for #26:** its scope changes from *"source photographs for the 18 spots that have
none"* to **all 50**. Recorded as a comment on that issue.

**Filed, not built:** the diagrams and schematics are genuinely useful to a commuter — a lot layout
showing where the line forms is worth more than a photograph of tarmac. Publishing them **labelled
as maps**, with the third-party rights question answered, is issue #39. It is a different surface
from the one #18 asks for and is not smuggled into it.

**Status:** DONE. Field, media area, guard and audit shipped. Zero images migrated, with reasons.

---

## D-40 — Vercel environments split off production Supabase. **Closes D-7.**

**Decision:** the staging target is the **Supabase preview branch `phase-3-4-staging`
(`xqonrogwwytkmqfinszp`)**, and Vercel's non-production environments now point at it rather than at
the production project. Issue #27.

This closes **D-7**, which has carried *"staging environment: UNKNOWN / PENDING"* since Phase 0.
D-7 recorded rev. 5.3's default — *"Supabase preview branch of the production project; a second
project only if preview branches are unavailable on the plan"* — as proposed but unconfirmed,
because confirming it needed a plan fact nobody had read. The branch has existed and been healthy
since 2026-08-14 (D-28), which answers the plan question by demonstration: branching is available,
so the default holds and no second project is needed.

### State before, verified 2026-08-22 by `vercel env pull` per environment

| Environment | `NEXT_PUBLIC_SUPABASE_URL` |
|---|---|
| Production | `bwpguotjzczmieeepczf` |
| Preview | `bwpguotjzczmieeepczf` |
| Development | `bwpguotjzczmieeepczf` |

One variable record covering all three targets, so there was nothing to change — only something to
split.

### State after, verified the same way

| Environment | URL | Anon key |
|---|---|---|
| Production | `bwpguotjzczmieeepczf` | set |
| **Preview** | **unset** | **unset** |
| Development | `xqonrogwwytkmqfinszp` | set |

### Why Preview is unset rather than pointed at the branch, and why that is not a shortfall

Vercel CLI 50.44.0 in this environment cannot create an **all-preview-branches** variable without a
TTY. Seven forms — `--value … --yes`, `--force`, stdin pipe with and without `--yes`, `CI=1`, an
empty branch positional, and a `< file` redirect from bash — all return the same
`{"status":"action_required","reason":"git_branch_required"}`, whose own `next[]` hint is the
command that produced it. Production and Development were set by the same CLI in the same session,
so authorisation, scope and project link are all fine; only that one path is affected. Carried as
issue #41, with the dashboard steps.

**The purpose of #27 is met, and by a stricter route than it asked for.** The risk it names is that
after `0001`–`0007` reach production, *"every preview deployment — every PR branch, every
agent-authored change — reads and writes the live database through the same SECURITY DEFINER writers
the production site uses."* A preview deployment with **no credentials at all** has no write path
into production or anywhere else. Pointing it at the branch is a usability improvement over that,
not a safety one.

Both variables were removed from Preview, not just the URL. Leaving production's anon key there
under an unset URL would be a trap: the next person to set only the URL would silently pair it with
production's key.

**Build impact: none, and this is measured rather than assumed.** Every `next build` in this
session ran with no Supabase variables set at all and exited 0 — the app degrades to static content
and `unavailable` counts by design (D-33), rather than throwing on a missing variable.

**Precondition for #19, checked before starting it rather than after:** Vercel project `sluglines`
is `prj_Uvmtv5fVBVg9tw5CJUyMSD4UHmGS` and its **Production** environment points at
`bwpguotjzczmieeepczf`. So the migrations #19 applies land in the database the live site actually
reads, and the `unavailable` states will turn `live`.

**Status:** DONE. D-7 CLOSED. Preview credentials owed by #41.

---

## D-41 — `0001`–`0007` applied to production `bwpguotjzczmieeepczf`, 2026-08-22

**Authorisation:** the project owner, 2026-08-21, naming the project and the files. Issue #19.
Production held three legacy tables and **zero rows**, so this is a code move, not a data migration
— the property the whole plan has been built around since the 2026-08-20 correction notice, and the
reason it was worth doing before the pilot rather than after.

### Rehearsed first, because none of it had ever been executed

D-27 recorded, honestly, that `0002`'s claims included *"The file parses as SQL at all — **Unproven.
No Postgres has read it**"*, and `0004`–`0007` had never been applied anywhere at all. Applying
never-parsed SQL straight to production would be reckless with or without authorisation, so
`0004`–`0007` went to the preview branch `xqonrogwwytkmqfinszp` first. All four applied without
error; the branch then reported 50 locations, 41 active, 4 with null coordinates, 0 write policies
and 0 table grants to `anon`. Only then did production run.

### The apply

Seven files, in order, byte-for-byte from the repo — read from disk and posted to the Management
API by a one-off script, so nothing was retyped and nothing could be corrupted in transit. A runner
is still deliberately absent from the repo (D-21): the script lives outside it.

| File | Bytes | Recorded version |
|---|---|---|
| `0001_rebuild_foundation` | 16,145 | `20260822000001` |
| `0002_ride_coordinator_state` | 55,290 | `20260822000002` |
| `0003_resolve_transition_conflicts` | 10,956 | `20260822000003` |
| `0004_spot_locations_directory` | 34,896 | `20260822000004` |
| `0005_public_aggregates` | 8,706 | `20260822000005` |
| `0006_identity_home_spot` | 3,553 | `20260822000006` |
| `0007_retire_legacy_tables` | 4,806 | `20260822000007` |

The versions sort after the two July rows already in `supabase_migrations.schema_migrations`
(`20260719025630`, `20260719031015`), so `supabase db push` remains usable against this project
rather than refusing to run out of order — the reconciliation D-28 had to perform by hand on the
branch is not needed here.

### Post-condition, read back from the catalogue rather than inferred from exit codes

| | |
|---|---|
| Tables in `public` | **9**, every one `relrowsecurity = true` |
| `locations` rows | **50** — 41 active, 4 with null coordinates (the D-31 legacy-only four) |
| INSERT / UPDATE / DELETE / ALL policies | **0**, on any table, for any role |
| Table grants to `anon` | **0** |
| Legacy tables `spot_status`, `profiles`, `commute_log` | **gone** |
| Legacy trigger `on_auth_user_created` | **gone** |
| Legacy functions `handle_new_user`, `reset_daily_counts` | **gone** |

`0007` did the work D-34 said it had to. The email-copying trigger described there never coexisted
with a working identity path: it was removed in the same apply that created one.

### Idempotence, measured rather than asserted

`0004` was applied a **second** time against production. Afterwards:

```
rows = 50    newest updated_at = 2026-08-22 12:16:25.727763+00    rows_touched_by_rerun = 0
```

`updated_at` did not move on a single row, which is the `is distinct from` guard in the seed block
doing exactly what `tests/spot-locations-directory.test.mjs` asserts the *shape* of. The static
gate could only ever check the shape; this is the behaviour.

### The anonymous surface, verified live

`tests/live-public-surface.test.mjs` is new, and it is deliberately **not** part of
`tests/live-rls.test.mjs`. That file creates auth users and writes rows, so it refuses the
production ref outright and that guard is untouched. The new file issues **reads only** and holds
**only the anon key** — it even refuses to run if handed a service-role key, since that would bypass
RLS and report that everything is permitted. Against `bwpguotjzczmieeepczf`:

| Check | Result |
|---|---|
| `rpc get_public_spot_counts` as anon | 41 rows, exact six-column contract |
| `rpc get_public_open_offer_counts` as anon | rows, exact six-column contract |
| No column outside the six leaks | asserted per row |
| `select` on `offers`, `reservations`, `members`, `presence_checkins` | **`42501`** each |
| `select` on `locations` | **`42501`** — reference data, but `to authenticated` |
| `insert` into `presence_checkins` as anon | refused |
| `rpc presence_clear` as anon | refused — R10, only the two aggregates are granted to `anon` |

Each refusal is required to carry a SQLSTATE. That is the D-29 lesson made permanent: a codeless
failure is a transport error, and an error alone is not evidence that a policy did anything.

### The tripwire, relaxed in the open

`tests/sql-migration-harness.test.mjs` hard-failed any migration claiming `APPLIED: production`. Its
own comment named the condition for changing it — *"Production is applied by its own authorised
session, which is the session that gets to change this test"* — and this is that session, so it is
relaxed **in the same diff as the apply**, never quietly.

What replaces it is stricter about what the tripwire could not see. A file may say `production`, but
only by carrying a `TARGET:` line naming the ref **and the date**, and **only if every earlier
ordinal has reached at least the same target**. A sequence where `0006` is applied over an unapplied
`0004` is a database that no file in the directory describes — and the blanket ban would never have
caught it, because it forbade the safe case along with the unsafe one.

`0004`'s header is emitted by `scripts/seed-locations.mjs` rather than written into the `.sql`,
since the file is regenerated and compared byte-for-byte. `sql:check` reports the same
**7 migrations / 173 statements / 0 violations** before and after: only comments moved.

### What this does NOT claim

- **The M3 write path is not exercised in production.** `live-rls.test.mjs` proves it, and it proves
  it on the branch, where creating and deleting test members is appropriate. Production has zero
  rows and this session put none there.
- **The site has not been observed rendering `live`.** The migrations are applied and the functions
  answer an anonymous caller; whether the deployed pages show it is #23's job, after a deployment
  carrying this commit.
- **Preview deployments hold no database at all** (D-40, #41). Nothing in this entry changes that,
  and the ordering was deliberate: the environment split landed first so that this apply never
  opened a window in which preview branches had live write paths.

**Status:** DONE. Production carries the lineage. Rehearsed, verified, and recorded.

### Addendum, 2026-08-22 later the same day — the site is observed rendering `live`

The "not claimed" list above said the deployed pages had not been observed showing live counts.
They now have, and getting there surfaced a defect this entry introduced and fixed:

**The D-40 env split had polluted the production values.** The re-added
`NEXT_PUBLIC_SUPABASE_URL` began with a UTF-8 BOM and ended with a literal CRLF —
`﻿https://…\r\n` — because the value was piped through PowerShell (`Get-Content -Raw` of a
file `vercel env pull` had written with a BOM). Supabase-js then fetched a URL beginning with a
BOM, every RPC threw, and the homepage rendered `unavailable` from a database that was answering
fine. Diagnosed by pulling the environment back and comparing byte-for-byte; both production
values (and Development's) were re-set with the CLI's `--value` flag, which passes the literal
string. The lesson is banal and worth having: **a value that transits PowerShell picks up a BOM
and a newline; verify credentials byte-for-byte after writing them, not by eyeballing `env ls`.**

After a redeploy (`sluglines-9kb91ocwn…`, aliased to `sluglines.vercel.app`, the #44 commit):

- `/` — corridor strip shows **"Counts refresh with every page load"** with measured zeros and
  "Quiet right now — morning peak is 5:30–9:30", replacing "Live counts are not switched on yet".
- `/spots/Horner-Rd` — **"LIVE COUNTS"**, riders 0 / offers 0, "Quiet right now", plus the
  reserved no-photograph state from #18.
- **No UI change was involved** — the same deployed components flipped from `unavailable` to
  `live` because the RPC started answering, which is exactly the property the `availability`
  split was designed for and the last unchecked box of #19.

The zeros are measured: production has zero presence rows and zero offers. D-33's distinction
holds on a real page — these render as "Quiet right now", not as "unavailable".

---

## D-42 — Sev-1 definition, and the health endpoint that makes it observable

Issue #21. Later gates reference the Sev-1 definition, so it has to exist before they can.

### Sev-1

> **The product is unusable for members during a peak window.**

Concretely, any one of these, during a peak window:

| # | Condition |
|---|---|
| 1 | **Auth is down** — `/api/auth/send-otp` or `/api/auth/verify-otp` fails for all callers, so no member can sign in |
| 2 | **The board is down** — `/`, `/spots/**` or `/dashboard` 5xx, or the M1 aggregates fail, so no member can see what is happening at a spot |
| 3 | **The database is unreachable** — `/api/health` returns 503 on its `database` check |
| 4 | **The write path is refusing valid transitions** — an offer or reservation cannot be created, confirmed or cancelled by an entitled member |

**Peak windows** are the §13 commute windows: **05:30–09:30** and **15:30–19:30** US/Eastern, Monday to Friday. Outside them the same failure is Sev-2 — it still gets fixed, it does not get someone out of bed.

**Explicitly NOT Sev-1**, so the definition stays usable:

- Counts rendering `unavailable`. That is a designed degradation (D-33): the board still lists every line, it just declines to claim a number it did not measure. It is Sev-2.
- A spot page with no photograph — the reserved no-image state is the intended render for all 50 (D-39).
- A preview deployment being broken. Preview holds no database (D-40).
- The sweeps not running. Real, tracked as #46, and invisible to a member because both read paths compute expiry at read time.

The distinction the list is built around: **Sev-1 is "a commuter standing at a lot cannot use this to decide", not "something is wrong".**

### `/api/health`

`GET /api/health`, and its whole design rule is that it may only report what it just observed. It calls both M1 aggregates through the anonymous path a visitor uses, returns **200** when every check passes and **503** when any does, sets `no-store`, and names the deployment (`VERCEL_GIT_COMMIT_SHA`, env, region) so a green check proves *this* build is up rather than that some build is.

Zero rows from the directory is treated as a failure, not a success: the query succeeded but the public surface is empty, which is condition 2 above.

It carries no member data and structurally cannot — the only reads are the two counts-only functions, and it reports a row *count*, never a row. `tests/health-endpoint.test.mjs` pins that, along with the 503 and the absence of any synthesised timestamp.

### The part that is NOT done, and why

The issue asks for **an external check every minute, alerting the operator, test-fired at least once with the receipt recorded**. That is not done and was not attempted.

Every option requires **creating an account on a third-party service**, which this session does not do. It is also not something to fake: a monitor configured but never test-fired is precisely what the issue's own wording rules out — *"an untested alert is not monitoring"*.

What is ready for whoever configures it:

| | |
|---|---|
| URL to watch | `https://<production-domain>/api/health` |
| Interval | 60s |
| Alert on | any non-200; the endpoint returns 503 with a JSON body naming the failed check |
| Second URL | `/` — catches an edge or routing failure that never reaches the app |
| Note | Vercel Authentication is currently on for all `.vercel.app` URLs (#47), so an external monitor cannot reach the site until a custom domain exists (#25) or that protection is relaxed |

That last row is the real blocker and is worth stating plainly: **there is currently no publicly reachable URL for an external monitor to hit.** Configuring one before #25 would produce a check that alerts on 401 forever.

**Status:** Sev-1 DEFINED. Health endpoint DONE. External monitoring and its test-fire **NOT DONE** — needs an account and a public URL.

---

## D-43 — PITR is NOT enabled. Recorded as blocked-with-reason, not waived

Issue #22. The instruction for this item is explicit: *"If the Supabase plan does not offer PITR,
this is reported as blocked with the plan named — it is not waived and it does not silently pass."*
So here is the plan, and the state.

### Measured 2026-08-22, read-only

| | |
|---|---|
| Organization | `ydegktkqxhabaprtofie` ("sluglines") |
| **Plan** | **`pro`** |
| **`pitr_enabled`** | **`false`** |
| `walg_enabled` | `true` — physical backups are running |
| Retained backups | **8**, all `COMPLETED`, all physical |
| Most recent | **2026-08-22T08:03:34.398Z** |
| Daily cadence | 08-22, 08-21, 08-20, 08-19, 08-18 … — one per day, ~07:52–08:03 UTC |

Read from `GET /v1/projects/bwpguotjzczmieeepczf/database/backups`. Nothing was changed.

### The precise situation, because "the plan does not offer PITR" would be wrong

Pro **does** offer PITR. It is a **paid add-on on top of Pro**, and it has not been purchased. So
this is not a plan ceiling — it is an unbought option, and the block is that **buying it spends
money**, which this session does not do. That distinction matters for whoever picks this up: no
plan migration is required, only a decision to spend.

### What recovery actually exists today, and the gap

| | Today (daily physical backup) | With PITR |
|---|---|---|
| RPO — worst-case data loss | **up to ~24 hours** | ~2 minutes |
| RTO | restore from the most recent daily backup | restore to a chosen second |
| Granularity | whole-database, to the nightly snapshot | any point in the retention window |

**The RPO number is the finding.** A backup taken at ~08:00 UTC daily means a failure at 07:00 the
next day loses a full day of member activity. Against §13's pilot envelope that is a day of
check-ins, offers and reservations — recoverable as a database, not as a service anyone trusted.

Today that costs nothing, because production holds **zero member rows**. It becomes real with the
first pilot write, which is the same threshold every other decision in this log turns on.

### The rehearsal was not performed, and why that is not a waiver

#22 asks for *"one restore rehearsal into a scratch project, documented with timestamps."* Both
available routes were rejected:

1. **Restore from the daily backup.** Supabase restores a physical backup **in place**, over the
   project it came from. Rehearsing that against production is destructive, and it is production.
2. **Restore into a scratch project.** Creating a project on a Pro organization is billable, and
   restore-to-a-new-project is a PITR-tier capability — the thing that is not enabled.

Overwriting the existing preview branch was considered as a free scratch target and rejected: it
would destroy the D-28/D-30 evidence base to rehearse a mechanism (`pg_restore` of a physical
backup) that is not the one being tested.

**So there is no proven recovery path for production**, and the honest form of that sentence is the
deliverable, not a green tick next to it. Per the milestone instruction this is **carried to #25**
and does **not** block the rest of the work: production currently holds nothing to lose.

### What has to be true before the pilot writes its first row

- [ ] PITR purchased and enabled on `bwpguotjzczmieeepczf` (a spend decision — #49)
- [ ] one restore rehearsal executed and documented with start and finish timestamps
- [ ] the RPO the pilot is actually accepting written down, whichever way the decision goes

**Status:** BLOCKED — reported with the plan named, carried to #25, not waived and not silently
passed. Daily physical backups are confirmed present and current; PITR is not enabled.

---

## D-44 — All 165 legacy routes verified at the edge, pre-DNS

Issue #23. `tests/legacy-redirects.test.mjs` proves the *policy* is right; this proves the
*deployed edge* agrees with it — the middleware matcher, Vercel's routing layer and the built app,
three things a unit test cannot see. The issue's own framing: *"a redirect map that is correct in a
unit test and wrong at the edge is the failure this catches."*

### The run — 2026-08-22, deployment `sluglines-9kb91ocwn` (commit `3a6a732`)

```
routes checked: 165 of 165 in the inventory
expected dispositions: 122×200, 43×301
trailing-slash canonicalisation (308 to the slash-less path): 164

PASS=165 FAIL=0
```

All 43 policy redirects returned **301** to their exact mapped target. All 122 content routes
resolved **200**.

### The finding: every legacy URL takes one extra hop

164 of the 165 inventory paths carry WordPress's **trailing slash**, and the app runs Next's
default `trailingSlash: false`, so each is canonicalised with a **308** to the slash-less form
before being served. `/about-us/` → 308 → `/about-us` → 200.

The first version of the checker called that a failure 122 times, which was the checker being
wrong rather than the app: 308 is permanent, search engines follow it and pass signals through it,
and one canonical URL per page is the desirable end state. But it is a genuine divergence between
the committed policy — which classifies `/about-us/` as a pass-through 200 — and what the edge
does, and it is exactly the class of thing #23 exists to surface, so the checker now **counts and
reports it** rather than absorbing it silently.

**Not changed, deliberately.** Setting `trailingSlash: true` would resolve legacy URLs in one hop
and match the legacy pages' own canonical tags, but it would also change every internal URL in the
app during a cutover. That is an SEO decision with a blast radius, not a checkbox, and it belongs
to #25 where real traffic arrives. Carried there.

### Two things about how this is verified

**The checker derives every expectation from `classifyLegacyPath()`**, the same function the
middleware calls — it is not a second copy of the map. A checker with its own copy cannot fail: it
drifts alongside the thing it is checking and agrees with itself forever.
`tests/legacy-route-verifier.test.mjs` pins that property, because it is not one the checker's own
output would ever reveal.

**The network run is not in CI**, and that is deliberate. There is no publicly reachable URL to hit
— Vercel Authentication covers every `.vercel.app` URL (#47) — and this run needed a share token
exchanged once for a cookie. A CI job that silently skips when the deployment is unreachable is the
"gate that only looks green" this repo keeps refusing. The script is run against a named origin and
its output recorded here.

**Still owed by #23:** the same run against production after DNS. That is #25's, and it is one
command: `node scripts/verify-legacy-routes.mjs https://sluglines.com`.

**Status:** DONE pre-DNS — 165/165 against a real deployment. Post-DNS re-run owed to #25.

---

## D-45 — OTP abuse controls applied. **Closes D-8**, which has been PENDING since Phase 0

Issue #24. The full before/after, with no secret values, is
`Docs/2026-08-22-supabase-auth-config.md` — a dated record, not a living document.

### Applied to `bwpguotjzczmieeepczf`

| Setting | Before | After |
|---|---|---|
| `sms_max_frequency` | `5` | **`60`** |
| `rate_limit_verify` | `30` | **`10`** |

The first is D-8's resend cooldown exactly. Five seconds between sends is the SMS-pumping cost
surface §14 risk 11 names.

### The one that is deliberately not D-8's number

D-8 asks for **≤ 5 verify attempts per number per hour**. GoTrue's control is **per IP**. Those are
different controls, and quietly substituting one for the other is precisely the "looks satisfied"
this log keeps refusing.

At 5/hour/IP a carrier CGNAT pool or a shared office network locks out legitimate commuters after a
handful of collective attempts — on the app whose whole audience is people on mobile networks.
**10** is a third of the previous ceiling, well above a real user's needs (a code mistyped twice),
and does not break shared egress.

So the per-number cap D-8 actually specifies is **still enforced only by
`src/lib/api/rate-limit.ts`**, which is in-memory, single-process and resets on redeploy (D-36).
Defence in depth, not the durable control. That gap is real and is not closed by this entry.

### Closed as not-applicable, which is different from done

- **Test-OTP ranges:** `sms_test_otp` is `null`. There are none, so there is nothing to disable.
  Evidenced rather than assumed — a verify against a canonical test-range number with `123456`
  returns `403 otp_expired`, *"Token has expired or is invalid"*: refused, and refused **generically**,
  which is the T10 anti-enumeration posture `otp-http.ts` enforces on the app side.
- **CAPTCHA:** `security_captcha_provider` is `hcaptcha` but `security_captcha_secret` is unset.
  **No provider credential exists**, so it cannot be enabled. #24 explicitly permits reporting this
  pending without blocking the rest, and D-8 already carried it as `PENDING [H]`.
- **Per-IP daily send cap:** edge middleware, explicitly out of scope for #24 and still owed.

### The finding this slice surfaced

**`external_phone_enabled` is `false`.** Phone auth is switched off in production, so the whole M2
identity surface — `/login`, `/verify`, `/onboarding`, both `/api/auth/*` routes — cannot function.
An OTP send returns `400 phone_provider_disabled`.

That is **condition 1 of the Sev-1 definition** (D-42), and it is only not an incident because
there are no members yet. It was not switched on here, for two reasons either of which suffices:
enabling it turns on a **billable** Twilio SMS path, and it is a production auth change far beyond
"apply abuse controls". Filed as **#52**, with the ordering that matters — it should be the *last*
thing enabled before the pilot, after CAPTCHA, the edge rate limit and a spend alarm, because those
three are what make a public OTP endpoint safe to expose.

Also flagged there, not changed: `sms_otp_exp` is **60 seconds**. A code that expires before the
SMS arrives is indistinguishable to a member from a broken product, and 60s is aggressive for real
carrier delivery. It is not one of D-8's controls, so it is reported rather than adjusted.

**Status:** DONE for what is applicable and authorised. D-8 CLOSED. The per-number cap, CAPTCHA,
the edge daily cap and phone auth itself are all still owed, each named above and each tracked.

---

## D-46 — pg_cron installed and both sweeps scheduled. ~~Closes #46~~ **Schedules the sweeps; #46 itself was not closed**

**Date:** 2026-08-22
**Target:** production `bwpguotjzczmieeepczf`, rehearsed on preview branch `phase-3-4-staging`
(`xqonrogwwytkmqfinszp`)

### What was wrong

`0001` created `sweep_expired_presence()` and `0002` created `offer_expire_sweep()`. Each file said,
in a comment, that scheduling it was "a database operation, not a migration concern, and is not done
here" — correct, and then nothing ever did it. `pg_cron` was not installed, so as of 2026-08-22 both
functions had **never run once**. Neither is granted to any client role, deliberately, because the
scheduler was meant to be their only caller; with no scheduler they were unreachable by anything.

It had not bitten yet only because both tables were empty and both read paths compute expiry at read
time rather than trusting the sweep.

### What is now scheduled, and why the two intervals differ

| Job | Schedule | What it buys |
|---|---|---|
| `offer_expire_sweep` | `* * * * *` (1 min) | **Correctness of the public board.** `0005`'s `get_public_open_offer_counts()` filters offers on `state in ('OPEN','PARTIALLY_RESERVED')` and **not** on `window_end`. So a closed-window offer keeps being counted publicly until something moves it to `EXPIRED`, and nothing else does. Every minute of lag is a minute of a visibly wrong count, so this runs at pg_cron's floor. |
| `sweep_expired_presence` | `*/5 * * * *` (5 min) | **Retention, not correctness.** `get_public_spot_counts()` filters `pc.expires_at > now()` and `fast-board.ts` has `isPresenceLive()` (D-33), so an unswept row is never counted or rendered. What the sweep buys is that rows recording where a member physically stood do not accumulate forever. |

**The retention claim this interval supports, stated precisely.** `presence_checkin`'s `p_ttl_minutes`
defaults to 20 and is hard-capped at 60 in `0001`. A 5-minute sweep therefore bounds an expired
presence row's life at **TTL + 5 minutes** — 25 minutes at the default. That is the number to check
against the canonical retention schedule (`data-classification.md` in `Sluglines-AI`, incorporated by
reference per §2), and it is a bound rather than an average: the sweep is keyed on time and carries
no idempotency key, so a missed run is made up by the next one.

Tightening presence to the 1-minute floor would buy 4 minutes against a 20-minute TTL. The interval
is chosen against the cost of being wrong in the *other* direction — location rows kept indefinitely
— and 5 minutes is comfortably inside that.

### Where the SQL lives, and why it is split

New directory `supabase/operations/`, with its own README, holding
`2026-08-22-schedule-sweeps.sql` (the `create extension` and the two `cron.schedule` calls).

The split is not tidiness. Every file in `supabase/migrations/` is rehearsed against an ephemeral
preview branch before production. A migration carrying `create extension pg_cron` + `cron.schedule`
would (a) fail wherever the extension is unavailable and (b) schedule *production's* sweeps onto
every preview branch that ever ran the sequence. So the schedule is an operation, applied by hand to
one named database.

`0008_scheduled_job_health.sql` **is** a migration, because it ships only the reader — a function is
schema, and every environment should have it, including the ones with no scheduler for it to read.

### `/api/health` now measures instead of asserting

The `scheduledJobs` block was a hardcoded `supported: false` / `lastRunAt: null`. That was honest
when written and **unfalsifiable**: it would have gone on saying the same thing after the sweeps
started running. It is now derived from `get_scheduled_job_health()` via
`summariseScheduledJobs()` in `src/lib/domain/scheduled-jobs.ts`.

The case that test file exists for is the quiet one: a sweep that is still *scheduled* but has
stopped running returns a row, still says `active`, and still carries a plausible timestamp from
whenever it last worked. `stale`, `failing`, `never-run`, `inactive` and *missing from the schedule*
all resolve to `healthy: false`. `EXPECTED_SWEEP_JOBS` is a literal list precisely so a sweep
vanishing from the schedule cannot read as a complete healthy set of one.

**It is deliberately not one of `checks`**, so it cannot move the 200/503 status line. A stopped
scheduler is a real but slow incident; wiring it to 503 would also mean every preview branch and
every local run — none of which have pg_cron — reported itself as a permanent outage, which is how a
monitor gets ignored. A body-reading monitor alerts on `scheduledJobs.healthy`; the status line stays
about reachability.

### R10 widened, deliberately

`get_scheduled_job_health` is the **third** function granted to `anon`, joining the two M1
aggregates, and is named in `ANON_CALLABLE_FUNCTIONS` in `scripts/sql-lint.mjs` in the same commit —
R10 exists to make exactly this a reviewed decision rather than a habit.

What it exposes: a job name, a cron expression, a boolean, a timestamp and a status string. It has no
column that could carry member data. What it reveals is that two sweeps exist and how often they run,
which is already stated in this repository and in the issue tracker. `anon` is on it because the
external uptime monitor (#21) reads `/api/health` unauthenticated, and that route reaches the
database through the anon key like any visitor.

### Verified after applying

- `cron.job` — both jobs `active`, on database `postgres`, as user `postgres` (which owns both
  SECURITY DEFINER functions).
- `offer_expire_sweep` ran at `2026-08-22T17:02:00Z`, status `succeeded`, on its first scheduled fire.
- `sweep_expired_presence` had not yet reached its first `*/5` boundary and correctly reported
  `last_run_at: null` — the `never-run` state, not a synthesised timestamp.
- On the preview branch, which has no `pg_cron`, the reader exists and returns **zero rows** rather
  than raising, which is the whole reason for its `to_regclass` guard and its dynamic body.

**Status:** DONE. All four checklist items in #46 are closed; the retention bound is stated above
rather than left implicit.

**Corrected 2026-09-05 (PR 1, `fix/public-surface-honesty`, D-78's reconciliation pass):** #46 is
still **OPEN** on GitHub as of this date, and its own checklist boxes are still unchecked — "closes"
above was never true of the *issue*, only of the *engineering work*. The DONE status for scheduling
the sweeps and wiring the health endpoint stands; ticking #46's boxes and closing it on GitHub is a
separate, not-yet-performed action.

---

## D-47 — Vercel Authentication stays on until DNS cutover; CI gets a bypass instead. ~~Closes #47~~ **Records the posture; #47 itself was not closed**

**Date:** 2026-08-22
**Observed state** (`prj_Uvmtv5fVBVg9tw5CJUyMSD4UHmGS`, team `kalaikandasamy-4291s-projects`, plan Pro):

```
ssoProtection:      { enabled: true, deploymentType: "all_except_custom_domains" }
passwordProtection: { enabled: false }
trustedIps:         { enabled: false }
```

The project has no custom domain, so `all_except_custom_domains` currently exempts nothing: all three
aliases are `.vercel.app` and **every URL the site has requires a Vercel login**.

### The decision

**Vercel Authentication stays on.** This is the status quo and, per #47's own reading, the probable
intended end state: the moment `sluglines.com` points here (#25), `all_except_custom_domains` makes
the custom domain public while the `.vercel.app` URLs stay private — which is the posture you want,
and it arrives without any further change.

Relaxing it now to `preview`-only would make production deployment URLs publicly reachable. That is
publishing an unreleased site, and it is a call for the project owner rather than a side effect of
closing a tracking issue. **It is deliberately not made here.** Nothing in this repository is blocked
on it — see the bypass below — so the safe direction was taken and the option left open.

### What that costs, recorded so it does not read as an oversight

| Item | State |
|---|---|
| #21 external uptime monitor | **Gated on #25.** A monitor pointed at `/api/health` today alerts on a 401 forever. There is no public URL to watch, so the external half cannot be stood up before the cutover. Not incomplete work — blocked work, with a named blocker. |
| #23 route verification at the edge | **No longer gated** — see below. |
| #20 Lighthouse | Already worked around: the job builds and serves the app locally rather than measuring the deployment. Unchanged. |

### Protection Bypass for Automation — the third bullet, and why it matters

`scripts/verify-legacy-routes.mjs` now accepts `--bypass-secret=` (falling back to
`$VERCEL_AUTOMATION_BYPASS_SECRET`) and sends it as the `x-vercel-protection-bypass` **header**.

This decouples #23 from #47 entirely: the route check can run in CI against a real deployment without
the site being public to anyone else. It replaces the `_vercel_share` token path for automation, which
was never viable in CI — share tokens are minted by hand, are per-person, and expire.

The header matters more than it looks. The previous credential was a `_vercel_share` **query
parameter**, and this script's whole job is to observe what the edge does with an *unmodified* legacy
path. A secret appended to every request is a different URL than the one an old bookmark carries;
`tests/legacy-route-verifier.test.mjs` now asserts the secret never reaches the query string.

**Not yet enabled, and this session could not enable it.** The toggle lives at Project Settings →
Deployment Protection → Protection Bypass for Automation. It is not exposed on the Vercel MCP surface
available here (`update_project_deployment_protection` covers only `ssoProtection`,
`passwordProtection` and `trustedIps`), and no Vercel API token is present in this environment. To
finish it:

1. Enable the toggle in the dashboard; Vercel generates the secret.
2. Add it to the repository as an Actions secret named `VERCEL_AUTOMATION_BYPASS_SECRET`.
3. The script picks it up from the environment with no further change.

Until step 1 happens the code path is dormant, not broken — with no secret set the script behaves
exactly as before.

**Status:** DONE for the parts that are this repository's to make. The posture decision is recorded
and defaulted to the safe direction; #23's external check is unblocked in code; #21's external half
is blocked on #25 with the blocker named rather than left looking merely unfinished. The dashboard
toggle and the owner's optional decision to publish early are the two things outstanding, both named.

**Corrected 2026-09-05 (PR 1, `fix/public-surface-honesty`, D-78's reconciliation pass):** #47 is
still **OPEN** on GitHub, unchecked. It needs a second correction beyond the label: production facts
verified the same day show `https://sluglines.vercel.app` **publicly reachable**, serving the app at
`43c2ab8` with no Vercel login prompt — the opposite of "stays on" above, and also the opposite of
D-77's 2026-09-03 verification (`HTTP 302 → the #47 SSO auth gate`). Either the Deployment Protection
setting changed after this entry and D-77 were written, or `all_except_custom_domains` behaves
differently than recorded; either way, the posture this entry describes is no longer the live one.
Determining which, and whether it was a deliberate change, is separate work this entry does not
perform.

---

## D-48 — Browser security headers shipped; CSP report-only pending its inventory. **Closes #33**

**Date:** 2026-08-22

### What was missing

`next.config.js` was three lines and defined no `headers()`. The app shipped with no CSP, no
`X-Frame-Options`, no `X-Content-Type-Options`, no `Referrer-Policy` and no `Permissions-Policy` — on
a public site that already sets a session cookie via `@supabase/ssr` at `/verify`, and that will hold
a confirmed-participants-only pickup-details surface now that `0002` is in production.

This baseline had been designed once already. `codex/phase-1`'s own `Docs/security-review.md` listed
CSP, frame denial, MIME-sniffing prevention, restricted referrers and denied
camera/microphone/geolocation as **shipped** controls; the branch was abandoned and the controls went
with it (#11). Risk 15 in §14, now downgraded from High.

### Where they live, and why not in middleware

`src/lib/security-headers.mjs`, imported by `next.config.js`'s `headers()` with `source: '/:path*'`.

Not in `src/middleware.ts`: that matcher deliberately excludes `_next/`, `/api/` and every static
asset extension, because middleware on every asset request is a latency tax on the §10 LCP budget.
Security headers must cover precisely those excluded paths. `next.config.js` applies them at the edge
to all of them without re-introducing that cost.

`.mjs` rather than `.ts` because Next does not transform its own config's imports. The policy is data
in a module rather than prose in a config so that `tests/security-headers.test.mjs` can assert it —
the point of that file is not that the headers exist today but that **deleting them fails a gate**.

### Enforced now

| Header | Value |
|---|---|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()` |

**Note for the §9 voice feature:** `microphone=()` denies the Web Speech API outright. Whoever ships
tap-and-speak must revisit that line deliberately rather than discover it at runtime.

### CSP: report-only, and the one reason why

Sent as `Content-Security-Policy-Report-Only`. #33 sequences it this way and is right to — an
enforced policy that is wrong breaks the page it protects.

The blocker is specific and worth naming rather than leaving as "needs work": **`script-src` still
carries `'unsafe-inline'`**, because Next injects an inline bootstrap script into every document and
without a nonce or hash there is no policy that admits it and forbids other inline script. Everything
*else* is written strictly now — `default-src 'self'`, `base-uri 'self'`, `object-src 'none'`,
`frame-ancestors 'none'`, `form-action 'self'` — deliberately, so the report-only period surfaces
real violations rather than drowning in Next-bootstrap noise nobody will read.

`tests/security-headers.test.mjs` makes this a tripwire rather than a comment: if `script-src` still
allows `'unsafe-inline'`, `CSP_REPORT_ONLY` must be `true`. Enforcing while the weakening is present
would buy the breakage without the protection, and now fails a gate.

**`connect-src` names real origins.** It is built from `NEXT_PUBLIC_SUPABASE_URL` at build time
(origin plus the `wss://` host for Realtime), never `https:` or `*` — a wildcard `connect-src` is the
most common way a CSP is written to look strict while permitting exfiltration to any host, and the
test rejects those tokens explicitly.

Because that variable is read at **build** time, a build with it unset produces `connect-src 'self'`
alone, which would block every Supabase call the moment the CSP is enforced — and while report-only,
would fail silently. The module now warns loudly in the build log instead. (#41 is the matching gap
on Vercel Preview.)

### The collector

`POST /api/csp-report`, returning 204. A report-only header with nowhere to report is decorative: the
violations land in individual visitors' consoles, where nobody doing the inventory will see them.
This endpoint is what makes #33's second bullet produce evidence and its third bullet a decision with
data behind it.

It deliberately does **no database write**. A public unauthenticated endpoint that inserts a row per
request is a denial-of-wallet primitive, and a report body is attacker-shaped by construction —
anyone can POST there directly. Reports go to the platform log: bounded, already access-controlled,
and where the person doing the inventory is looking. The body is truncated to 8 KiB before logging,
and the response carries no body so nothing attacker-supplied is reflected back out of the origin.

Both `report-uri` (deprecated, still the widely-honoured one) and `report-to` + `Reporting-Endpoints`
are sent, because browser support is split across the versions that matter.

### Verified

Built and served locally; all six headers observed on a real `GET /`, and `POST /api/csp-report`
answered 204. The `connect-src 'self'` seen in that local run is the unset-variable path behaving as
designed — and is what prompted the build-time warning above.

### Deliberately not set

`Strict-Transport-Security`. Vercel already sends it for custom domains, and asserting
`includeSubDomains` from here before the #25 DNS cutover would make a claim about `sluglines.com`
subdomains this project does not yet control. Revisit with #25.

**Status:** Bullets 1, 2 (the mechanism) and 4 are DONE. Bullet 3 — enforce — stays open by design,
and now has both a collector to justify it and a test that blocks it while `'unsafe-inline'` remains.

---

## D-49 — Every GitHub Action commit-pinned, with Dependabot to keep the pins moving. **Closes #34**

**Date:** 2026-08-22

### What was wrong

All 16 action references across the five workflows were pinned to mutable tags — `actions/checkout@v4`,
`actions/setup-node@v4`, `github/codeql-action/{init,analyze}@v3`, `gitleaks/gitleaks-action@v2`.

A tag is repointable by whoever owns that repository. So the gitleaks, CodeQL, audit, test and build
jobs that gate **every merge into `main`** were running code that could change with no diff here —
the same supply-chain shape the `audit` job exists to catch in npm dependencies, left open in the
layer directly above it. Risk 16 in §14, now closed.

Recorded as a shipped control once already: `codex/phase-1`'s `Docs/security-review.md` claimed
"first-party GitHub actions are commit-pinned". The branch was abandoned and the claim stopped being
true without anything failing (#11).

### The pins

| Action | SHA | Version |
|---|---|---|
| `actions/checkout` | `11d5960a326750d5838078e36cf38b85af677262` | v4.4.0 |
| `actions/setup-node` | `49933ea5288caeca8642d1e84afbd3f7d6820020` | v4.4.0 |
| `github/codeql-action/{init,analyze}` | `42947a340483f03ba47bb1a039b2c519aab3df85` | v3.37.8 |
| `gitleaks/gitleaks-action` | `ff98106e4c7b2bc287b24eaf42907196329070c7` | v2.3.9 |

**Each SHA is what that action's existing major tag resolved to on 2026-08-22 — not the newest
release.** Upstream has moved on (checkout and setup-node are at v7, codeql-action at v4, gitleaks at
v3), and pinning is a supply-chain change, not a version upgrade. Rolling four majors forward inside
a commit whose subject is "pin the actions" would smuggle a behavioural change through a security
fix, and the two would be indistinguishable in the diff. Major upgrades are Dependabot's to propose,
one reviewable PR at a time.

For the two annotated tags (`codeql-action`, `gitleaks-action`) the SHA recorded is the dereferenced
**commit**, not the tag object — `git ls-remote` returns the tag object for `refs/tags/v3` and the
commit only for `refs/tags/v3^{}`, and pinning to a tag-object SHA does not resolve.

### Update procedure — #34's second bullet

`.github/dependabot.yml` watches `github-actions` weekly. Dependabot opens a PR that moves the SHA
and cites the release notes, and it preserves the `# vN.N.N` trailing comment when it rewrites the
hash — which is what stops the human-readable version from decaying into an opaque string nobody can
date.

Minor and patch bumps are **grouped into one PR**: these are all gate infrastructure, reviewed
together anyway, and one PR is far likelier to be merged than five that each look individually
skippable. Majors stay ungrouped, because those are behavioural.

npm is watched too. `npm audit` in `audit.yml` already fails the build on a high-severity advisory,
but an advisory-free dependency that is simply years stale is invisible to an audit gate; the two
cover different halves.

### The gate

`tests/workflow-pinning.test.mjs` walks every `uses:` in every workflow and requires a 40-character
SHA plus a `# vN.N.N` comment. Local composite actions (`./…`) are exempt — they are this
repository's own code and already in the diff.

**Verified it can fail**, per the standing objection to gates that only look green (D-10): reverting
one pin to `actions/checkout@v4` failed the suite with the expected message, and restoring it passed.

**Status:** DONE. All three bullets closed.

---

## D-50 — Two Supabase projects, not one. Docs corrected; retirement stays the owner's. **#43**

**Date:** 2026-08-22

### The correction

`Docs/consolidated-architecture.md` §3.4 and `Docs/2026-08-20-adr-sluglines-is-the-host-repo.md`
both asserted *"there is exactly one Sluglines Supabase project"*. That is false and both are now
corrected in place, with the original claim struck rather than deleted so the record shows what was
believed and when.

| | `sluglines` | `sluglines-AI` |
|---|---|---|
| ref | `bwpguotjzczmieeepczf` | `kejglwcmzudpehddqkhh` |
| organization | `ydegktkqxhabaprtofie` | **`xcpawiqzzjvuzhmzuooo`** |
| status | ACTIVE_HEALTHY | ACTIVE_HEALTHY |
| public tables | 3 legacy, 0 rows → now `0001`–`0008` | 26, several with data |

**The ADR's conclusion is unaffected.** D-34 stands: the lineage decision rests on which schema this
repository builds on, not on how many databases happen to exist, and `kejglwcmzudpehddqkhh` was never
a candidate host.

### Two things established on 2026-08-22, both read-only

**1. The second project is not LISTED from this session — but it is reachable.**

`list_organizations` returns exactly one organization (`ydegktkqxhabaprtofie`) and `list_projects`
returns its six projects; `kejglwcmzudpehddqkhh` appears in neither. #43 hypothesised that "a project
list scoped to one org would not show it", and that is confirmed still true of today's credentials.
Any future audit run at this scope will miss it again.

**Corrected 2026-08-22, later the same day:** an earlier version of this entry concluded from that
listing that the project could not be *reached*, and that acting on it "requires credentials for
organization `xcpawiqzzjvuzhmzuooo`". That was wrong, and wrong in the direction that matters — it
understated this session's reach over a live database. Addressing the project **directly by ref**
works: `execute_sql` and `apply_migration` against `kejglwcmzudpehddqkhh` both succeed. Enumeration
and authorisation are separate things here, and inferring the second from the first was an error.
D-57 records what was then applied to it.

### 2. Something does still point at it — #43's third bullet, answered

A **live Vercel project `sluglines-ai`** (`prj_cFMKLGo3cVNzolzyjH0oYv6eFFYy`) exists on the same team,
linked to GitHub `cybersecurity-cell/Sluglines-AI`. D-2's U1 check had already found
`https://sluglines-ai.vercel.app/` answering HTTP 307.

So the answer to "check whether anything still points at it before pausing or deleting" is **yes,
probably**: there is a deployed application whose repository is the one whose schema that database
carries. Pausing or deleting `kejglwcmzudpehddqkhh` without first dealing with that deployment would
break a live thing, and the breakage would surface as a 500 on a hostname nobody is watching.

Its environment variables were **not** read: D-5 authorises only the `sluglines` Vercel project, and
that is unchanged.

### What is deliberately NOT done

**No pause, no delete, no write.** #43 says so itself — "outside the authorisation for this milestone
and needs its own decision" — and nothing since has changed that. Beyond authorisation, it is not
possible from here: the organization holding the project is not in these credentials.

That leaves bullets 2 and 4 open by design, and they are genuinely decisions rather than tasks:

- **Retire or keep.** It is the "second project" half of the question D-7 closed by choosing preview
  branches, so on the current architecture it is surplus. It is also ACTIVE_HEALTHY and therefore
  probably billable, unwatched since 2026-07-29.
- **The data first.** 69 locations, 3 members, 5 audit events, and single rows across moderation,
  lost-and-found, incidents and recurring templates. Small, but real, and `members` means it is not
  merely test fixtures. Whether any of it is worth extracting is a judgement about that content, not
  something to infer from row counts.

**To act on it destructively**, someone needs a decision on the `sluglines-ai` Vercel deployment and
an explicit authorisation of the destructive step. Credentials are *not* the blocker — see the
correction above.

### One thing it unblocks

`ai_kill_switches` has 7 rows there. #3 — the kill switches failing open — is a defect that can be
checked against *real* rows on that project rather than reasoned about from the seed script. That
does not require write access, only read, and it is the cheapest available confirmation of #3's
premise. Noted for whoever gets those credentials; #3 is fixed in code regardless.

**Status:** Bullet 1 DONE (both documents corrected). Bullet 3 ANSWERED (a live Vercel project points
at it). Bullets 2 and 4 OPEN and owner-gated, with the prerequisites named.

---

## D-51 — Phone auth stays off. The per-IP budget was 24× too generous; fixed. **#52**

**Date:** 2026-08-22

### The decision

**`external_phone_enabled` is not switched on.** Two independent reasons, either sufficient, and
neither has changed since #52 was filed:

1. Twilio is the configured provider, so enabling it starts a **billable** SMS path from the first
   send. That is a spend decision.
2. `security_captcha_secret` is unset, so CAPTCHA — the control §14 risk 11 names against
   SMS-pumping — **cannot** be enabled. Exposing a public, billable OTP endpoint without it is
   precisely the combination that risk describes.

#52 says this should be the last thing switched on before the pilot, after CAPTCHA, the edge rate
limit and the spend alarm. That ordering is right and is not overridden here.

### The defect found while confirming it

`src/lib/api/send-otp-route.ts` carried:

```ts
/** Best-effort stand-in for D-8's "≤10 OTP sends per IP per day" — see rate-limit.ts. */
const ipLimiter = createFixedWindowLimiter({ max: 10, windowMs: HOUR_MS })
```

The comment says *day*; the code says `HOUR_MS`. Ten per rolling hour permits **240 sends per day**
from one address, against D-8's budget of ten — 24× too generous, in the direction that costs money.

More to the point, the comment made the gap look partly covered. Anyone reading #52's "the per-IP
daily send cap … does not exist yet" alongside that line would reasonably conclude something
approximate was already in place. Nothing was.

Now `max: 10, windowMs: DAY_MS`, and `tests/phone-otp-validation.test.mjs` pins the window so the
regression is loud. A second, shorter burst window was considered and deliberately left out: with the
daily maximum also at ten, any burst that would trip an hourly cap has already exhausted the day, so
it could never bind first. Per-number bursts remain covered by the 5-per-hour `phoneLimiter`.

### Why the *durable* cap is still not built, which is a finding rather than a deferral

D-8 assigns the per-IP daily cap to edge middleware "because a SQL function cannot see caller IPs".
Making it durable needs somewhere to count that survives a redeploy and is shared across instances.
Both available routes need a decision this session cannot take:

- **A Postgres counter behind a SECURITY DEFINER function.** The route reaches the database with the
  **anon** key, so the function would need `grant execute … to anon` — a third R10 widening, and
  unlike `get_scheduled_job_health` this one *writes*. Worse, the caller supplies the key it counts
  against, so an anonymous client could pass arbitrary strings and grow the table without bound. That
  is a storage-abuse vector traded for a rate limit, which is not a good trade.
- **A service-role client in the route.** `.env.example` has no `SUPABASE_SERVICE_ROLE_KEY`; the app
  has never held one. Introducing a service-role secret into a public request path is a real security
  decision with its own review, not a line in a rate-limiting change.

So the honest position: the in-memory limiter now enforces the right *number* over the right
*window*, and remains best-effort — it resets on redeploy and gives a distributed sender one budget
per instance. The file says so, and the test asserts that it says so, because the next person
deciding whether phone auth can be switched on depends on that sentence being accurate.

### Still outstanding before switch-on, unchanged

- [ ] CAPTCHA — needs an hCaptcha credential.
- [ ] The durable per-IP daily cap — needs one of the two decisions above.
- [ ] A Twilio spend alarm — `Docs/costs.md` records 500 SMS/day as an alarm nothing measures.
- [ ] `sms_otp_exp` is 60 seconds, which is aggressive for real SMS delivery. Flagged in #24, still
      flagged; a code that expires before it arrives is indistinguishable from a broken product.

**Status:** Phone auth remains OFF, deliberately. One real defect in the abuse controls found and
fixed. The blockers are unchanged and each is named with what would clear it.

---

## D-52 — Vercel Preview Supabase variables: still unset, still tooling-blocked. **#41**

**Date:** 2026-08-22

Checked again from this session and the position is unchanged: **it cannot be done from here.**

The Vercel MCP surface available to this session exposes projects, deployments, deployment protection
and runtime logs — **no environment-variable management at all** — and no Vercel API token or CLI
credential is present, so the `vercel env add` path #41 documents cannot even be retried. #41's
finding that the blocker is tooling rather than authorisation now has a second, independent
confirmation from a different toolchain.

**#27's safety goal remains met by the stricter route.** Preview holds no Supabase credentials, so
there is no write path from a preview deployment into production or anywhere else. Nothing regressed.

### One new consequence, from D-48

The CSP added for #33 builds `connect-src` from `NEXT_PUBLIC_SUPABASE_URL` **at build time**. A
Preview build with that variable unset therefore produces `connect-src 'self'` alone.

Today that is harmless twice over — the CSP is report-only, and Preview has no Supabase to connect to
anyway. It stops being harmless the moment either changes: setting Preview's variables and enforcing
the CSP are now coupled, and doing the second without the first would block every Supabase call on
Preview. `src/lib/security-headers.mjs` warns loudly in the build log when the variable is missing,
so this surfaces rather than being discovered in a browser console.

### To finish it

Dashboard → Project Settings → Environment Variables, scope **Preview**, all branches:

- `NEXT_PUBLIC_SUPABASE_URL` = `https://xqonrogwwytkmqfinszp.supabase.co`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = that branch's anon key, from
  `supabase branches get phase-3-4-staging --project-ref bwpguotjzczmieeepczf -o env`

**Not `bwpguotjzczmieeepczf`** — pointing Preview at production is the state #27 exists to end.

**Status:** OPEN, unchanged, blocker re-confirmed from a second toolchain. Nothing in this repository
is blocked on it.

---

## D-53 — PITR is not bought. The RPO the pilot would accept, written down. **#49**

**Date:** 2026-08-22

### Not bought, and not buyable from here

PITR on Pro is a **paid add-on**, not a plan ceiling — so there is no migration to plan, only a
purchase to authorise. Buying it spends money, which is not this session's to do, and the Supabase
MCP surface here exposes no billing operation in any case. `get_project` does not return
`pitr_enabled`, so D-43's read (`false`, measured 2026-08-22) stands as the last direct measurement
rather than being re-confirmed today.

### The decidable half, decided: the RPO is written down

#49's third bullet asks that if PITR is not bought, the accepted RPO be recorded "so it is a decision
rather than an omission". Recorded:

> **Without PITR, the pilot accepts a worst-case data loss of ~24 hours.** Backups are daily physical
> snapshots taken around 07:52–08:03 UTC. A failure at 07:00 UTC loses every check-in, offer,
> reservation and message since the previous morning's snapshot. Restore granularity is *the nightly
> snapshot*, not a point in time, and the restore lands **in place, over the same project** — there is
> no restore-to-a-new-project without PITR, which is also why the #22 rehearsal could not be performed
> without either destroying production or spending money.
>
> With PITR the same numbers are ~2 minutes and any point in the retention window.

**This is a statement of what is being accepted, not an authorisation to accept it.** Accepting a
24-hour RPO on a service holding members' physical-location history is the owner's call, and it comes
due at a specific moment: **the pilot's first write.** Today the cost is exactly zero — production
holds no member rows — which is the same threshold D-34, D-40 and D-41 all turn on.

### What remains, and in what order

1. Decide: buy PITR, or accept the ~24-hour RPO above in writing.
2. If bought — enable on `bwpguotjzczmieeepczf`, then run **one** restore rehearsal into a scratch
   project with start and finish timestamps recorded. That is the outstanding half of #22, and it
   only becomes performable once PITR exists, because restore-to-a-new-project is a PITR-tier
   capability.
3. Either way, settle it **before the first pilot write**.

**Status:** OPEN and owner-gated on spend. The recordable half is recorded; the purchase and the
rehearsal it unlocks are not this session's to make.

---

## D-54 — Content provenance adopted: per-record state, source hierarchy, one qualifier. **Closes #36**

**Date:** 2026-08-22

Adopts the model salvaged from `codex/phase-1` in the #11 triage. New `Docs/content-sources.md` is the
canonical statement; this entry records the three decisions #36 asked for.

### 1. Per record, not per fact

`SpotLocation.provenance: SpotProvenance` — one state for the whole record, not one per field.

Every operational fact on a spot came from the same place: the legacy WordPress page, or (for the 8
I-66 additions) nothing recorded. A per-field state would be five copies of the same value on 50
records, and would imply a precision of sourcing that does not exist. If a single fact ever gets a
stronger source than its record, that is the moment to split the field — not before.

**Required, not optional.** An unstated provenance renders as confidence the record has not earned,
which is the whole defect. `checkedAt` *is* optional, and stays absent until a human actually checks:
an import is not a check, and back-filling it with the migration date would make an untouched record
look attended to. The test fails that back-fill explicitly.

### 2. It renders — one qualifier, in the card it qualifies

A short note at the foot of the **Quick facts** card, not a page-level banner. It qualifies peak
hours, parking and destination — inherited claims — and deliberately not the spot's existence, its
map link, or the live counts, which are measured. A banner at the top would have cast doubt on all of
it.

**`verified` renders nothing.** That asymmetry is the design: a badge on every state is decoration
and readers learn to skip it, so silence is what carries the signal — the same reasoning that makes
`unavailable` and a measured zero render differently (D-33).

**Every spot shows the note today**, because all 50 are `needs-review`. That is not a bug to soften.
Nothing in the directory has been checked against a primary source, and the note says so until
someone does the checking. `tests/content-provenance.test.mjs` pins the count at 50, so the change
that verifies a spot is the change that updates the number — the gate exists to make verification
visible, not to be satisfied by relabelling.

The failure mode worth guarding is not a missing field; it is someone marking records `verified` in
bulk to clear the badge off the pages. So `verified` requires an ISO `checkedAt`, and the test
enforces it.

### 3. Not a database column

Same call as the photo field in D-39, for the same reason: `0004_spot_locations_directory.sql` is
generated and guarded byte-for-byte by `scripts/seed-locations.mjs --check`, and provenance is
editorial metadata rather than directory data the public surface queries. Verified untouched — the
seed check still reports "up to date (50 spots)".

Both `PublicLocation` mappings resolve it the way they already resolve `image`: from the committed
directory, so a database row cannot disagree with the directory about its own sourcing. A row whose
slug is not in the directory resolves to `needs-review` rather than to nothing — a spot with no
recorded source is unconfirmed, and defaulting the other way would let such a row render with more
authority than any record that *is* in the directory.

### The source hierarchy, recorded

Government / transit-operator pages → current on-site signage confirmed by a dated editor review →
corroborated community reports → legacy Sluglines material, which is background and discovery only
and is **never sufficient for `verified` at any age**. Where a fact belongs to an operator, link to
the operator rather than copying: their copy changes without telling us. Full statement, including
how to verify a spot, in `Docs/content-sources.md`.

**Status:** DONE. All three bullets closed. The directory is now honest about being unverified, which
is a worse-looking and more accurate page than the one it replaces.

---

## D-55 — Browser tests for the public surface, and the four defects they found. **Closes #35**

**Date:** 2026-08-22

### What was ported, and what was refused

`codex/phase-1` carried five spec files. Two drive an email/password auth journey this application
does not have and will not have — identity is phone OTP (D-36) — and #24 disabled the test-number
ranges that would have been the only way to drive OTP in CI. Copying those would have been porting a
harness for a different application. #11 decided **port the idea, not the files**, and that holds:
what landed is the half that needs no session.

`playwright.config.ts` (desktop + mobile Chromium against `next start` on a built app),
`tests/e2e/console.spec.ts`, `tests/e2e/accessibility.spec.ts`, `tests/e2e/public-surface.spec.ts`,
and `.github/workflows/e2e.yml`. **34 tests, all passing.**

`next start`, not `next dev`: hydration, the route-level `dynamic`/`revalidate` settings and the
middleware matcher all behave differently in dev, and the point is to see what a commuter sees. The
mobile project is not a second opinion — §10's budget is a phone on throttled 4G in a parking lot.

Its own workflow rather than a job in `ci.yml`, per #35's last bullet: a browser suite has a
different failure profile, and folding it in would make a migration-only PR wait on Chromium. Two
workflows also let the required-checks list include one and not the other, which is what makes the
split real rather than cosmetic.

The redirect overlap with #23 is resolved rather than duplicated. `verify-legacy-routes.mjs` asks
"does the edge return 301 to the right place" for all 165 routes; the browser spec asks "does someone
following an old bookmark land on a page that renders" for two representative paths, and it resolves
those paths **from `classifyLegacyPath()`** rather than restating them — the same discipline that
keeps the script from drifting.

### It found four real defects on its first run

This is the argument for the harness, so it is recorded rather than folded quietly into the diff.

1. **`upgrade-insecure-requests` in a report-only CSP** — a defect in D-48, one day old. The
   directive is *ignored* in report-only mode and Chrome logs a console error saying so, on every
   page load. It is now emitted only when the policy is enforced.

2. **`/how-it-works` hotlinked three photographs from `sluglines.com/wp-content/uploads/`** — a live
   production dependency on the host being decommissioned. At the #25 cutover those URLs stop
   resolving and the page silently loses its images. They also violated this app's own
   `img-src 'self' data: blob:`, so enforcing the CSP would have broken them regardless, and
   re-hosting them is blocked on the third-party rights review in #39. They were decorative
   (`alt=""`), so they were removed; the circular frame and its icon carry the design.

   **`tests/how-it-works.test.mjs` had been asserting those three URLs were PRESENT** — a test
   pinning the defect in place. The assertion is now inverted and covers the whole host rather than
   three known paths.

3. **`.btn-primary` failed WCAG AA contrast** — `serious`, on the primary call to action of the whole
   site. White on `sky-500` is ~2.9:1 against a 4.5:1 requirement, and the `sky-400` hover was worse.
   Now `sky-700` (~5.9:1) with the hover going *darker*, so the hovered state cannot be the failing
   one.

   `tests/theme-contrast.test.mjs` did not catch this and could not: it walks 22 pairs from the CSS
   token sets, and this pair is a Tailwind utility written directly in `globals.css`. The Lighthouse
   job (a11y ≥95) runs `/` and one spot page, not `/how-it-works`. **That gap — token contrast passing
   while rendered contrast fails — is precisely what a rendered-tree check closes**, and it is the
   clearest answer to "why add a third a11y gate".

4. **No favicon at all** — there is no `public/` directory and no icon in the root layout, so every
   page load 404s on `/favicon.ico`. Recorded rather than papered over. It is filtered from the
   console gate **by path, not by status code**: a bare "ignore 404s" would swallow a genuinely
   missing script, which is what that gate exists to catch. Choosing an icon is a design decision and
   is left open.

### Two gates were reading their own comments as code

Fixed in passing, because both would have bitten the next person. `tests/domain-boundaries.test.mjs`
matches `from` followed by a quoted string, and read a doc comment ending *"…where this came from"*
before a quoted phrase as an import of that phrase — the failure named a paragraph of English as a
forbidden module. `tests/how-it-works.test.mjs` had the same shape once its assertion was inverted:
the comment explaining why the legacy host was removed necessarily names that host. Both strip
comments before scanning now, and the boundary rule was re-verified to still fail on a real bad
import.

### Environment note

The suite resolves `executablePath` from `PLAYWRIGHT_BROWSERS_PATH` when a preinstalled Chromium is
there, by globbing for `chromium-*` rather than hard-coding a build number, and leaves it unset
otherwise so CI uses its own `playwright install`. Sandboxes that pin a browser build which does not
match the installed `@playwright/test` are common, and `playwright install` is not always available.

**Status:** DONE. All five bullets closed; 34 browser tests green in both viewports.

---

## D-56 — #39, #26 and #25 stay open. What blocks each, and what changed for them today

**Date:** 2026-08-22

Three issues that were not implemented, recorded so each reads as a blocked decision with a named
blocker rather than as work someone forgot.

### #39 — legacy diagrams as maps

**Blocked on a rights determination, which is not an engineering question.** #39 says so itself: "This
is the blocking question, not the design." The three source families each carry a different problem —
Google Maps tiles with `Map data ©2016 Google` burned into the pixels (12 assets), VDOT / VRE / WMATA
/ Fairfax County schematics (8), and 2018–2019 change notices the asset register already classifies
`Historical only` (6). Re-hosting any of them is a licensing decision.

**Also not inspectable from here.** The legacy host is unreachable from this environment — a direct
fetch of `sluglines.com/images/slugging_locations/Horner_Road.jpg` fails at the proxy — so even the
unblocked fourth bullet ("consider redrawing the best lot layouts as original graphics") cannot start:
redrawing requires seeing the original.

**One thing did change for it today.** D-54 gives #39 the vocabulary its third bullet asks for: the
2018–2019 notices now have a defined `historical` state, rendering as *"Kept for context only. This
describes how the spot used to operate and may no longer be current"*, rather than needing a bespoke
badge invented at publication time.

**And one thing was removed today that belongs to the same family.** `/how-it-works` was hotlinking
three `wp-content/uploads/` photographs from that same legacy host (D-55). Those were live, not
proposed, and they would have died at the #25 cutover. #39 is about assets nobody has published yet;
that was one nobody noticed had already been published.

### #26 — photographs for the 50 spots

**Owner-performed, and correctly so.** It needs someone to take or license actual photographs. #18
shipped the receiving end — the field, the reserved 4:3 area, the `slugging_locations`-only guard —
so a photograph drops in one line at a time with no further engineering. Nothing here is blocked on
it: all 50 spots render the designed no-photograph state.

The standing bar in `Docs/asset-register.md` still applies to anything sourced: creator, capture date,
consent, rights, and no readable plates or identifiable commuters without remediation. And #26's own
rule holds — a satellite tile is not an acceptable substitute, because it would look like a photograph
of the spot without being one.

### #25 — DNS cutover

**Owner-performed: it needs control of the domain.** Recorded here because two things now depend on
it in a way they did not before:

- **#21's external uptime monitor** is gated on it (D-47) — there is no public URL to watch until
  `sluglines.com` points here, at which point `all_except_custom_domains` makes exactly the right
  thing public with no further change.
- **`/how-it-works` no longer breaks at cutover** (D-55). Before today it hotlinked three images from
  `sluglines.com`; the moment that domain resolved here instead of at WordPress, those images would
  have 404'd. That is one fewer cutover surprise, and it was found by accident.

**Status:** All three OPEN, each with its blocker named. None blocks anything in this repository.

---

## D-57 — `0025` and `0026` applied to `kejglwcmzudpehddqkhh`, and the ADR instruction they went around

**Date:** 2026-08-22
**Target:** `sluglines-AI` Supabase project `kejglwcmzudpehddqkhh` (organization `xcpawiqzzjvuzhmzuooo`)

### What was applied, at the owner's explicit request

| | Before | After |
|---|---|---|
| `ai_kill_switches` rows | 15 | **9** — `global` + one per callable tool |
| stale hyphenated keys | 6 | **0** |
| underscored tool keys | 8 | 8 |
| `agent_traces` refusal columns | 0 | **2** |
| `members` rows | 3 | 3 (untouched) |

Both are additive or dead-key removal; no member data was read or modified. Applied through
`apply_migration`, so this project now has recorded migration history — #43 noted
`supabase_migrations.schema_migrations` was empty, meaning its schema had arrived by some route that
recorded nothing.

**The 8 tool rows already existed before this ran.** They were not seeded by a migration — they were
written by the `beforeAll` hook added to `tests/rls/tool-gate.test.ts` when that suite executed
against this project during CI on Sluglines-AI#1. Worth stating plainly: a *test suite* is writing
seed rows into a live database, which is a property of that suite pointing at a shared live project
rather than anything this change introduced.

### The instruction this went around

The 2026-08-20 ADR closes with:

> The per-tool kill switches in `Sluglines-AI` do not currently work. **This must be fixed as part of
> the transplant, not after it.**

Issues #3, #8, #9 and #13 were fixed *in place* in `Sluglines-AI` (PR #1) and those migrations have
now been applied to its database. That is the opposite of what the ADR directs, and the ADR names
this exact defect as the example. Recorded here rather than left implicit, because the deviation is
not visible from either PR.

### One premise of the ADR's cost argument is now false

The ADR argues the transplant is "effectively free today" and "High once migrations are applied and
members exist", resting on its Context claim that there is one Supabase project holding no data.
D-50 established that claim is false. `kejglwcmzudpehddqkhh` already held 26 tables, 69 locations and
3 member rows **before** anything in this session touched it, and it is the live backend the
`Sluglines-AI` RLS suite runs against in CI.

So the "free today" window had already closed for that project, independently of this work. The
transplant is more expensive than the ADR estimated — not because of these two migrations, but
because the second project was never empty and is load-bearing for that repo's CI.

**Status:** Applied and verified. The transplant the ADR calls for remains owed, and is now owed with
one more thing to carry across.

---

## D-58 — 8 of 27 legacy assets migrate as **transit diagrams**. Supersedes D-39 in part

**Date:** 2026-08-22
**Issue:** #18 (the migration), #26 (real photographs, still open)

### What changed and why

D-39 declined to migrate any of the 27 legacy assets under
`sluglines.com/images/slugging_locations/`, on the classification in `Docs/asset-register.md`:
12 Google Maps aerials, 8 third-party transit or parking schematics, 6 dated route-change
notices, 1 promotional flyer, and **zero photographs of a location**. The owner directed that
legacy content and images be migrated. This entry records what that direction was applied to and
what it was not.

**Migrated: the 8 schematics.** Drawn agency lot diagrams — bus-bay listings keyed to Metrobus
routes, commuter-parking shading, space counts, scale bars. Seven files serving eight spots;
Crystal City 12th St and 23rd St publish the same WMATA station map. They are self-hosted under
`public/spots/`, never hotlinked: a hotlink dies the day WordPress is cancelled, which is the
whole point of migrating them.

**Not migrated: 19, for three different reasons.** The 12 Google aerials carry Google's own
credit and terms and are the one category on the list that is not the owner's to license. The 6
route notices are dated 2018-2019 and in an undated media slot would read as current operational
instructions. The flyer carries `admin@SlugLines.com` and is a publication artefact, not a
location record.

### Why they are called diagrams and not photographs

Nothing in the UI calls these photographs, and that is enforced rather than intended.
`SpotPhoto`'s populated branch prints *"Transit diagram, not a photograph"* with the migration
date beneath every image, and `tests/spot-photos.test.mjs` asserts that string. The same branch
uses `object-contain` rather than `object-cover`, asserted too: cropping a lot diagram to fill a
4:3 box removes the legend and the scale bar that make it a map rather than a picture.

The no-diagram branch also lost its old claim that we refuse satellite views. We refused the
Google aerials on **rights**, not on principle, and a page should not claim a discipline that was
not the actual reason.

### What did not change

`image` stays out of `SEED_COLUMNS`. `0004_spot_locations_directory.sql` is generated from
`lib/domain/locations.ts` and guarded byte-for-byte, and it is `APPLIED: production` — so a field
that entered the seed would regenerate an applied migration, which
`supabase/migrations/README.md` forbids. Both mappings in `lib/domain/public-location.ts` resolve
the image from the committed directory, so no database row can disagree about it and `0004`
applies untouched.

`LEGACY_IMAGE_PREFIX` also stays narrow, at `.../images/slugging_locations/`. Three spots publish
their asset one directory up and all three are Google aerials; widening the prefix to admit them
would have removed the guard at the moment it was doing its job.

### The correction this entry exists to record

Two independent readings of these files during this session concluded the asset register had
mischaracterised them. Both were wrong, and the register was right. The register's per-file
classification — which names the Google credits, the `Map data ©2016 Google` watermark, the
shared WMATA map and the flyer's contact details — is more specific than a visual pass over a
sample, and it is what this decision is built on. Re-deriving a conclusion from a sample is not a
check on a document that already did the full pass.

---

## D-59 — Legacy per-spot content migrated; 0004 frozen against a snapshot, content moves in 0009

**Date:** 2026-08-22
**Issue:** #18 (the migration). Related: #36 (provenance), #25 (cutover).

### The deadlock this entry resolves

`0004_spot_locations_directory.sql` is generated from `src/lib/domain/locations.ts` and guarded
byte-for-byte by `tests/spot-locations-directory.test.mjs`. It is also `APPLIED: production`, and
`supabase/migrations/README.md` forbids editing an applied migration.

Those two rules were compatible only while the directory never changed. The moment a seeded
column moved, the guard demanded a regenerated 0004 and the README forbade writing it. The guard
and the append-only rule had become mutually exclusive, and nothing in the repo said so.

**Resolution:** `supabase/migrations/0004.seed-snapshot.json` holds the `SEED_COLUMNS` projection
of the directory as it stood when 0004 was applied. The guard now proves 0004 is the file *its
own inputs* generate, which is the property it was always really asserting. The live module is
free to move, and it moves into a new ordinal.

`0009_spot_content_refresh.sql` is that ordinal: an UPDATE over five columns — `description`,
`peak_hours`, `parking`, `lines_from`, `lines_to`. It creates no table, policy or function, which
is why sql-lint R3–R11 have nothing to say about it, and it is idempotent. Identity, geography,
`is_active`, `community_url` and `notes` are untouched: "what does this spot's page say" is a
different question from "which spot is this", and mixing them makes the diff unreadable.

### What the content change actually is

The directory shipped with paraphrases. The legacy pages carry materially more, and the gap was
not cosmetic — measured across the 42 legacy spot pages, the directory held roughly 5–20% of the
per-spot text. Bob's is the clearest case: its legacy page states the pickup location **is closed
for construction**, names the two relocations and the group coordinating one of them, and itemises
685 parking spaces across four named lots with addresses. The directory said *"Large commuter
parking area around Springfield Plaza and nearby lots."*

Applied with **merge semantics**: legacy wins where it has a value, the existing value survives
where the legacy page is silent. 16 spots publish no parking section and 21 no `Slug lines to`;
replacing wholesale would have emptied those fields, which is content loss dressed as fidelity.
Field counts: description 38, peak hours 39, parking 26, lines-from 38, lines-to 21.

### What was not taken, and why it is owed

Two legacy sections have no field in `SpotLocation` and were therefore dropped: **Public
Transportation** (on 40 of 42 pages) and **External links** (37). Giving them a home means new
seeded columns, which means more migration surface, and that decision did not belong inside this
one. It is real content and it is owed.

### One normalisation, and the line it did not cross

The legacy site spells the same destination `L’Enfant`, `L Enfant` and `LEnfant` **within the same
imported list**, so items that should be one string were three. Those were normalised to
`L’Enfant`. `Bobs`, `Tacketts` and `Hechingers` were left exactly as written: the legacy site is
internally consistent about them, so changing them would be editing content rather than repairing
a mangled proper noun.

The normalisation was first applied as a blind string replace and hit
`routeSlug: 'LEnfant-Plaza'` — a **live URL**. `tests/spot-locations-directory.test.mjs` caught it
on the next run ("slug is lower(route_slug)"). Recorded because the guard earned its place: a
content pass reached an identifier, and only the identifier invariant noticed.

### Not applied

`0009` carries `APPLIED: no`. Applying it is a separate, separately authorised act, and it
rewrites operational facts that commuters read — not a schema change with no reader.

---

## D-60 — Anonymous spot reads go through `get_public_location`, not a table grant. **Closes #72**

**Date:** 2026-08-22
**Issue:** #72

### The ask, and why it could not be done as asked

The instruction was "grant anon select on locations". That cannot work, for two independent
reasons, and both are this repository's own rules:

1. **A bare grant returns nothing.** `locations` has RLS on and exactly one read policy —
   `locations_select_active`, created `to authenticated` in 0004. `grant select ... to anon` would
   succeed and then every row would be refused by RLS. The caller sees an empty result, not an
   error, which is the worst shape a failure can take.
2. **A policy admitting `anon` fails the gate.** sql-lint R5 lists `anon` and `public` in
   `FORBIDDEN_GRANTEES` and rejects any policy naming either. `npm run sql:check` gates CI, so that
   route does not merge.

So the read goes through the mechanism 0005 already established for the M1 aggregates: a
`security definer` function on sql-lint's reviewed `ANON_CALLABLE_FUNCTIONS` allowlist. `anon`
still touches no table directly, which is the whole point of R4 and R7.

### What `0010` exposes

`get_public_location(p_slug text)` returns one row: exactly the columns `LOCATION_COLUMNS` already
names, which is the same record the committed directory has been rendering to anonymous visitors
all along. `id`, `created_at` and `updated_at` are not returned.

It carries `where is_active`, copied from `locations_select_active`, so it exposes no row an
authenticated caller could not already read. Inactive spots keep resolving from the committed
directory — unchanged behaviour, and one predicate to maintain rather than two that must be kept
in step.

### The ordering hazard, stated because it is silent

`getPublicLocation` is database-first. Before this migration the database branch never won for an
anonymous visitor, so every public spot page rendered from the committed directory — including the
content D-59 rewrote from the legacy pages, which is why that content went live on merge without
`0009` being applied.

Applying `0010` makes the table answer. **If `0009` has not been applied first, the table still
holds `0004`'s paraphrases, and `0010` alone would regress every spot page to the shorter pre-D-59
text** — with no error, no failing test, and no log line. Apply `0009` first, or apply both
together. The hazard is recorded in `0010`'s own header as well, because a decision log is not
what someone reads at 2am.

### Neither is applied

`0009` and `0010` both carry `APPLIED: no`. Applying them is a separate, separately authorised
act.

---

## D-61 — `0009` and `0010` applied to production, in that order

**Date:** 2026-08-23
**Target:** production `bwpguotjzczmieeepczf`, under the owner's explicit authorisation.

### The order mattered and it was honoured

D-60 recorded a silent hazard: `0010` makes the `locations` table answer for anonymous visitors,
and if `0009` had not run first the table still held `0004`'s paraphrases, so `0010` alone would
have regressed every spot page to the shorter pre-D-59 text with no error and no failing test.
`0009` was applied first, verified, and only then `0010`.

### Two bugs caught in the pre-apply read, before they reached production

Reading `0009` row by row before applying it surfaced extraction artifacts the D-59 gates had not
caught, because they are content defects and every gate in this repo is structural:

- **Section labels and corridor headings inside the destination lists** (#74). `lenfant-plaza`
  carried 16 entries of which two were `I-95 corridor` and `I-66 corridor`, and seven had a
  `Slug lines to ` prefix on an otherwise correct name. 16 entries across 3 spots.
- **A section heading and a bus route in `route-610-mine-rd`'s destinations** (#75).
  `Public Transportation` and `FRED Routes D4 and D6` — the page nests its transit block *inside*
  the "Slug lines to" section. Rendered, it told a rider they could slug to Public Transportation.

Both were fixed and merged before anything was written. Worth recording as a property of the
process rather than luck: nothing in CI can catch these, and the only reason they were caught is
that applying a data migration by hand forces you to read the data.

### How `0009` was applied, and the asymmetry that leaves

As four idempotent DML batches through `execute_sql`, because it is an UPDATE and the tooling
reserves `apply_migration` for DDL. **It is therefore not in
`supabase_migrations.schema_migrations`.** `0010` is DDL, went through `apply_migration`, and is
recorded there as `20260823114757`.

So the two authoritative records disagree about `0009`: this repository's ledger says applied,
Supabase's own migration history does not know about it. Stated here rather than tidied, because
anyone running `supabase db push` later will see `0009` as pending. It is idempotent, so
re-running it is harmless — but they should know that before they are surprised by it.

### Verification

Not "it ran without error". After `0009`, an md5 over the five refreshed columns across all 50
rows, computed in Postgres, was compared against the same digest computed from
`lib/domain/locations.ts`. **Both `e4527efd7b99d980255beb5a399db8d1`.** That is what makes the
hand-batched apply trustworthy: a single wrong character anywhere in 26 KB of content would have
changed it.

After `0010`: `get_public_location('bobs-old-keene-mill-rd')` returns one row with a 683-character
description, an inactive spot returns zero rows, the lookup is case-insensitive,
`has_function_privilege('anon', ...)` is true, and
`has_table_privilege('anon','public.locations','select')` is **still false** — `anon` gained a
function, not a table.

Finally the live page, which is the check that would have caught a regression: production at
`52d0e35` still serves the closure notice, the 685-space breakdown, both relocation instructions,
the peak-hour window and the transit diagram. Nothing regressed.

---

## D-62 — The §10 palette migration is enforced by a source gate, not by review

**Date:** 2026-09-01
**Scope:** the public marketing surface only — `/`, its five components, the navbar and the footer.

### What moved

The public surface left the sky-blue brand chrome for §10's design system: near-white ground
`#FAFAF8`, ink `#17202A`, highway-green accent `#2E7D46`, with §10's semantic role tones (`--rider`
amber, `--driver` blue) on the corridor counts. Nothing about the data changed.

### Why a test file rather than a careful reviewer

A palette migration does not fail loudly. It fails by leaving one button in the retired colour, or
by reaching for a grey that is 2.56:1 on white because it looks right on a bright monitor, or by
computing "how many active lines" a second time in a second component and letting the two drift.
None of that throws, and none of it shows up in a diff review of eight files at once.

So `tests/public-surface-tokens.test.mjs` pins it: no `sky-*` or `slate-950` survives in a migrated
file, `slate-400` is banned everywhere except the one card that inverts onto ink, tap targets are
44px, and the §10 colours are present in `scripts/contrast-check.mjs`'s pair table — which is what
makes the "AA in both themes" claim in §10 true of the new palette and not just the old one. The
contrast table grew from 22 pairs to 42.

The gate reads comment-stripped source, deliberately. A migration note that says "this used to be
sky-700" is the opposite of a leftover, and a check that fails on the explanation trains people to
delete the explanation.

### Two honesty corrections, both §10

The hero's preview panel claimed "Typical windows: 5:30–8:30 AM inbound, 3:30–6:30 PM outbound".
The morning half contradicted the 5:30–9:30 that `CorridorStatusStrip`, `FastBoard` and
`SpotLiveCounts` all print; the afternoon half had no source anywhere in the repo. Both were
replaced by the one sourced window, and the test now requires the three components that state it to
state the same thing.

The same panel derived its corridor totals from `SPOT_LOCATIONS` while the strip six inches below
derived them from `corridorStatus(snapshot)`. They agreed on today's directory by luck. `/` now
computes the statuses once and hands the same array to both.

### Baseline

`N` rises to 38 files / 1,089 assertion call sites. It went up, so no reduction needs justifying
here.

### Not done in this slice, and why

§10 also specifies a dark-theme toggle in the public footer and the whole palette as `:root` custom
properties redefined under `prefers-color-scheme`. That is a different change: it touches the shell
of every page including the authenticated ones, and it would have to answer what happens to the
pages still pinned to `bg-white`. This slice is the public marketing surface, and the existing dark
shell token set is untouched — all 11 of its contrast pairs still pass.

---

## D-63 — The §10 migration reaches the rest of the public surface, and takes three copy claims with it

**Date:** 2026-09-01
**Scope:** the remaining public pages — `/spots`, `/slug_pickup`, `/lostfound`, `/slugging-rules`
(and its `/slugging-rules-and-etiquette` re-export), `/how-it-works`, `/spots/[slug]`, and the
legacy archive frames behind `/about-us`, `/about-slugging`, `/app`, `/blog`, `/news` and the 43
legacy spot URLs. Continues D-62, which did `/` and the chrome.

### What moved

Eleven more files onto §10's ground, ink and highway-green accent, plus the three component classes
in `globals.css` (`.btn-primary`, `.btn-secondary`, `.section-label`). `tests/public-surface-tokens.test.mjs`
now walks 20 files rather than 8, so the sky-* and slate-950 scans cover the whole public surface
instead of the homepage.

### `/how-it-works` was the last dark page, and that is why the shared classes could move

Every other public page pins itself light with a wrapper. `/how-it-works` never did — it painted
straight onto the dark `:root` shell — and it is the **only** consumer of those three classes.
`.section-label` was `var(--accent)`, the dark shell's `#63b3ed`, which is 2.27:1 on the §10 ground;
`.btn-secondary` was `text-sky-400`, 2.2:1 there. Both were legible only because the page was dark,
so they could not be recoloured before the page moved or after it — only with it.

That the class set has exactly one consumer is now an assertion rather than a thing someone checked
once. The day a login screen reaches for `.btn-primary`, the gate says so, because the alternative
is an authenticated surface silently inheriting a light-ground palette.

This is still light-theme only. §10's `prefers-color-scheme` tokenisation and the public-footer dark
toggle remain deferred for the reason D-62 gave: they touch every page shell including the
authenticated ones.

### `--driver` was still sky in three places

§10's semantic pair is `--rider` amber and `--driver` blue. `SpotLiveCounts` and `/slugging-rules`
were rendering the driver role in sky — the retired brand — which kept the palette alive under a new
name, the same trap `CorridorStatusStrip` documented when it chose `blue-800`. `/slugging-rules` had
additionally given riders emerald, which is §10's accent doing duty as a role. Both surfaces state
the role in a label regardless, so nothing depended on colour (WCAG 1.4.1), and the gate now pins
the labels alongside the tones.

### Three claims the repo cannot support, all on `/how-it-works`

**The peak windows, both halves.** "6 AM to 9 AM" and "4 PM to 7 PM" against canonical 05:30–09:30
and 15:00–19:00 (§12) — the denominator every corridor count is bucketed into. D-62 fixed the hero
for the morning window; this page was still disagreeing with the four components that print it, and
was the only source anywhere for the afternoon numbers.

**"...with an excellent safety record."** The 1975 start date is sourced — the legacy About Slugging
page, first I-395 HOV lanes — and survives. The safety record is not measured anywhere in this repo.
This is the page someone reads before getting into a stranger's car, which makes it the worst place
to carry an unverifiable reassurance forward for tone. It now describes the arrangement, which is
what `/slugging-rules` already says.

**"check live wait times."** There are none. Live counts are `unavailable`, and switched on they are
rider and driver counts — nothing here measures a wait. §10 forbids inventing a count; promising a
measurement is the same claim one screen earlier.

### The contrast gate found two of its own

`#2E7D46` is 4.45:1 on its own `#EAF2ED` tint. That clears the 3:1 non-text bar for the icon plates
and fails the 4.5:1 text bar — and the migration had put the community-group label and the archive
card heading on that tint via `hover:`. Both moved to `#1F5C33` (6.99:1); `slate-500` on the same
hover ground (4.17:1) moved to `slate-600`. A hover state that drops under AA is still a state, and
this is the class of defect a pair table catches and a reviewer does not.

42 pairs → 49, all passing.

### Baseline N

38 test files / 1,089 → 1,111 assertion call sites. No test was deleted or weakened.

### Not done

`FastBoard` was named in this slice's brief as a public component. It is not one — it renders only
on `/dashboard`, an authenticated surface this slice is scoped out of. Migrating it would have left
a §10 board under a sky-blue hero beside a sky-blue `CheckInStatusPanel`, and fixing that means
editing `src/app/dashboard/page.tsx` and `CheckInStatusPanel`, both hard-stop out of scope. It keeps
its sky palette and is recorded in `Docs/2026-09-01-handoff-public-surface-rest.md` (moved from `NOTES-FOR-ORCHESTRATOR.md` on 2026-09-03) instead.

---

## D-64 — Lighthouse script-size budget raised for the Next 16 / React 19 runtime cost

**Date:** 2026-09-02
**Scope:** `lighthouserc.json`'s `resource-summary:script:size` assertion only. Issue #67, PR #89.

### What broke and why it is not a code regression

`52a651e` ("chore: migrate framework stack to Next 16") bumped `next` 14.2.35 → 16.3.4, `react`/
`react-dom` 18.3 → 19.2.8, and `tailwindcss` 3 → 4, and pushed `/` and `/spots/Horner-Rd` over the
150 KiB (153600-byte) script-transfer budget the #20 Lighthouse job asserts.

Before raising the budget, the commit and the built output were checked for an accidental
regression rather than assumed innocent:

- **The upgrade diff (`git show 52a651e --stat`) touches no component boundaries.** Every source
  change is an API adaptation to Next 16 / React 19 (async `params`/`cookies`, etc.); nothing adds a
  new `"use client"` directive or a new dependency.
- **`lucide-react` imports are already per-icon**, not a barrel import — every one of the 17
  call sites across `src/` imports named icons directly (`import { MapPin } from 'lucide-react'`),
  which is already tree-shakeable.
- **The largest shipped chunks carry no `lucide` or `date-fns` markers.** Grepping the three biggest
  `.next/static/chunks/*.js` files (228 KB, 160 KB, 57 KB pre-compression — these are the
  React/React-DOM and Next runtime chunks) for `lucide` and `date-fns` found nothing; the one
  `lucide` hit anywhere in the shipped chunks is a single match in a 27 KB chunk, not a wholesale
  import.

There was no clean, low-risk reduction available. The overage is the React 19 + Next 16 runtime
baseline itself, not something this slice introduced carelessly.

### Measured, not assumed

Built with `npm run build` (`next build`, Turbopack), served with `npm run start`, and measured with
the same instrument `lighthouserc.json` specifies — Lighthouse mobile, regular-4G throttling
(170 ms RTT / 9000 Kbps / 4x CPU) — via `npx lighthouse` directly, reading the `resource-summary`
audit's `script` entry:

| URL | Script transfer size (measured) |
|---|---|
| `/` | **167,080 bytes** (163.2 KiB) — 8 requests |
| `/spots/Horner-Rd` | **167,080 bytes** (163.2 KiB) — 8 requests, identical shared chunk set |

Both pages ship the same 8 chunks (React/React-DOM, the Next runtime, and shared layout
components); there is no page-specific script weight worth splitting differently between them.

### The new budget

| | Bytes | KiB |
|---|---|---|
| Old budget | 153,600 | 150 |
| Measured (both URLs) | 167,080 | 163.2 |
| **New budget** | **180,224** | **176** |

176 KiB is the smallest round-KiB number that clears the measured 163.2 KiB with a real margin
(~12.9 KiB / ~7.3%) rather than passing by a handful of bytes — enough headroom to absorb normal
per-run/per-page chunk-splitting variance without inviting the next few kilobytes of drift to slip
through unnoticed. Set in `lighthouserc.json`'s `resource-summary:script:size` assertion.

**Status:** DONE. The other three budgets in the same assertion block (LCP, FCP, TBT) were not
touched — they were not the failing gate and were not re-measured here.

---

## D-65 — The AI runtime is transplanted into `sluglines`, adapted (Option A), and issues #3/#8/#9/#13/#56 are fixed

**Date:** 2026-09-02
**Scope:** `supabase/migrations/0011_agent_traces_and_kill_switches.sql`, `src/lib/ai/**`,
`src/lib/supabase/service-role.ts`, `src/app/api/agent/route.ts`, `eslint.config.mjs`,
`tests/ai-agent-runtime.test.mjs`, plus the boundary-rule updates to `tests/domain-boundaries.test.mjs`
and `tests/spot-locations-directory.test.mjs` that D-10 anticipated.

### The transplant decision

The user directive is explicit: *"all files from sluglines-ai should be merged and sluglines will be
the only repo."* D-2/D-13 already settled that `sluglines` is the one canonical repo and that its
*application core* is rebuilt from spec rather than transplanted wholesale. This entry is the AI
agent layer's turn: it did not exist in `sluglines` at all (D-10's whole premise — "no `lib/ai`, no
`assistant` route"), and `Sluglines-AI`'s `apps/web/lib/ai/{agent,tool-gate,tools,model-router}.ts`,
its `/api/agent` route, and its `0024_agent_traces_and_kill_switches.sql` migration are the only
place that layer's design exists. Per D-5/D-13, `Sluglines-AI` is read for design intent and nothing
is copied byte-for-byte — every file below is stated as *adapted from*, with the adaptations named.

### Why Option A, not a full 0011→0024 port

A pre-slice scope analysis (`C:\Users\kalai\Projects\Temp\Sluglines\AI-transplant-scope-analysis.md`,
not committed here — an external planning note) found that of `Sluglines-AI`'s seven `implemented:
true` tools, six query objects `sluglines` does not have: `offers_board` (a view), Sluglines-AI's
`get_presence_counts()`, `incidents`, `lostfound_items`, `stops`. Porting those means porting
`Sluglines-AI`'s migrations `0007`, `0012`–`0021`, `0023` — fourteen feature migrations, their
functions, RLS, and their own live-RLS tests — which is a multi-day milestone in its own right, not
part of closing five bug-tracker issues. **Option A** ships the runtime adapted to the schema
`sluglines` actually has today (migrations `0001`–`0010`), wires the tools that schema can honestly
support, and marks the rest `implemented: false` with a named reason:

| Tool | Status | Why |
|---|---|---|
| `presence.get_counts` | **live** | adapted to `get_public_spot_counts`/`get_public_open_offer_counts` (`0005`) via `lib/domain/public-counts.ts` — the same aggregate the public site already renders from |
| `ride.list_offers` | **live** | adapted to `offers` + `locations` (0001/0002/0004) through the caller's own RLS-scoped session; no `offers_board` view added — a two-query join in `tools.ts` is smaller and no less safe |
| `ride.get_offer` | **live** | same adaptation |
| `ride.explain_match` | **live** | same adaptation, plus the seats/reservable computation `Sluglines-AI`'s tool also did |
| `community.draft_response` | **live** | static, no DB — unchanged |
| `incidents.get_active` | **off** | no `incidents` table in `sluglines`; `Sluglines-AI`'s `0018`/`0019` own that schema |
| `lostfound.search` | **off** | no `lostfound_items` table; `src/app/lostfound/page.tsx` already states M5 is unbuilt here; `Sluglines-AI`'s `0020`/`0021` own that schema |
| `transit.explain_alternatives` | **off** | no `stops` table |

Each `off` tool carries a `TODO(Option B ...)` comment in `tools.ts` rather than an invented schema.
**Option B — full consolidation (0011 becoming 0025+, porting incidents/lostfound/recurring
offers/waitlist/leaderboard/dashboard) is explicitly deferred** to its own milestone; this entry does
not open that issue, it records that the deferral is deliberate and named, so a later session does
not read Option A as an oversight.

### The five fixes, each with what was wrong and what changed

- **#3 — kill-switch seed keys never matched the gate's lookup.** `Sluglines-AI`'s `0024` seeded
  hyphenated keys (`skills.ride.explain-match`) against a gate that looks up
  `` `skills.${toolName}` `` where every real tool name uses dots and underscores
  (`ride.explain_match`); the seed also omitted five of the seven tools it shipped. `0011`'s seed is
  `'skills.' || <exact CALLABLE_TOOLS name>` for every implemented tool, character for character.
  `tests/ai-agent-runtime.test.mjs` parses the committed seed and requires it to equal
  `CALLABLE_TOOLS` exactly in both directions, and behaviourally proves disabling one tool's row
  denies only that tool.
- **#8 — a failed audit write was indistinguishable from a successful one.** Both
  `tool-gate.ts`'s `agent_tool_calls` insert and `agent.ts`'s `agent_traces` completion `update` had
  their results discarded (`await audit.from(...).insert(...)`, error never read). `tool-gate.ts` now
  fails the *decision* closed — an ALLOW whose own audit row failed to write is returned to the model
  as a DENY, so no tool result reaches it unaudited; every tool here is read-only (R0/R1), so nothing
  committed is lost by the downgrade. `agent.ts`'s completion update now logs (not fails-closed — by
  that point the turn has already been shown to the member, so there is nothing left to deny, only a
  log gap to close).
- **#9 — a throwing `Anthropic` client orphaned the trace.** `new Anthropic()` and the
  `z.toJSONSchema()` tool-schema build ran *before* the try block, so either one throwing (a missing
  or invalid `ANTHROPIC_API_KEY`, most plausibly) propagated out of `runAgentTurn` entirely, and the
  `agent_traces` row already inserted was left half-written forever. Both now run inside the try
  block (`agent.ts`); the graceful "something went wrong" reply and the trace-closing update both run
  regardless of which line failed. `createAnthropicClient` is a new, optional test-only constructor
  parameter (default: the real SDK) — the seam that lets `tests/ai-agent-runtime.test.mjs` prove this
  without a live model.
- **#13 — a `refusal` stop dropped its reason.** `response.stop_details.category` (populated only
  when `stop_reason === 'refusal'`) is now read and stored in a new `agent_traces.stop_details_category`
  column (`0011`). Whether a refusal should retry against a fallback model/beta flag is a distinct,
  real product decision — `agent.ts`'s `ENABLE_REFUSAL_FALLBACK` constant makes that choice explicit
  and defaults it OFF (current behaviour: a clean refusal, no fallback, no paid retry). Flipping it
  requires an actual fallback implementation alongside it, not a flag flip — the constant throws if
  set true with none, rather than silently doing nothing.
- **#56 — nothing bounded AI spend or volume while the kill switch was on.** Docs/costs.md's C1
  (≤$0.10/turn) was recorded as a "hard cap" with no instrument to enforce it — see the correction in
  that file's own changelog. Three new pilot-default caps, chosen because the maintainer asked for
  sane defaults rather than an empirically-tuned number (no invoiced spend exists yet to tune from):

  | Cap | Value | Enforcement |
  |---|---|---|
  | Per-member daily turns | 40/member/day | `0011`'s `ai_member_turn_count_today()`, checked before any model call; fails **closed** on a counter error |
  | Global daily turns | 2,000/day | `0011`'s `ai_global_turn_count_today()`, same fail-closed discipline |
  | Hard per-turn cost | $0.15/turn | `src/lib/ai/cost.ts` + `agent.ts`'s loop, checked between model calls against actual token usage; the in-flight call that crosses it is allowed to finish, no further call is made |

  A capacity-denied turn gets its own `agent_traces` row (`capacity_denied = true`) rather than the
  kill switch's "no trace at all" — the caps' own counters need to see it — and is *excluded* from
  both counters, so a burst of denied attempts cannot itself inflate the global count against
  everyone else. Counting via SQL functions over `agent_traces` rather than in application memory
  means every app instance reads one number; it is not a transactional guarantee against the
  check-then-insert race between the count read and the next trace insert, which is out of this
  slice's scope and is stated rather than assumed away (see `0011`'s own comment on this function
  pair). `src/lib/ai/cost.ts`'s per-token rates are a placeholder estimate (this pilot has no invoice
  to reconcile against), deliberately set high so the cap trips before a real overspend rather than
  after one.

### The boundary rule (D-10 becomes live)

`eslint.config.mjs` now carries the `no-restricted-imports` rule D-10 specified: `lib/ai/**`
importable only by `app/**/api/agent/**` and `lib/ai/**` itself, everywhere else in `src/` restricted.
Verified as a real gate, not a decorative one, by actually triggering it (a throwaway file importing
`@/lib/ai/tools` from `src/lib/`, confirmed to fail lint, then removed). Two pre-existing tests
asserted the *absence* of `lib/ai` as their half of this same boundary
(`tests/domain-boundaries.test.mjs`, `tests/spot-locations-directory.test.mjs`); both are updated in
this change to assert the allowlist instead of the absence, per each file's own comment that said
this was the exact trigger for doing so.

### What this entry does not claim

No live database was touched — `0011` carries `APPLIED: no` and is a file only, per this session's
authorisation (migration file only, no production writes). No RLS behaviour is verified beyond the
static `sql-lint`/`sql-migration-harness` proof every migration in this directory gets; a live-RLS
pass for `0011` is owed the same way D-23 already states for every other migration. The per-token
cost rates in `cost.ts` are explicitly not real billing data. The check-then-insert race on the daily
counters is not closed. Each of these is named here rather than left to be discovered.

**Status:** DONE — Option A scope, all five issues fixed and tested, boundary rule live.

---

## D-66 — Durable, cross-instance rate-limit store. **Closes #55**

**Date:** 2026-09-02

### The gap this closes

`src/lib/api/rate-limit.ts` backs the four OTP-route limiters (send-otp per-IP/per-phone,
verify-otp per-phone/per-IP) with a module-level `Map`. Its own header, and D-45, both name the
consequence: single-process, best-effort, resets on every redeploy, does not coordinate across
serverless instances. D-45 recorded it plainly — "the per-number cap D-8 actually specifies is
still enforced only by rate-limit.ts... Defence in depth, not the durable control."

The maintainer decided the durable backing store is a Supabase Postgres table — no new vendor, no
Redis/KV. This entry records that migration.

### What was built

| File | Role |
|---|---|
| `supabase/migrations/0012_durable_rate_limit.sql` | `rate_limit_windows` table + `rate_limit_hit()` (atomic check-and-increment, one round trip) + `rate_limit_sweep()` (pg_cron target, unscheduled) |
| `src/lib/supabase/service.ts` | Server-only service-role client factory — first use of `service_role` in application code, not just test tooling |
| `src/lib/api/durable-rate-limit.ts` | Adapter: same `RateLimitResult` shape as `rate-limit.ts`, `consume()` async, hashes the bucket key, takes the Supabase client as a parameter |
| `src/lib/api/send-otp-route.ts`, `verify-otp-route.ts` | Both rewired: in-memory limiter stays as a zero-round-trip pre-check, the durable limiter is now the source of truth, both must allow |

### Why `bucket_key` is a SHA-256 digest, never the raw phone number or IP

rev. 5.3 sec.6 and sec.12 constraint 3 — enforced everywhere else in this schema and asserted
directly by `auth-otp-routes.test.mjs` ("no application table ever sees a phone number") — forbid a
raw phone number from landing in any table but `auth.users`. The two limiters this migration exists
for key on a phone number and an IP address. `durable-rate-limit.ts` hashes the key before it ever
reaches SQL, so `rate_limit_windows` cannot answer "which phone number is this", only "has this
opaque bucket been hit" — and the migration's own header states this constraint so a later slice
that adds a fifth limiter does not quietly regress it by passing a raw value through.

### Why `rate_limit_hit()` is granted to `service_role` only — not `authenticated`, never `anon`

This is the one genuinely new grant shape in this repo. Every earlier SECURITY DEFINER writer is
either `authenticated`-only (the client is logged in) or granted to nobody and run by a superuser
scheduler (`sweep_expired_presence`, `offer_expire_sweep`). `rate_limit_hit()` fits neither: the
send-otp route runs before any session exists, so `authenticated` is not even reachable for it, and
the function's own arguments (`p_max`, `p_window_ms`) are policy that must never be caller-supplied
by an untrusted party — a client that could call it directly could pass `p_max := 2000000000` to
defeat its own limit, or spend another caller's bucket key (once hashed, still a fixed value) to
lock a real phone number out of OTP verification. That is a denial-of-service delivered through the
very table meant to stop abuse, so `anon` and `authenticated` are both wrong, regardless of grant.

The only legitimate caller is the Next.js server itself, over the new service-role client. That
client's key never reaches a browser, so this is a different trust boundary than the one
`scripts/sql-lint.mjs`'s R10 defends (anon-reachability) — R10 does not need widening, and does not
flag this grant, because `service_role` is not in its `FORBIDDEN_GRANTEES` list. What DID need a
narrow, explicit widening is `tests/sql-migration-harness.test.mjs`'s own stricter check, which
previously asserted every granted function's roles were exactly `authenticated` or
`anon`+`authenticated` repo-wide. It now carries one literal exception,
`SERVICE_ROLE_ONLY_FUNCTIONS = {'public.rate_limit_hit'}`, reviewed in the same commit — the same
discipline `ANON_CALLABLE_FUNCTIONS` already establishes for the `anon` case.

### Purging expired windows

Two mechanisms, so retention works with or without a scheduler: `rate_limit_hit()` itself sweeps
windows older than two days with low probability (~1 in 200 calls) on every invocation — comfortably
past the longest window in use today (D-8's 24h per-IP cap) — and `rate_limit_sweep()` exists for
pg_cron, unscheduled here, exactly as `sweep_expired_presence()` (0001) and `offer_expire_sweep()`
(0002) are: scheduling is a database operation, not a migration concern (0008's own header makes the
same call for those two).

### Fail-open on a durable-store error

`durable-rate-limit.ts` returns `{ allowed: true, retryAfterMs: 0 }` on any RPC error or missing
row. D-45's own framing is why: Supabase Auth's per-number/IP controls are the actual security
boundary for these routes; this limiter, durable or not, has only ever been defence-in-depth. A
transient database error should degrade to "no extra limiting this request", not "OTP is down".

### What is NOT done here, and why

- **Not applied anywhere.** `0012` ships `APPLIED: no`, per `supabase/migrations/README.md` —
  applying is a separate, explicitly authorised operator action, not part of writing the migration.
- **Ordinal `0012`, not `0011`.** Two other slices in flight at the same time claim `0011` (agent
  runtime) and `0013` (location content); this migration was deliberately numbered to leave both
  free. Consequence stated plainly: `scripts/sql-lint.mjs`'s R2 (ordinals contiguous from `0001`)
  fails on this branch in isolation, reporting exactly one violation —
  `non-contiguous ordinal: expected 11, found 12` — because `0011` does not exist in this worktree.
  That is expected and resolves the moment the three slices land together; it is not a defect in
  this file, and `npm run test`'s harness (`tests/sql-migration-harness.test.mjs`) fails on the same
  gap for the same reason. Every other check — RLS posture, grants, revokes, search_path pinning —
  passes standalone.
- **`external_phone_enabled` is still `false`** (D-45). This migration makes the durable control
  exist; it does not itself change when phone auth goes live.

**Status:** DONE as a static, unapplied artefact — SQL and application code written, statically
verified, and unit-tested against a mocked RPC client. Behaviourally unproven against a real
Postgres in this session (`tests/live-rate-limit.test.mjs` is written and skips without preview
credentials, same pattern as `live-rls.test.mjs`); proving it live and applying `0012` to a preview
branch are the next slice's job.

---

## D-67 — `public_transportation`/`external_links` columns pay down the two sections D-59 owed. `0013`, issue #77

**Date:** 2026-09-02
**Issue:** #77. Debt recorded in D-59: "Two legacy sections have no field in `SpotLocation` and were
therefore dropped: Public Transportation (on 40 of 42 pages) and External links (37)."

### Column shapes, and why

`public_transportation text[]` — one entry per bus route, rail line or shuttle, as free text. The
legacy pages describe these in prose or short list items and never cleanly separate a route from
its operator (some name a route number with no operator, some an operator with no route number),
so a `{route, operator}` column pair would mean guessing a structure the source does not have. Same
shape as `lines_from`/`lines_to`, for the same reason.

`external_links jsonb` — an array of `{label, url}` objects: the legacy page's own "External links"
section is link text plus a destination and nothing else structured. `jsonb` rather than a parallel
`external_link_labels[]`/`external_link_urls[]` pair, which would rely on index alignment to mean
anything — a foot-gun `jsonb` does not have. Every `url` is required to be an absolute `http(s)` URL,
enforced by `isSafeExternalLinkUrl` in `lib/domain/locations.ts` and asserted over the whole
directory by `tests/spot-locations-directory.test.mjs`: these render as outbound links on a spot
page, so a `javascript:`, `data:`, or relative-path entry is refused at the application boundary
rather than trusted through.

### Counts, re-measured rather than carried over from D-59

Re-parsing `src/data/legacy-site-content.json` directly (rather than trusting D-59's prose figures)
found **40 of 42** legacy spot pages with a "Public Transportation" section — matching D-59 exactly
— and **35**, not 37, with a non-empty "External links" section. The difference: two pages
(`landmark-mall`, `tysons-corner`) never had the heading at all, and five more (`cardinal-forest-
plaza`, `14th-st-and-g-st`, `dale-city`, `lenfant-plaza`, `saratoga`) had the heading with no links
under it — an empty section reads identically to no section for the purposes of this field, so both
are the honest `undefined`, not an empty array. D-59's 37 likely counted the heading's presence
rather than its content; this decision counts content, and the test pins 40/35 so the number cannot
drift silently.

One link was dropped outright rather than carried: `horner-rd`'s "External links" list held
`{label: "/slug-pickup/Horner-Rd", url: "/slug-pickup/Horner-Rd"}`, a relative self-referential
WordPress artifact, not a real external resource. One link was normalised rather than dropped:
`navy-yard`'s one link was a real legacy PDF at a relative path (`/a/wp-content/uploads/...`);
absolutized to `https://sluglines.com/a/wp-content/uploads/...` so it resolves as an actual outbound
link rather than a broken path into this app. Both are the same class of correction D-59 made for
the `L'Enfant`/`L Enfant`/`LEnfant` spelling: a normalisation of form, not an edit of content.
Nothing else was corrected — an artifact already present in the source, such as `old-hechingers`'s
external link containing a literal `*` in its path, or `route-610-staffordboro-blvd`'s link
containing a literal space, is carried exactly as scraped rather than guessed into a "fixed" URL
that might not be the real one (D-31/D-33 posture: never fabricate).

### Why `SEED_COLUMNS`/`0004`/its snapshot are untouched

The obvious move — add the two columns to `SEED_COLUMNS` and refreeze `0004.seed-snapshot.json` —
does not work: `renderLocationsMigration()`'s `create table` DDL is a literal in the generator
template, not derived from `SEED_COLUMNS`, so widening `SEED_COLUMNS` without also widening that
literal would emit an `INSERT` with more columns than the table declares. Widening the literal too
would change what `renderLocationsMigration(snapshot)` emits for the *frozen* snapshot, which would
then disagree with the actually-committed `0004_spot_locations_directory.sql` — a file `APPLIED:
production`, which `supabase/migrations/README.md` forbids editing, full stop. There is no version
of "reuse 0004's mechanism" that does not end in either an editing an applied migration or a broken
guard.

So this follows 0009's precedent instead, one step further: `TRANSIT_EXTERNAL_COLUMNS`,
`TRANSIT_EXTERNAL_MIGRATION_PATH` (`0013_location_transit_external.sql`) and
`renderTransitExternalMigration()` are a parallel, independent construct in
`scripts/seed-locations.mjs`, guarded byte-for-byte the same way 0009 is. Unlike 0009 — an UPDATE
only, because 0004 already had the columns — 0013 carries the `alter table ... add column` DDL too,
because these two columns do not exist anywhere yet. `0004`, its `SEED_COLUMNS` and its snapshot are
untouched by this change.

### Ordinal `0013`, not `0011`

`0011` and `0012` are reserved by other slices in the same batch, not present in this worktree at
the time `0013` was authored. `npm run sql:check` and `tests/sql-migration-harness.test.mjs`
therefore report a single `R2` violation (`non-contiguous ordinal: expected 11, found 13`) until
those ordinals land — an expected, inherent consequence of parallel batch numbering, not a defect in
`0013` itself. Every other `sql-lint` rule and every other assertion in the migration-harness suite
passes against `0013` on its own merits.

### What this migration does not do, and why

It does not extend `get_public_location` (0010) to return either new column to anonymous visitors.
That function is also `APPLIED: production`; widening its returned columns is a second, separately
authorised and separately reviewed act, preserving the function's exact signature per the README's
correction rule. Until that ships, `PublicLocation.publicTransportation`/`.externalLinks` resolve
only through `publicLocationFromDirectory` (an inactive spot, or any environment without `0010`
applied) and never through `publicLocationFromRow` — so an active spot's database-backed page in
production will not show either field until the follow-up lands. Tracked as `TODO(#77)` in
`lib/domain/public-location.ts` rather than assumed complete.

### Not applied

`0013` carries `APPLIED: no`. Applying it, and separately extending `get_public_location`, are each
a distinct, separately authorised act.

---

## D-68 — Option B slice 1: the incidents schema is transplanted and `incidents.get_active` goes live. `0014`/`0015`, issue #90

**Date:** 2026-09-02
**Scope:** `supabase/migrations/0014_incidents_schema.sql`, `0015_incidents_functions.sql`, an amendment
to `0011_agent_traces_and_kill_switches.sql`'s kill-switch seed, `src/lib/ai/tools.ts`,
`tests/ai-agent-runtime.test.mjs`, `tests/incidents-schema.test.mjs` (new), and the baseline-N header
in `Docs/consolidated-architecture.md`.

### What this closes

D-65 (Option A) shipped the AI runtime with `incidents.get_active` declared `implemented: false` for
one reason only: `sluglines` had no `incidents` table. D-65 named that gap explicitly and deferred it
to "Option B — full consolidation", without opening the tracking issue itself. Issue #90 is that
issue, and this is its first slice: bring in the `incidents` schema (and only that schema — lost &
found, recurring offers, waitlist, leaderboard and dashboard are explicitly later slices, per the
task scope) and flip the one tool that was waiting on it.

### `0014_incidents_schema.sql` — tables, adapted from Sluglines-AI's `0018`

Two tables (`incidents`, `incident_confirmations`), two enums (`incident_type`, `incident_state`), and
a `security_invoker` view (`incidents_board`) deriving the confirmation count rather than storing it —
the same "compute, don't store" choice this repo already makes elsewhere. Adaptations from
Sluglines-AI's `0018_incident_reports_schema.sql` (reference/documentation only, per D-5/D-13 — nothing
copied byte-for-byte):

- Every RLS policy calls **`caller_is_moderator()`** (0002), not Sluglines-AI's `is_moderator()`,
  which does not exist under that name in this repo.
- "Same location" is `members.location_id` (0001/0006) — the identical predicate
  `offers_visible_for_caller` and `audit_events_select_moderator` already use. Sluglines-AI's
  `corridor_id` has no equivalent here.
- `incidents.location_id` carries a **real foreign key** to `public.locations`. 0002 could not do this
  for `offers` because the locations directory did not exist yet when it was written (D-22); by `0014`
  it does (0004), so there is nothing left to defer.

Posture: default-deny, matching every prior file in this harness — RLS on, zero insert/update/delete
policies for any role, revoked from `anon`, granted `SELECT` to `authenticated` only. Verified by
`npm run sql:check` (15 migrations, 276 statements, 0 violations) and by the new
`tests/incidents-schema.test.mjs`, which states the incidents-specific shape directly rather than
relying only on the general-purpose lint rules.

### `0015_incidents_functions.sql` — the write path, adapted from Sluglines-AI's `0019`

`report_incident`, `confirm_incident`, `resolve_incident`, `cancel_incident` (all SECURITY DEFINER,
granted to `authenticated`), plus two internal functions never granted to any client role:
`incident_ttl_for_type` (TTL by type: 2h police / 3h accident+other / 4h HOV closure / 6h road closure
/ 8h weather) and `expire_stale_incidents` (the sweep). Adaptations, beyond the moderator-helper swap:

- Writers call **`record_audit_event()`** (0001), not Sluglines-AI's `log_audit_event()`.
- **The `cron.schedule` call at the end of Sluglines-AI's `0019` is not present here.** `0008`'s own
  header already states why: a migration carrying `cron.schedule` fails on any branch without
  `pg_cron` and would schedule production's sweep onto every preview branch that ever runs this
  sequence. `0015` ships only the sweep function itself, the same split `sweep_expired_presence`
  (0001) and `offer_expire_sweep` (0002) already use — scheduling `expire_stale_incidents` is a
  `supabase/operations/` action for whichever session is authorised to apply this migration, and is
  **not done by this slice**.

### `0011`'s kill-switch seed is amended, not superseded

`incidents.get_active` moving to `implemented: true` puts it in `CALLABLE_TOOLS`, and `0011`'s own
documented invariant is that its seed equals `CALLABLE_TOOLS` exactly (issue #3's fix). So `0011` now
seeds `skills.incidents.get_active` alongside its existing five rows — six tools plus `global`. This is
**not** the `supabase/migrations/README.md` "never edit an applied migration" case: `0011` still
carries `APPLIED: no` and has reached no database, preview or production. That rule protects a file
that is a record of what a real database ran; editing an unapplied file to keep its own stated
invariant true is normal, continuing development, not a correction to history.

### `incidents.get_active`, live

`src/lib/ai/tools.ts` now queries `incidents_board`, scoped to `ctx.locationId`, filtered to the two
"active" states (`UNCONFIRMED`, `CONFIRMED`) — the same "real table/view through the caller's own
RLS-scoped session" pattern `ride.list_offers` already established, and the reason no second
TypeScript-side view was needed: `0014` already ships one, for the same reason Option A judged
`offers_board` unnecessary. The `TODO(Option B ...)` comment is removed for this tool only; the two
remaining Option-A deferrals (`lostfound.search`, `transit.explain_alternatives`) are untouched and
still carry theirs.

### Tests

`tests/ai-agent-runtime.test.mjs`: `incidents.get_active` removed from the `UNIMPLEMENTED_NO_SCHEMA`
list; `CALLABLE_TOOLS` assertion updated to the six-tool set; a new end-to-end block runs the tool
against a mocked `incidents_board` query builder and asserts the returned shape, plus a
`callThroughGate()` pass proving the gate actually allows it (tier R0, implemented, its own
kill-switch row enabled by default). `tests/incidents-schema.test.mjs` (new) statically asserts
`0014`/`0015`'s RLS posture, grants, and moderator/audit-function adaptations directly, the same
discipline `tests/sql-migration-harness.test.mjs`'s M3-specific block already applies to `0002`.

No new live-database assertions were added: this repo's live suites (`tests/live-rls.test.mjs` etc.)
are already guarded to skip without preview credentials, and `0014`/`0015` carry `APPLIED: no` — there
is no branch to run a live incidents RLS pass against yet. That pass is owed the same way D-23 already
states for every other migration in this harness.

### Baseline N

Adding `tests/incidents-schema.test.mjs` and the new assertions in `tests/ai-agent-runtime.test.mjs`
moves `N` from 41 files / 1,224 assertions (D-67) to **42 files / 1,257 assertions**. The
`Docs/consolidated-architecture.md` header is updated in this same change; `tests/baseline-n.test.mjs`
enforces the two stay in agreement.

### What this entry does not claim

No live database was touched — both migrations carry `APPLIED: no` and are files only. No RLS
behaviour is verified beyond the static `sql-lint`/`sql-migration-harness`/`incidents-schema` proofs
every migration in this directory gets; a live-RLS pass for `0014`/`0015` is owed the same way D-23
already states for every other migration. Lost & found, recurring offers, waitlist, leaderboard and
dashboard remain fully deferred — this slice touches none of them, per the task's explicit scope.

**Status:** DONE — Option B slice 1, `incidents.get_active` live, all gates green.

## D-69 — Option B slice 2: the lost & found schema is transplanted and `lostfound.search` goes live. `0016`/`0017`, issue #90

**Date:** 2026-09-02
**Scope:** `supabase/migrations/0016_lostfound_schema.sql`, `0017_lostfound_functions.sql`, an amendment
to `0011_agent_traces_and_kill_switches.sql`'s kill-switch seed, `src/lib/ai/tools.ts`,
`tests/ai-agent-runtime.test.mjs`, `tests/lostfound-schema.test.mjs` (new), and the baseline-N header
in `Docs/consolidated-architecture.md`.

### What this closes

D-68 (Option B slice 1) named the remaining Option-A deferrals explicitly and scoped issue #90 to one
slice at a time: incidents first, "lost & found, recurring offers, waitlist, leaderboard and dashboard
remain fully deferred." This is that second slice: bring in the lost & found schema (and only that
schema) and flip the one tool that was waiting on it.

### The dropped stop columns

Sluglines-AI's `0020_lostfound_schema.sql` gives `lostfound_items` two columns —
`origin_stop_id`/`dest_stop_id` — both referencing a `stops` table. `stops` does not exist anywhere in
this repo's migrations: it is the transit-stops table `transit.explain_alternatives` is waiting on, and
that tool is still `implemented: false` in `tools.ts` with its own `TODO(Option B)`. `lostfound.search`
(the only consumer this slice ships) filters by `kind`/`category`/`rideDate` only and never names a
stop id, so `0016` **drops both columns and their FKs entirely**, along with the check constraint that
referenced them and the `origin_name`/`dest_name` join Sluglines-AI's `lostfound_items_board` view
carries. Inventing a `stops` table here — the one move that would have let the columns stay — is
exactly the "schema no task asked for" this harness declines elsewhere; it is a separate future slice.
The plain `ride_date` column the tool actually filters on is kept, unchanged from the source.

### `0016_lostfound_schema.sql` — tables, adapted from Sluglines-AI's `0020`

Three tables (`lostfound_items`, `lostfound_claims`, `lostfound_messages`), four enums
(`lostfound_kind`, `lostfound_category`, `lostfound_item_state`, `lostfound_claim_state`), three
recursion-breaking `SECURITY DEFINER` visibility helpers (`lostfound_is_item_reporter`,
`lostfound_is_item_claimant`, `lostfound_is_claim_participant` — Sluglines-AI's own header documents
hitting live "infinite recursion detected in policy for relation lostfound_items" without them, the
same class of cycle `caller_is_moderator()` already breaks for `members`), and a `security_invoker`
view (`lostfound_items_board`) deriving `pending_claim_count`/`my_claim_state` rather than storing
them — the same "compute, don't store" choice `offers_board` and `0014`'s `incidents_board` already
make. Adaptations from Sluglines-AI's `0020_lostfound_schema.sql` (reference/documentation only, per
D-5/D-13 — nothing copied byte-for-byte):

- Every RLS policy and every helper calls **`caller_is_moderator()`** (0002), not Sluglines-AI's
  `is_moderator()`, same swap as D-68.
- "Same location" is `members.location_id` (0001/0006), the identical predicate `0014`'s incidents
  policies already use.
- `lostfound_items.location_id` carries a **real foreign key** to `public.locations`, same as `0014`'s
  `incidents.location_id` — the directory already exists (0004) by this ordinal.
- **The stop columns are gone entirely** — see above.
- **Every write is a `SECURITY DEFINER` function, including the report itself.** Sluglines-AI's `0020`
  gives `lostfound_items` a `for insert` policy (`lostfound_items_insert_own`) and
  `lostfound_messages` a `for insert` policy (`lostfound_messages_insert_participant`). Neither would
  pass this repo's R4 ("no insert/update/delete/all policy on any new table, for any role — client
  writes must go through a SECURITY DEFINER function") — R4 has no carve-out for a "plain" insert, and
  `0014`/`0015` already established the pattern of a `report_*()` function even for the simple case.
  `0017` therefore ships `report_lostfound_item()` and `send_lostfound_message()` in addition to the
  four functions Sluglines-AI's own `0021` already wrote as functions.

Posture: default-deny, matching every prior file in this harness — RLS on, zero insert/update/delete
policies for any role, revoked from `anon`, granted `SELECT` to `authenticated` only. The three
visibility helpers are the one place this slice grants `EXECUTE` to `authenticated` from *within* the
schema migration rather than the functions migration: they run inside another table's RLS `USING`
clause, evaluated as the querying member's own role, not called from inside another `SECURITY DEFINER`
function — so, exactly like `caller_is_moderator()`, the querying role needs `EXECUTE` on them
directly. Verified by `npm run sql:check` (17 migrations, 345 statements, 0 violations) and by the new
`tests/lostfound-schema.test.mjs`, which states the lostfound-specific shape directly rather than
relying only on the general-purpose lint rules.

### `0017_lostfound_functions.sql` — the write path, adapted from Sluglines-AI's `0021`

`report_lostfound_item`, `create_lostfound_claim`, `respond_to_lostfound_claim`,
`withdraw_lostfound_claim`, `send_lostfound_message`, `reunite_lostfound_item`, `cancel_lostfound_item`
(all `SECURITY DEFINER`, granted to `authenticated`), plus one internal function never granted to any
client role: `expire_stale_lostfound_items` (the sweep, `REPORTED`/`MATCHED` only — `CLAIMED` is
deliberately excluded, same reasoning as `0014`'s `incident_state`: an active handoff in progress
shouldn't vanish out from under two members just because the original post aged out). Adaptations,
beyond the moderator-helper swap and the two new client entry points named above:

- Writers call **`record_audit_event()`** (0001), not Sluglines-AI's `log_audit_event()`.
- **Every `notification_outbox` insert from Sluglines-AI's `0021` is dropped.** That table does not
  exist anywhere in this repo's migrations, and no push/notification infrastructure has been
  transplanted. Adding one to satisfy a write nothing here reads would be the same "schema no task
  asked for" the stop columns were declined for.
- **The `cron.schedule` call at the end of Sluglines-AI's `0021` is not present here**, for the same
  reason `0015`'s header states for `incidents`: a migration carrying `cron.schedule` fails on any
  branch without `pg_cron` and would schedule production's sweep onto every preview branch. `0017`
  ships only the sweep function itself — scheduling it is a `supabase/operations/` action for whichever
  session is authorised to apply this migration, and is **not done by this slice**.

### `0011`'s kill-switch seed is amended again, not superseded

`lostfound.search` moving to `implemented: true` puts it in `CALLABLE_TOOLS`, and `0011`'s own
documented invariant is that its seed equals `CALLABLE_TOOLS` exactly. So `0011` now seeds
`skills.lostfound.search` alongside its existing six rows — seven tools plus `global`. Same "not the
README's applied-migration rule" reasoning as D-68: `0011` still carries `APPLIED: no`.

### `lostfound.search`, live

`src/lib/ai/tools.ts` now queries `lostfound_items_board`, scoped to `ctx.locationId`, filtered to the
two "open" states (`REPORTED`, `MATCHED`) and the caller's optional `kind`/`category`/`rideDate`
args — the same "real table/view through the caller's own RLS-scoped session" pattern `ride.list_offers`
and `incidents.get_active` already established, and the reason no second TypeScript-side view was
needed: `0016` already ships one. The tool's description drops "Not available yet."; its Zod schema is
unchanged from Option A, since the task scope never called for changing it.

### Tests

`tests/ai-agent-runtime.test.mjs`: `lostfound.search` removed from the `UNIMPLEMENTED_NO_SCHEMA` list
(only `transit.explain_alternatives` remains); `CALLABLE_TOOLS` assertion updated to the seven-tool
set; two new end-to-end blocks run the tool against a mocked `lostfound_items_board` query builder —
one proving all three optional args each layer their own `.eq()` onto the query, one proving the
no-args case applies only the base location/state filters — plus a `callThroughGate()` pass proving the
gate actually allows it (tier R0, implemented, its own kill-switch row enabled by default).
`tests/lostfound-schema.test.mjs` (new) statically asserts `0016`/`0017`'s RLS posture, grants, the
three visibility helpers' grant-to-authenticated shape, the absent stop columns, and the moderator/
audit-function/notification_outbox adaptations directly — the same discipline
`tests/incidents-schema.test.mjs` already applies to `0014`/`0015`.

No new live-database assertions were added: this repo's live suites are already guarded to skip
without preview credentials, and `0016`/`0017` carry `APPLIED: no` — there is no branch to run a live
lost & found RLS pass against yet. That pass is owed the same way D-23 already states for every other
migration in this harness.

### Baseline N

Adding `tests/lostfound-schema.test.mjs` and the new assertions in `tests/ai-agent-runtime.test.mjs`
moves `N` from 42 files / 1,257 assertions (D-68) to **43 files / 1,302 assertions**. The
`Docs/consolidated-architecture.md` header is updated in this same change; `tests/baseline-n.test.mjs`
enforces the two stay in agreement.

### What this entry does not claim

No live database was touched — both migrations carry `APPLIED: no` and are files only. No RLS
behaviour is verified beyond the static `sql-lint`/`sql-migration-harness`/`lostfound-schema` proofs
every migration in this directory gets; a live-RLS pass for `0016`/`0017` is owed the same way D-23
already states for every other migration. Recurring offers, waitlist, leaderboard, dashboard and the
transit `stops` table remain fully deferred — this slice touches none of them, per the task's explicit
scope.

**Status:** DONE — Option B slice 2, `lostfound.search` live, all gates green.

## D-70 — Option B slice 3: a standalone `stops` lookup is transplanted and `transit.explain_alternatives` goes live, closing issue #90. `0018`

**Date:** 2026-09-02
**Scope:** `supabase/migrations/0018_transit_stops.sql` (new), an amendment to
`0011_agent_traces_and_kill_switches.sql`'s kill-switch seed and header comment, `src/lib/ai/tools.ts`,
`tests/ai-agent-runtime.test.mjs`, `tests/transit-stops-schema.test.mjs` (new), and the baseline-N
header in `Docs/consolidated-architecture.md`.

### What this closes

D-68 and D-69 named `transit.explain_alternatives` as the one Option-A deferral neither slice touched.
This is that third and last slice: bring in the `stops` table it was waiting on and flip it live.
`CALLABLE_TOOLS` now names all eight tools `src/lib/ai/tools.ts` declares — nothing in the AI tool
catalog is deferred any longer.

### The architectural divergence: `stops` is standalone here, not fundamental

In Sluglines-AI, `stops` is load-bearing: its `0001_schema.sql` defines it before `offers`, and
`offers.origin_stop_id`/`dest_stop_id` reference it directly — every ride offer names its endpoints as
stops. **This repo's `offers` table has never worked that way.** `0001`/`0004` give it
`origin_location_id`/`destination_location_id` referencing `public.locations` directly; there has never
been a `stops` table for carpool matching to go through. So `0018`'s `stops` is a **standalone
per-location lookup table**, read only by `transit.explain_alternatives`, wired into nothing else.
`0018` does not touch `public.offers` in any way — `tests/transit-stops-schema.test.mjs` asserts this
directly (`alter table public.offers` and any `stop_id` column, anywhere in the file, both fail the
test if present).

### `0018_transit_stops.sql` — one table, no functions

`public.stops` (`id`, `location_id` — a real FK to `public.locations`, same as `0014`'s
`incidents.location_id` and `0016`'s `lostfound_items.location_id` — `name`, `is_lot`, timestamps,
`unique (location_id, name)`). Column shape follows the reference minus `aliases`: nothing in
`transit.explain_alternatives` reads it, and adding it would be schema the task never asked for. Unlike
every other Option B slice, **this file defines no `SECURITY DEFINER` function and no write path of any
kind** — there is nothing to write in this slice; stops are reference data, not member-generated
content, and a client write policy is exactly what R4 forbids regardless.

The RLS policy (`stops_select_authenticated`) is also the one deliberate posture difference from
`incidents`/`lostfound`: those scope `select` to the caller's own `members.location_id`, because their
rows carry member-supplied content with a real per-location privacy boundary. Stops carry neither — a
stop name is not sensitive, and `transit.explain_alternatives` itself already scopes its query to
`ctx.locationId`, so an unscoped-by-RLS read of another location's stops is not a privacy leak, just
unnecessary rows for the caller's own tool call to filter past. The policy is `to authenticated using
(auth.uid() is not null)`, the same non-`true` predicate shape `0011`'s
`ai_kill_switches_select_authenticated` already uses and for the same reason (R6 forbids the literal
unconditional predicate).

Posture: default-deny, matching every prior file in this harness — RLS on, zero insert/update/delete
policies for any role, revoked from `anon`, granted `SELECT` to `authenticated` only. Verified by
`npm run sql:check` (18 migrations, 352 statements, 0 violations) and by the new
`tests/transit-stops-schema.test.mjs`.

### Shipped empty, not seeded — stated so a later session does not assume otherwise

Sluglines-AI's own stop data (`0001_schema.sql`'s seed, extended by `0011_stop_lot_flag.sql`) is a
single pilot corridor: one location named "Horner Road," paired with three named drop points
(L'Enfant Plaza, Navy Yard, 14th Street), `is_lot=true` on the lot stop only. **None of that
corresponds to anything in this repo's real directory.** `0004`'s seed is ~50 real I-395/I-95 and I-66
slug-line locations (Bob's - Old Keene Mill Rd, Cardinal Forest Plaza, Potomac Mills, and so on) — no
"Horner Road" among them, and no per-location transit-stop curation. `0004`'s `lines_from`/`lines_to`
columns name corridor bus-line destinations for the site's own directory copy, not curated stop
records, and treating them as `stops` rows would be this session inventing a mapping no source states.
There is no authoritative per-location stop data anywhere in this repo or in Sluglines-AI that actually
maps onto sluglines' real locations, so `0018` ships its table and constraints with **zero seed rows**.
`transit.explain_alternatives` already handles this honestly (see below) — an empty `stops` result is
exactly what the tool is built to report, not a bug to work around by fabricating names. Real stop data
for the pilot corridor's actual locations is a follow-up migration once someone curates it, the same
way `0004` itself was curated before it shipped.

### `0011`'s kill-switch seed is amended a third time, and its header updated

`transit.explain_alternatives` moving to `implemented: true` puts it in `CALLABLE_TOOLS`, and `0011`'s
own documented invariant is that its seed equals `CALLABLE_TOOLS` exactly. So `0011` now seeds
`skills.transit.explain_alternatives` alongside its existing seven rows — eight tools plus `global`,
which is every tool `tools.ts` declares at tier R0/R1. `0011`'s header comment, which said "seven
tools" and named `transit.explain_alternatives` as the one still deferred, is corrected to say eight
and record all three slices as closed — the bounded exception `supabase/migrations/README.md` allows
for a stale comment in an unapplied file, same as D-68 and D-69's own edits to this same file. `0011`
still carries `APPLIED: no`.

### `transit.explain_alternatives`, live

`src/lib/ai/tools.ts` now queries `stops` directly — no view, since the tool needs only `name`/`is_lot`
behind a single `eq('location_id', ctx.locationId)` — through the caller's own RLS-scoped session, the
same pattern the other three formerly-deferred tools established. The `run` function is otherwise
carried over unchanged from Sluglines-AI's own (already-implemented) version of this tool: it returns
`{ stops, liveTransitData: false, note: '...times are not live.' }` regardless of whether any rows come
back, so an empty `stops` array (today, always, until real data is seeded) renders as an honest "no
alternatives on file," never a fabricated schedule. The description drops "Not available yet."; the
`TODO(Option B)` comment is removed.

### Tests

`tests/ai-agent-runtime.test.mjs`: `UNIMPLEMENTED_NO_SCHEMA` is now an empty array (kept, not deleted,
so a future R2/R3 tool moving to `implemented: true` has a place to be asserted rather than silently
passing); `CALLABLE_TOOLS` assertion updated to the eight-tool set. Three new blocks: one running the
tool against a mocked `stops` query builder with rows, one with an empty result (proving the "honest
empty list" path explicitly), and a `callThroughGate()` pass proving the gate allows it end to end
(tier R1, implemented, its own kill-switch row enabled by default per the amended `0011` seed).
`tests/transit-stops-schema.test.mjs` (new) statically asserts `0018`'s RLS posture, grants, the single
non-location-scoped SELECT policy, the FK to `locations`, the absence of any function or seed `insert`,
and — directly, not just by omission — that `public.offers` is never altered and no `stop_id` column is
added anywhere in the file.

No new live-database assertions were added: this repo's live suites are already guarded to skip
without preview credentials, and `0018` carries `APPLIED: no` — there is no branch to run a live stops
RLS pass against yet. That pass is owed the same way D-23 already states for every other migration in
this harness.

### Baseline N

Adding `tests/transit-stops-schema.test.mjs` and the new assertions in `tests/ai-agent-runtime.test.mjs`
moves `N` from 43 files / 1,302 assertions (D-69) to **44 files / 1,331 assertions**. The
`Docs/consolidated-architecture.md` header is updated in this same change; `tests/baseline-n.test.mjs`
enforces the two stay in agreement.

### What this entry does not claim

No live database was touched — `0018` carries `APPLIED: no` and is a file only. No RLS behaviour is
verified beyond the static `sql-lint`/`sql-migration-harness`/`transit-stops-schema` proofs every
migration in this directory gets; a live-RLS pass for `0018` is owed the same way D-23 already states
for every other migration. No stop data was seeded — see above; that is a deliberate, stated gap, not
an oversight. Recurring offers, waitlist, leaderboard and dashboard remain fully deferred — this slice
touches none of them, per the task's explicit scope. `public.offers` is untouched.

**Status:** DONE — Option B slice 3, `transit.explain_alternatives` live, all eight `CALLABLE_TOOLS`
tools now backed by real schema, all gates green. Issue #90 remains OPEN: recurring offers, waitlist,
leaderboard and dashboard slices are still to come.

---

## D-71 — Option B slice 4: recurring offers, adapted to sluglines' location-based offers. `0019`/`0020`, issue #90

**Date:** 2026-09-02
**Scope:** `supabase/migrations/0019_recurring_offers_schema.sql`, `0020_recurring_offer_functions.sql`
(both new), `src/lib/api/recurring-offer-skip-route.ts` (new),
`src/app/api/recurring-offers/skip/route.ts`, `src/lib/api/deferred-endpoints.ts`,
`tests/recurring-offers-schema.test.mjs` (new), `tests/api-routes.test.mjs`, and the baseline-N header
in `Docs/consolidated-architecture.md`.

### What this closes

D-68/D-69/D-70 named the remaining Option B slices explicitly: "recurring offers, waitlist,
leaderboard and dashboard slices are still to come." This is the recurring-offers slice, and only
that one — waitlist, leaderboard and dashboard remain fully deferred and this diff touches none of
them. It adds no AI tool: recurring offers are not in `src/lib/ai/tools.ts`'s catalog, so
`src/lib/ai/` and `0011`'s kill-switch seed are untouched, unlike all three prior slices.

### The architectural divergence: templates name locations, not stops

Sluglines-AI's `recurring_offer_templates` (`0013_recurring_offers_schema.sql`) carries
`origin_stop_id`/`dest_stop_id`, both `not null references stops(id)`, and its
`instantiate_recurring_offers()` inserts offers keyed on the same stop pair — because *that* repo's
`offers` table is itself stop-keyed. **This repo's `offers` has never worked that way** (the same
divergence D-70 recorded for `stops` itself): `0001`/`0002`/`0004` give it
`origin_location_id`/`destination_location_id` referencing `public.locations` directly, and `0018`'s
`stops` is a standalone lookup deliberately wired into nothing.

So `0019`'s template names `origin_location_id`/`destination_location_id` → `public.locations` — the
same two columns `offer_create()` (0002) already takes — plus `poster_role` (plain text with
`offers.poster_role`'s own CHECK, not a new enum), `seats_total`, `days_of_week integer[]` on
Postgres's own `extract(dow)` convention, a local-time window (`window_start_local`/
`window_end_local time` + `timezone text`), `starts_on`/`ends_on date`, `state recurring_offer_state`
(ACTIVE/PAUSED/CANCELLED) and `member_id` → `members`. `tests/recurring-offers-schema.test.mjs`
asserts the location FKs positively *and* asserts `origin_stop_id`/`dest_stop_id`/`stops(` appear
nowhere in the file, so a future edit re-importing the source's stop shape is a named failure.

### How instantiation preserves the state machine, idempotency and audit

This is the review-critical part, and the reason a raw `insert into offers` — what Sluglines-AI's
own `0014` does — was not an option here. `0002`/`0003` make `offers` an M3 state machine: every row
starts `DRAFT`, and `apply_offer_transition()` is, in `0002`'s own words, "the only place
offers.state or offers.revision moves". A raw insert from a sweep would produce a `DRAFT` row with no
`offer_transitions` ledger entry, no revision bump, and no visibility
(`offers_select_visible_for_caller` shows only OPEN/PARTIALLY_RESERVED to non-participants) —
indistinguishable from an abandoned draft.

`0020` therefore builds instantiation out of the two pieces `0002` already provides:

1. **`offer_create_for_member(p_actor_id, …)`** — a *new internal* function carrying
   `offer_create()`'s body (the same validation, the same insert, the same `record_audit_event`
   `offer.created` write, the same `claim_offer_operation`/`complete_offer_operation` pair) with one
   change: the actor is an explicit parameter rather than `auth.uid()`, because a scheduled sweep has
   no session. It is revoked from PUBLIC and granted to **nobody** — a client-callable version would
   be exactly the impersonation hole `offer_create()`'s `auth.uid()`-only design closes.
2. **`apply_offer_transition()`** (0002) — called directly to move the fresh offer `DRAFT → OPEN`,
   the same way `offer_expire_sweep()` already calls it for its own actor-less sweep. The revision
   check, the `offer_transitions` ledger row and the choke point's own `record_audit_event` all fire
   exactly as they do for a human-published offer.

**Why `offer_create()` itself was not redefined.** `supabase/migrations/README.md` permits a later
ordinal to re-create an applied function only to *fix a defect in it*, carrying the old signature
exactly (0003/D-30 is the precedent). `offer_create()` has no defect. More concretely,
`tests/offer-state-machine.test.mjs` asserts function-by-function that every client-callable entry
point takes its actor from `auth.uid()` and never accepts a `p_actor_id` parameter — rewiring
`offer_create()` to delegate to a `p_actor_id`-taking internal would still pass that check
technically while making a scheduler-only capability reachable through the exact name that suite
exists to keep pinned to session identity. Two near-identical bodies is the accepted cost, and it is
recorded here as a tradeoff rather than left implicit.

**Idempotency, guarded twice.** `instantiate_recurring_offers()` builds a *deterministic* key,
`'recurring:<template_id>:<occurrence_date>'`, and passes it through the same
`claim_offer_operation()`/`complete_offer_operation()` pair every client call uses — so a replayed
sweep for a day already generated gets the first call's offer id back rather than a second offer. The
hard backstop is `offers_recurring_occurrence_idx` (0019), a real partial unique index on
`(recurring_template_id, occurrence_date)`, which is what actually prevents a double-post if two
sweep runs ever raced past the application-level existence check. A post-create `state <> 'DRAFT'`
guard means a replay never reaches `apply_offer_transition()` holding a stale expected revision.

**Audit, two-layered.** `apply_offer_transition()`'s own `offer.open` event (entity `offer`) plus this
file's `recurring_offer.instantiated` event (entity `recurring_offer_template`), so the trail is
walkable from either the ride or the series.

`cancel_recurring_offer()` and `skip_recurring_offer_occurrence()` cascade-cancel already-generated
offers through `apply_offer_transition()` too — never a raw `update offers set state`. Neither calls
`offer_cancel()` (0002) directly, because that function authorizes only the offer's own poster or a
live participant, and a moderator cancelling someone else's series is neither; each does its own
owner-or-moderator check (the same shape as every other Option B slice) and then reaches the choke
point, exactly as `offer_cancel()` does internally. The schema test asserts all four properties
directly: no `insert into public.offers`, no `update public.offers set state`, presence of
`offer_create_for_member(` and `apply_offer_transition(` in the sweep, and the deterministic key.

### What `offers` gains

Two columns and one index — the one deliberate exception to the "don't touch `offers`" posture D-70
established for the transit slice, and unavoidable here:

| Addition | Why |
|---|---|
| `recurring_template_id uuid references recurring_offer_templates(id) on delete set null` | Links a generated ride back to its series. `set null`, not cascade: deleting a template must not delete the rides it already produced. |
| `occurrence_date date` | The local calendar date (in the template's own timezone) the row was generated for. |
| `offers_recurring_occurrence_idx` — partial unique on `(recurring_template_id, occurrence_date) where recurring_template_id is not null` | The "one offer per template per local day" guarantee as a database constraint rather than an application promise. |

### RLS posture, and the policies converted from the source

Default-deny, unchanged from every other file in this harness: RLS on both new tables, revoked from
`anon` *and* `authenticated`, `select` granted back to `authenticated` only, two SELECT policies each
(own + moderator via **`caller_is_moderator()`**, never Sluglines-AI's `is_moderator()`).
Sluglines-AI's `recurring_offer_templates_insert_own`/`_update_own` and
`recurring_offer_skips_insert_own`/`_delete_own` policies are **dropped entirely** — all four would
fail R4, which has no carve-out for a "plain" insert (the same conversion D-69 made for lost &
found). The five client entry points (`create_recurring_offer`, `pause_recurring_offer`,
`resume_recurring_offer`, `cancel_recurring_offer`, `skip_recurring_offer_occurrence`) are the only
writers, each SECURITY DEFINER with `search_path` pinned and granted to `authenticated`; the two
internal functions (`offer_create_for_member`, `instantiate_recurring_offers`) are granted to no role
at all.

### What deliberately does not ship

- **The schedule.** `0008`/`0015`/`0017`'s precedent: a migration carrying `cron.schedule` fails on
  any branch without pg_cron and would schedule production's sweep onto every preview branch that
  ran the sequence. `0020` ships `instantiate_recurring_offers()` — the function — and nothing else;
  scheduling it (every 15 minutes is the source's own choice and a sound one, since it is a cheap
  no-op once a day's offer exists) is a `supabase/operations/` concern for the session authorised to
  apply this migration. The schema test asserts `cron.schedule` appears nowhere in the file.
- **A board view.** Sluglines-AI's `0013` re-exposes its `offers_board` with the two new columns
  appended. This repo has no `offers_board` view in any migration to extend, and inventing one for a
  client surface #90 never scoped would be the "schema no task asked for" `0016`/`0018` already
  decline.
- **An unskip function.** The source's undo affordance is `recurring_offer_skips`'s delete-own RLS
  policy, which R4 forbids; #90 scopes this slice to five named functions plus the sweep, none of
  them an unskip.

### The one API change, and why it was not optional

`tests/api-routes.test.mjs` carries a deliberately self-invalidating check (restated in
`src/lib/api/deferred-endpoints.ts`): each of the seven 501 routes names the database objects it
waits on, and the test **fails** the moment one appears in a migration while the route still answers
501. `/api/recurring-offers/skip`'s entry names `recurring_offer_skips` — the exact table name `0019`
introduces — so that tripwire fired as designed and this route became due in the same change as its
schema. It is now wired live to `skip_recurring_offer_occurrence()` through a small dedicated factory
(`src/lib/api/recurring-offer-skip-route.ts`) rather than `offerTransitionRoute`: the SQL function
takes `(template_id, occurrence_date)` and no `expected_revision`, because a skip is idempotent by
construction via `0019`'s unique index, not an optimistic-concurrency hop on an existing row.
`recurring-offers/{cancel,pause,resume}` are untouched and correctly remain 501 — their deferred
entries name a `recurring_offers` table, which is distinct from this slice's
`recurring_offer_templates` and still does not exist.

### Gates

`npm run build`, `npm run test` (45 files, all green — the new baseline N is **45 test files / 1,383
assertion call sites**), `npm run lint`, `npm run typecheck`, `npm run sql:check` (**20 contiguous
migrations, 394 statements, 0 violations**). Both migrations carry `APPLIED: no`; nothing was applied
to any database.

**Status:** DONE — Option B slice 4. Issue #90 remains OPEN: the waitlist, leaderboard and dashboard
slices are still to come.

---

## D-72 — Option B slice 5: waitlist, ETA and no-show. `0021`/`0022`, issue #90

**Date:** 2026-09-02
**Scope:** `supabase/migrations/0021_waitlist_eta_noshow_schema.sql`,
`0022_waitlist_eta_noshow_functions.sql` (both new), `src/lib/api/offer-waitlist-join-route.ts` (new),
`src/app/api/offers/waitlist/route.ts`, `src/lib/api/deferred-endpoints.ts`, `tests/api-routes.test.mjs`,
`tests/waitlist-eta-noshow-schema.test.mjs` (new), and the baseline-N header in
`Docs/consolidated-architecture.md`.

### What this closes

D-68/D-69/D-70/D-71 each named the same remaining list; this is the last entry on it — the waitlist,
ETA and no-show slice. Issue #90 remains OPEN only for leaderboard and dashboard, which this diff does
not touch. It adds no AI tool: none of this is in `src/lib/ai/tools.ts`'s catalog, so `src/lib/ai/` and
`0011`'s kill-switch seed are untouched, the same as D-71.

### A clean transplant — no architectural divergence this time

Unlike the transit-stops and recurring-offers slices, this one needed no schema adaptation beyond the
naming swap every Option B slice makes: `is_moderator()` → `caller_is_moderator()` (0002),
`log_audit_event()` → `record_audit_event()` (0001). Sluglines-AI's `offer_waitlist`/`eta_updates`/
`no_show_reports` reference `offers`/`members`/`reservations` by id only, and this repo's own versions
of those three tables (0002) already carry everything the reference schema needs — `offers.poster_id`
in place of the source's own poster column, `reservations.rider_id`, `members.id`. No `stops`
dependency exists in the source file at all, so there was nothing to drop.

### The three tables, and their RLS posture

`offer_waitlist` (`waitlist_state`: ACTIVE → PROMOTED | CANCELLED), `eta_updates`, `no_show_reports` —
default-deny, unchanged from every other file in this harness: RLS on all three, revoked from `anon`
*and* `authenticated`, `select` granted back to `authenticated` only.

- `offer_waitlist`: select policies are own (`rider_id = auth.uid()`), offer-owner (reusing 0002's
  recursion-breaking `caller_owns_offer()` rather than a fresh `EXISTS` subquery), and moderator.
- `eta_updates`: one participant policy, built from 0002's `caller_is_offer_participant()` (covers the
  poster and any confirmed-or-active rider in one call) `or caller_is_moderator()` — simpler than the
  source's own inline `EXISTS` because 0002 already publishes the predicate.
- `no_show_reports`: reporter-only plus moderator, matching the source's "driver-reported,
  moderator-visible only" posture exactly — no rider-visibility policy, since only the poster can ever
  call `report_no_show()`.

**Sluglines-AI's `offer_waitlist_delete_own` policy — R4's carve-out that isn't.** The source's own
header argues leaving the waitlist "has no cross-cutting effects... no function needed" and gives it a
plain RLS delete policy. R4 has no carve-out for a "plain" delete regardless of blast radius — the same
conversion D-69/D-71 made for lost & found and recurring-offer skips — so `offer_waitlist_leave()`
(0022) is a SECURITY DEFINER function, and it soft-cancels (`state = 'CANCELLED'`) rather than deleting,
matching this repo's own convention of never hard-deleting a row with a state machine (reservations,
offer_waitlist entries, incidents are all transitioned, never removed).

### What deliberately did not ship

The source's `must_confirm_by`/`ttl_prompt_sent_at` reservation columns, its `notification_outbox`
dedup column/index, and `send_confirmation_prompts()` are all absent. Issue #90 scopes this slice to
three tables and the join/leave/promote, post-ETA and report-no-show functions — a confirmation-TTL
nudge is a different feature, and `notification_outbox` does not exist anywhere in this repo's
migrations (no push infrastructure has been transplanted yet, the same gap D-69's header records for
lost & found). Shipping either would be exactly the "schema no task asked for" D-68/D-69/D-71 already
decline. `0021` alters neither `offers` nor `reservations` — the one deliberate contrast with `0019`,
which had to.

### How waitlist promotion preserves the offer state machine

This is the review-critical part. Sluglines-AI's `promote_from_waitlist()` does
`insert into reservations (...)` and `update offers set state = ...` directly, because that repo's
offers table has no SECURITY DEFINER create-and-transition split. This repo's `offers` is 0002's M3
state machine — `apply_offer_transition()` is, in its own words, "the only place offers.state or
offers.revision moves" — so a raw write from a promotion sweep would produce a reservation and a bumped
`seats_taken` with no `offer_transitions` ledger row, no idempotency claim, and a revision the M3
optimistic-concurrency contract never saw move. This is the identical gap D-71 closed for recurring-offer
instantiation, and `0022` closes it the same way, applied to `offer_reserve_seat()` instead of
`offer_create()`:

1. **`offer_reserve_seat_for_member(p_actor_id, …)`** — a *new internal* function carrying
   `offer_reserve_seat()`'s (0002) full body (the same room check, the same `reservations` insert, the
   same `claim_offer_operation`/`complete_offer_operation` idempotency pair, the same
   `apply_offer_transition()` calls for the OPEN→PARTIALLY_RESERVED→RESERVED hops) with one change: the
   actor is an explicit parameter rather than `auth.uid()`, because a promotion has no session to read
   one from. `offer_reserve_seat()` itself (0002) is left completely untouched, for the same two reasons
   D-71 gives for `offer_create_for_member()`: (a) `supabase/migrations/README.md` permits a later
   ordinal to re-create an applied function only to fix a defect in it, carrying the old signature
   exactly — `offer_reserve_seat()` has no defect; (b) `tests/offer-state-machine.test.mjs` asserts,
   function-by-function, that every client-callable M3 entry point takes its actor from `auth.uid()` and
   never accepts a caller-supplied `p_actor_id` — redefining `offer_reserve_seat()` to delegate to a
   `p_actor_id`-taking internal would still pass that check technically while making a promotion-only
   capability reachable through the exact name that suite exists to keep pinned to session identity.
   Two near-identical function bodies is the accepted cost, exactly as D-71 records for its own pair.
2. **`apply_offer_transition()`** (0002) — reached from inside `offer_reserve_seat_for_member()` exactly
   as it is from inside `offer_reserve_seat()` itself. The revision check, the `offer_transitions`
   ledger row and `record_audit_event()` all fire exactly as they would for a rider who reserved the
   seat directly.

**Idempotency.** `offer_reserve_seat_for_member()` claims a *deterministic* key,
`'waitlist-promotion:<waitlist_id>'`, through the same `claim_offer_operation()`/
`complete_offer_operation()` pair every client call uses — a replayed promotion attempt for the same
waitlist entry returns the first attempt's result rather than a second reservation. The hard backstop is
`reservations_one_live_seat_per_rider` (0002's own partial unique index), which already refuses a second
live reservation for any rider, promoted or not.

**Why `promote_from_waitlist()` never checks room itself.** It only calls
`offer_reserve_seat_for_member()` after reading the offer as `OPEN` or `PARTIALLY_RESERVED` under its
own `for update` lock — both states imply `seats_taken < seats_total` by construction, since
`offer_reserve_seat()` only ever advances an offer to `RESERVED` in the same transaction that fills the
last seat. The room check inside `offer_reserve_seat_for_member()` is therefore live defence-in-depth,
not dead code, but it cannot fail on the path `promote_from_waitlist()` takes to it.

**Why promotion is a sweep, not a hook off `offer_release_seat()`.** `offer_release_seat()` (0002) is
**applied to production** and frozen the same way `offer_create()`/`offer_reserve_seat()` are — this
migration cannot add a call to `promote_from_waitlist()` inside it without violating the same
correction-discipline rule (a) above. So a freed seat is picked up by `promote_waitlist_sweep()`
instead: one promotion attempt per offer carrying both room and an ACTIVE waitlist entry, per run,
self-correcting across consecutive runs the same way `instantiate_recurring_offers()` (0020) is a cheap
idempotent no-op once nothing is left to do. Each offer's attempt is wrapped in its own
`exception when others` block so one offer's failure (its oldest waiting rider already holding a seat
some other way, the one race this design does not otherwise guard against) cannot abort promotion for
every other unrelated offer in the same run. `promote_from_waitlist()` itself is also called directly —
nowhere in this file, notably not from `report_no_show()`; see below for why.

### `report_no_show()`, and why it never promotes the waitlist

A no-show is only reportable once the offer has reached `CONFIRMED`, `ARRIVING` or `PICKED_UP` — and
0002's M3 edge list has **no** `CONFIRMED -> RELEASED` or `CONFIRMED -> OPEN` edge at all. A ride already
bilaterally confirmed cannot legally reopen for new reservations, so there is no seat for a promotion to
fill even in principle; this matches Sluglines-AI's own `report_no_show()`, which likewise never touches
`offers.state` or seat counts on an ordinary no-show. The one state change either version makes is the
"everyone no-showed before departure" case (offer still `CONFIRMED`, zero riders left `CONFIRMED`), and
this file makes that one exclusively through `apply_offer_transition()` — never a raw
`update offers set state`, satisfying the same "route it through the state machine" rule the task set for
this case. Per the phased design's "no automatic penalties" principle (carried by every Sluglines-AI
phase and restated here): the rider's reservation is cancelled and the report is logged for moderator
review; nothing else touches the rider's account.

### What deliberately does not ship: the schedule

Same reasoning as 0008/0015/0017/0020's own headers: a migration carrying `cron.schedule` would fail on
any branch without `pg_cron` and would schedule production's sweep onto every preview branch that ever
runs this sequence. `0022` ships `promote_waitlist_sweep()` — the function — and nothing else;
scheduling it is a `supabase/operations/` concern for whichever session is authorised to apply this
migration.

### The one API change, and why it was not optional

`tests/api-routes.test.mjs` carries the same self-invalidating tripwire D-71 hit: each deferred route
names the database objects it waits on, and the test fails the moment one appears in a migration while
the route still answers 501. `/api/offers/waitlist`'s entry named `offer_waitlist` — the exact table
name `0021` introduces (task-specified, matching the source) — so that tripwire fired as designed. It is
now wired live to `offer_waitlist_join()` through a small dedicated factory
(`src/lib/api/offer-waitlist-join-route.ts`), the same shape as `recurring-offer-skip-route.ts`: the SQL
function takes `(offer_id)` only and no `expected_revision`, because joining is idempotent by
construction via `0021`'s partial unique index on `(offer_id, rider_id)` where `state = 'ACTIVE'`, not an
optimistic-concurrency hop on an existing row. `offers/eta` and `reservations/no-show` are untouched and
correctly remain 501 — their deferred entries name `offer_set_eta` and `reservation_mark_no_show`, and
this slice's functions are `post_eta_update()` and `report_no_show()`; neither literal name appears in
any migration, so neither tripwire fired. `tests/api-routes.test.mjs` gained a `WAITLIST_ROUTES` block
mirroring `RECURRING_ROUTES`'s own wiring-proof shape; `ALL_ROUTES.length` stays 11.

### Tests

`tests/waitlist-eta-noshow-schema.test.mjs` (new): static RLS/grant/shape checks for all three tables
in the style of `tests/recurring-offers-schema.test.mjs`, plus the review-critical assertions —
`offer_reserve_seat_for_member()` claims/completes an idempotency key and transitions only through
`apply_offer_transition()`; `promote_from_waitlist()` never inserts into `reservations` or writes
`offers.state` directly, and skip-locks the waitlist row it reads; `promote_waitlist_sweep()` isolates
each offer's failure; `offer_waitlist_leave()` soft-cancels rather than deleting; `report_no_show()`
reaches `apply_offer_transition()` for its one mutation and never calls `promote_from_waitlist()` at
all; no confirmation-TTL columns, no `notification_outbox` reference, no `alter table offers|reservations`
anywhere in `0021`. `tests/api-routes.test.mjs` gained the `WAITLIST_ROUTES` wiring-proof block described
above.

### Baseline N

Adding `tests/waitlist-eta-noshow-schema.test.mjs` and the `WAITLIST_ROUTES` assertions in
`tests/api-routes.test.mjs` moves `N` from 45 files / 1,383 assertions (D-71) to **46 test files /
1,443 assertion call sites**. The `Docs/consolidated-architecture.md` header is updated in this same
change; `tests/baseline-n.test.mjs` enforces the two stay in agreement.

### Gates

`npm run build` (all routes compile, `/api/offers/waitlist` now dynamic instead of a deferred stub),
`npm run test` (46 files, all green), `npm run lint` (0 errors — the 2 pre-existing config-file warnings
are unrelated to this change), `npm run typecheck` (clean), `npm run sql:check` (**22 contiguous
migrations, 439 statements, 0 violations**). Both migrations carry `APPLIED: no`; nothing was applied to
any database.

### What this entry does not claim

No live database was touched. No RLS behaviour is verified beyond the static `sql-lint`/
`sql-migration-harness`/`waitlist-eta-noshow-schema` proofs every migration in this directory gets; a
live-RLS pass for `0021` is owed the same way D-23 already states for every other migration. The
confirmation-TTL nudge and `notification_outbox` dedup are a deliberate, stated gap, not an oversight.
Leaderboard and dashboard remain fully deferred — this slice touches neither.

**Status:** DONE — Option B slice 5, the last of the four named in D-68/D-69/D-70/D-71. Issue #90
remains OPEN only for the leaderboard and dashboard slices.

---

## D-73 — Option B slice 6 (final): ride history, leaderboard and the moderator dashboard summary. `0023`/`0024`, **closes issue #90**

**Date:** 2026-09-02
**Scope:** `supabase/migrations/0023_ride_history_leaderboard.sql`,
`0024_dashboard_summary.sql` (both new), `tests/leaderboard-dashboard-schema.test.mjs` (new), and the
baseline-N header in `Docs/consolidated-architecture.md`.

### What this closes

D-68 through D-72 each named the same remaining pair; this is the last entry on that list — ride
history, the leaderboard, and the moderator-only dashboard summary. **Issue #90 is now CLOSED**: every
feature its four-item scope named (incidents, lost & found, transit stops, recurring offers,
waitlist/ETA/no-show, and now leaderboard/dashboard) has landed across `0014`–`0024`, and all eight AI
tools `src/lib/ai/tools.ts` catalogs have a live database backing them. It adds no AI tool of its own —
neither leaderboard nor dashboard-summary appears in that catalog, so `src/lib/ai/` and `0011`'s
kill-switch seed are untouched, the same as D-71/D-72.

### The route/stop-to-location adaptation — and why it's a deletion, not a rename

Sluglines-AI's `completed_rides` carries `origin_stop_id`/`dest_stop_id` (both `references stops(id)`)
plus a separate `location_id`, because that repo's offers are themselves stop-keyed and its
`get_leaderboard()` derives each member's most-frequent route from the stop pair. This repo's `offers`
has never worked that way — `origin_location_id`/`destination_location_id` reference
`public.locations` directly (0002), and `0018`'s `stops` table is a standalone lookup wired into
nothing, explicitly not into `offers` (D-70). The option considered and declined was renaming the
column pair onto locations (`origin_location_id`/`destination_location_id` on `completed_rides` too);
the option taken, per the task's own explicit allowance, drops the route granularity entirely.
`completed_rides` carries exactly one location column, `location_id`, populated from the completing
offer's `origin_location_id` — the same "home spot" scoping every other Option B slice keys its own
`location_id` by. `get_leaderboard()` returns `member_id`/`masked_name`/`total_rides`/
`total_saved_cents` and nothing route-shaped. `mask_display_name()` is carried unchanged — it is a
genuine masking concern the source got right, not a route concern the adaptation needed to touch.

### How a completion is recorded — a sweep, never a hook into `offer_advance()`

This is the review-critical part, the same shape D-72 records for waitlist promotion. Sluglines-AI's
`advance_offer()` is redefined in its own source migration to insert a `completed_rides` row for the
driver and every ACTIVE-reservation rider in the same statement that flips the offer to `COMPLETED`,
because that repo's advance function has no applied/frozen constraint at the time its migration ships.

This repo's equivalent is `offer_advance()` (0002) — `CONFIRMED -> ARRIVING -> PICKED_UP -> COMPLETED`,
the **only** place any offer in this schema reaches `COMPLETED` (`offer_transition_allowed()`'s edge
list has no other path into it, and none out of it — `COMPLETED` is terminal). `0002` is **applied to
production** (`supabase/migrations/README.md`'s table). That README's correction rule is explicit: an
applied file is never edited, and a later ordinal may only re-create one of its functions to *fix a
defect*, carrying the old signature exactly. `offer_advance()` has no defect — appending a
`completed_rides` insert to it would be a feature addition to a frozen function, exactly what the rule
forbids, the identical reasoning D-71/D-72 already give for never touching
`offer_create()`/`offer_reserve_seat()`/`offer_release_seat()`. Wiring in is therefore not safe, so this
migration takes the task's other named branch: a separate SECURITY DEFINER recorder plus an
ops-scheduled sweep over terminal offers.

- **`record_completed_ride(p_offer_id)`** — internal, reads one offer that must already be `COMPLETED`
  (raises otherwise) and inserts one `completed_rides` row for the poster (role `driver`, `saved_cents`
  from `app_settings.toll_savings_estimate_cents`) and one for every rider whose reservation is still
  `CONFIRMED` (role `rider`, `saved_cents` from `bus_fare_estimate_cents`) — `CONFIRMED`, not `ACTIVE`,
  because `offer_confirm()` (0002) is what moves a live reservation from `ACTIVE` to `CONFIRMED`, and
  `offer_advance()`'s later hops never touch `reservations.state` again, so a reservation still
  `CONFIRMED` at `COMPLETED` time is exactly a rider who rode. `0022`'s `report_no_show()` cancels a
  rider's reservation before the ride completes, which correctly excludes a no-show from this count
  without this file needing to know `report_no_show` exists. Idempotent via `completed_rides`' unique
  `(offer_id, member_id)` constraint and `on conflict do nothing`.
- **`record_completed_rides_sweep()`** — internal, finds every `COMPLETED` offer with no
  `completed_rides` row yet and calls `record_completed_ride()` once per offer, each attempt isolated in
  its own `exception when others` block (same isolation as `promote_waitlist_sweep()`, 0022, for the
  same reason: one offer's failure must not abort recording for every other offer in the run).
  Self-correcting across consecutive runs, the same cheap-idempotent-no-op shape as
  `instantiate_recurring_offers()` (0020) and `promote_waitlist_sweep()` (0022) once nothing is left to
  record.

**Neither function ever writes `offers.state`, `offers.revision`, or `reservations.state`.** Because
`COMPLETED` is terminal, the offer row this sweep reads cannot change under it — there is no state
machine to bypass, because no state change is being made at all, only a read of an already-terminal
offer and inserts into a brand-new table. This is a strictly narrower footprint than D-72's promotion
sweep, which did have to reach `apply_offer_transition()` because it was creating new reservations. Same
reasoning as `0008`/`0015`/`0017`/`0020`/`0022`'s own headers for why the sweep's schedule is not in this
migration: scheduling is a `supabase/operations/` concern, target-specific, not something every preview
branch should replay.

### `app_settings` — moderator-tunable, with no client UPDATE policy

Sluglines-AI's `app_settings` ships a moderator-checked RLS `UPDATE` policy
(`app_settings_update_moderator`, gated on `is_moderator()`). R4 ("no insert/update/delete/all policy on
any new table, for any role — client writes must go through a SECURITY DEFINER function") has no
carve-out for a moderator-checked update any more than it did for Sluglines-AI's own "no cross-cutting
effects" waitlist-leave policy D-72 already declined — so `0023` ships `set_app_setting()`, a SECURITY
DEFINER function that re-checks `caller_is_moderator()` itself before writing, and the table carries a
select-only policy. That select policy uses `using (auth.uid() is not null)` rather than `using (true)` —
R6 forbids the literal unconditional predicate; `to authenticated` already excludes anonymous callers,
and this states the real predicate (a live authenticated session) rather than letting the role clause
carry the whole meaning silently — the same idiom `0011`'s `ai_kill_switches_select_authenticated` and
`0018`'s stops read policy already use.

### `completed_rides` RLS posture

Default-deny, unchanged from every other file in this harness: RLS on, revoked from `anon` and
`authenticated`, `select` granted back to `authenticated` only. Two policies — own (`member_id =
auth.uid()`) and moderator (`caller_is_moderator()`) — matching `offer_waitlist`/`no_show_reports`'
(0021) own posture of member-visible-to-self plus moderator-visible-to-all. No insert/update/delete
policy exists; `record_completed_ride()`, reached only from the sweep, is the only writer.

### The dashboard summary — moderator-only, and adapted to tables that actually exist

`get_dashboard_summary(p_location_id)` (0024) is SECURITY DEFINER (it must aggregate across every
member's rows the same way `get_leaderboard()` does), pins `search_path`, is revoked from `PUBLIC` and
granted execute to `authenticated` only — it self-checks `caller_is_moderator()` inside and raises for
anyone else, never filtering silently. `is_moderator()` → `caller_is_moderator()`, same as every other
Option B slice.

Sluglines-AI's source aggregates a sixth column, `open_moderation_reports`, from a `moderation_reports`
table. **That table does not exist anywhere in this repo's migrations** — no moderation-report queue has
been transplanted; it was never part of issue #90's four-feature list. Rather than reference a table
this repo doesn't have, that column is replaced with `active_waitlist_entries`, sourced from `0021`'s
`offer_waitlist` — a table that does exist and is exactly the kind of operational signal ("how much
unmet demand is queued right now") a moderator dashboard exists to surface. The other five columns map
onto tables this repo actually has: `offers` (active-state count, 0002), `completed_rides` (today's
count, 0023, this slice), `incidents` (open count, 0014), `lostfound_items` (active count, 0016),
`presence_checkins` (current count — `count(*)`, not `sum(party_size)`: 0001's `presence_checkins` is
one row per member, not per party, unlike the source's schema).

### Tests

`tests/leaderboard-dashboard-schema.test.mjs` (new): static RLS/grant/shape checks for both migrations
in the style of `tests/waitlist-eta-noshow-schema.test.mjs`, plus the review-critical assertions —
`record_completed_ride()` requires the offer already be `COMPLETED`, never writes `offers` or
`reservations`, never calls `apply_offer_transition()`, is idempotent via `on conflict`, and credits only
`CONFIRMED` reservations; `record_completed_rides_sweep()` isolates each offer's failure; no
`cron.schedule` anywhere; `get_leaderboard()` returns no raw `display_name` column; `set_app_setting()`
checks `caller_is_moderator()` and no client-facing `app_settings_update_moderator` policy exists;
`get_dashboard_summary()` gates on `caller_is_moderator()` and raises, aggregates over exactly the six
tables that exist in this repo, and never references `moderation_reports`.

### Baseline N

Adding `tests/leaderboard-dashboard-schema.test.mjs` moves `N` from 46 files / 1,443 assertions (D-72) to
**47 test files / 1,501 assertion call sites**. The `Docs/consolidated-architecture.md` header is updated
in this same change; `tests/baseline-n.test.mjs` enforces the two stay in agreement.

### Gates

`npm run build` (all routes compile), `npm run test` (47 files, all green), `npm run lint` (0 errors —
the 2 pre-existing config-file warnings are unrelated to this change), `npm run typecheck` (clean),
`npm run sql:check` (**24 contiguous migrations, 471 statements, 0 violations**). Both migrations carry
`APPLIED: no`; nothing was applied to any database. `0002`/`0003` were not edited.

### What this entry does not claim

No live database was touched. No RLS behaviour is verified beyond the static `sql-lint`/
`sql-migration-harness`/`leaderboard-dashboard-schema` proofs every migration in this directory gets; a
live-RLS pass for `0023`/`0024` is owed the same way D-23 already states for every other migration. No API
route was wired: `tests/api-routes.test.mjs`/`src/lib/api/deferred-endpoints.ts` name no leaderboard or
dashboard route among rev. 5.3 §8 M3's API surface at all — the tripwire the task asked to check for
simply does not exist for this slice, so nothing was due to be un-deferred. `record_completed_rides_sweep()`
and `promote_waitlist_sweep()` (0022) are both unscheduled — actually wiring either into
`supabase/operations/` is future work for whichever session applies these migrations.

**Status:** DONE — Option B slice 6, the last slice this issue named. **Issue #90 is CLOSED**: incidents
(`0014`/`0015`), lost & found (`0016`/`0017`), transit stops (`0018`), recurring offers
(`0019`/`0020`), waitlist/ETA/no-show (`0021`/`0022`), and ride history/leaderboard/dashboard
(`0023`/`0024`) are all transplanted, and all eight of `src/lib/ai/tools.ts`'s AI tools have a live
database backing them. Every migration in the `0014`–`0024` range carries `APPLIED: no`; none of this
work has touched a live database, and applying it remains a deliberate, separately authorised act per
`supabase/migrations/README.md`.

---

## D-74 — SECURITY FIX: anon/authenticated could execute internal SECURITY DEFINER functions. `0025`, hardens `scripts/sql-lint.mjs` (R12)

**Date:** 2026-09-02
**Scope:** `supabase/migrations/0025_lock_down_definer_functions.sql` (new), `scripts/sql-lint.mjs` (new
rule R12), `supabase/migrations/README.md` (R12 documented), `tests/sql-migration-harness.test.mjs`
(R12 negative fixtures), `tests/live-definer-grants.test.mjs` (new), `tests/lock-down-definer-functions.test.mjs`
(new), and the baseline-N header in `Docs/consolidated-architecture.md`.

### The finding

Applying `0011`–`0024` to the preview branch (`xqonrogwwytkmqfinszp`) and running the live suite failed:
`tests/live-rate-limit.test.mjs` — "anon must be refused; the call unexpectedly succeeded". Ten internal
/ service-only `SECURITY DEFINER` functions were reachable by `anon` and `authenticated`:
`rate_limit_hit`, `rate_limit_sweep`, `offer_create_for_member`, `offer_reserve_seat_for_member`,
`instantiate_recurring_offers`, `promote_waitlist_sweep`, `record_completed_ride`,
`record_completed_rides_sweep`, `expire_stale_incidents`, `expire_stale_lostfound_items` — none of them
meant to be called by anything except another `SECURITY DEFINER` function (running as the owner) or the
`pg_cron` scheduler (also the owner), except `rate_limit_hit`, meant for `service_role` only. Because
each is `SECURITY DEFINER`, an anonymous PostgREST RPC call runs with the owner's privileges and bypasses
RLS entirely: `offer_create_for_member`/`offer_reserve_seat_for_member` take an explicit actor id, so an
anon caller could forge rides as any member; `rate_limit_hit` takes caller-supplied `p_max`/`p_window_ms`,
so an anon caller could defeat or weaponise its own rate limit.

### Root cause

Every migration through `0024` secures its `SECURITY DEFINER` functions with
`revoke all on function ... from public;` alone (`scripts/sql-lint.mjs` R9). On a Supabase project,
`anon` and `authenticated` are **not** the `PUBLIC` pseudo-role — Supabase's own default privileges grant
them `EXECUTE` directly on every new function created in the `public` schema, independent of whatever
`PUBLIC` holds. `revoke ... from public` never touches that grant, so a function intended for "nobody" or
"service_role only" stayed reachable the whole time. `sql:check` R9 passed regardless, because it has no
database connection and only proves the shape "a `revoke ... from public` statement exists" — it cannot
model Supabase's default role grants (`supabase/migrations/README.md`, "Known limits").

### Scope grew from 10 to 18 functions once the fix was generalised into a rule

Rather than write ten one-off revokes, this session generalised the check into `sql-lint.mjs` R12: every
`SECURITY DEFINER` function **not** granted to `authenticated` must be explicitly revoked from both `anon`
and `authenticated`, somewhere in the migration sequence (see `scripts/sql-lint.mjs` and
`supabase/migrations/README.md` for the rule). Running R12 over the *entire* tree — not just `0011`–`0024`
— surfaced **8 more functions with the identical gap**, going back to `0001`/`0002`:

| function | migration | already applied to |
|---|---|---|
| `record_audit_event`, `handle_new_member`, `sweep_expired_presence` | `0001` | **production** (`bwpguotjzczmieeepczf`) |
| `claim_offer_operation`, `complete_offer_operation`, `apply_offer_transition`, `offer_expire_sweep` | `0002`/`0003` | **production** |
| `promote_from_waitlist` | `0022` | preview only |

**`0001` and `0002` are already applied to production.** This is not a preview-only, pre-apply risk the
way the original 10 are — it is a live production exposure today, independent of whether `0011`–`0024`
ever ship. Closing it is not scope creep; it is the same root cause, followed to every migration it
actually touches, which is exactly what asking "does R9 alone prove this" for the *whole* tree — not just
the ten functions a single live-test failure happened to name — was always going to find. `0025` therefore
revokes `anon, authenticated` from all 18, explicitly, in one new forward-only migration, without editing
`0001`–`0024`. `claim_offer_operation`/`complete_offer_operation`/`apply_offer_transition` are called only
from other `SECURITY DEFINER` functions in `0002`/`0003` (which run as the functions' owner and so need no
`EXECUTE` grant of their own — object owners bypass privilege checks on their own objects), so revoking
`anon`/`authenticated` changes nothing about how `offer_create`/`offer_advance`/etc. call them internally.
`rate_limit_hit` keeps its existing `service_role` grant (`0012`); every other function goes to nobody.

### `scripts/sql-lint.mjs` R12

New rule, evaluated across the whole migration sequence rather than per-file (same cross-file shape R9/R11
already use): a `SECURITY DEFINER` function not granted to `authenticated` must be revoked from `anon` and
`authenticated` explicitly, by the migration that creates it **or a later one** — the mechanism that lets
`0025` satisfy R12 for every function `0011`–`0024` (and `0001`/`0002`/`0022`) left open, without editing
any of those files. A function granted to `authenticated` is exempt (the legitimate client entry point,
governed by R10 instead). `tests/sql-migration-harness.test.mjs` gained three fixtures: R12 firing on a
`security definer` function revoked only from `public`, R12 satisfied when the revoke lands in a *later*
migration than the creating one, and R12 not firing on a function granted to `authenticated`. The
pre-existing R8/R9 fixture (`0001_loose_fn.sql`) now also trips R12, correctly — it was never revoked from
anon/authenticated either — so its expected-rules assertion grew from `['R8', 'R9']` to `['R12', 'R8', 'R9']`.
`supabase/migrations/README.md`'s rules table and "Adding a migration" checklist are updated to describe
R12 and the internal-function case step 4 didn't previously cover.

### Live proof: `tests/live-definer-grants.test.mjs`

Same shape as `live-rls.test.mjs`/`live-rate-limit.test.mjs` (skips without `.env.preview.local`, refuses
production). It asserts anon refusal for all 18 functions, requiring specifically SQLSTATE `42501`
(permission denied) rather than any error — the first draft accepted any error and that was wrong: with
`EXECUTE` still granted, several of these functions "fail" on an unrelated business error (a foreign key
on a random dummy id, an idempotency-claim miss) that reads like a refusal but proves nothing about the
grant. Run against the **unpatched** preview branch (which already carried `0011`–`0024` and had
`.env.preview.local` from the session that produced this finding), the tightened test correctly failed
red on 17 of 18 functions — real, live confirmation of the vulnerability across the full widened set, not
just the original 10. (The 18th, `handle_new_member`, returns `trigger`, a pseudo-type PostgREST's schema
cache never exposes as an RPC target regardless of grants — `PGRST202`, not `42501` — so it is asserted
separately, by any-error, with that exception documented inline.) It also re-confirms `rate_limit_hit`
stays callable by `service_role` after `0025`. `tests/lock-down-definer-functions.test.mjs` is the static
counterpart: no DB, asserts `0025` contains exactly 18 `revoke_function` statements, each with the exact
signature and exactly `{anon, authenticated}` as roles, that `service_role` is never touched, and that the
whole `0001`–`0025` tree lints clean.

**A side effect of running the live test against the still-unpatched preview** (both while developing it
and on every subsequent `npm run test` in this session, since the vulnerability isn't actually closed until
a future session applies `0025`): several of the still-exploitable functions actually execute as anon each
time (sweeps that are no-ops on this near-empty branch, an `audit_events` row, an `offer_idempotency_keys`
row, a `rate_limit_windows` row, per run). `offer_idempotency_keys`/`rate_limit_windows` rows were deleted
with `service_role` after every run this session made. `audit_events` is append-only by its own trigger
(`audit_events_append_only`, `0001`) and rejects `DELETE` even for `service_role` — by design — so 5 test
rows (`entity_type = 'test'`) remain permanently in the preview branch's `audit_events` table as of this
entry (one per red run of the live suite this session). Low-stakes on a rehearsal database and not
reachable any other way, but noted here rather than left silent. This stops accumulating the moment `0025`
is applied: every one of the 18 calls then fails at the permission check, before touching any table.

### Applied-state note

Migrations `0011`–`0024` were applied to preview `xqonrogwwytkmqfinszp` on 2026-09-02, ahead of this fix,
which is what surfaced the finding. Their `APPLIED:` header lines still say `no` in the repo — per
`supabase/migrations/README.md`, that line is changed only by the session that actually applies a file, so
this session (which did not apply anything) leaves them alone rather than asserting a state it didn't
create. This entry is that record instead. **Production (`bwpguotjzczmieeepczf`) remains at `0001`–`0010`,
untouched by this session**, and — per the same finding — **must not receive `0011`–`0024` until `0025` is
included in the same apply**, or production would gain the identical anon-exec hole `0025` exists to
close. `0025` itself carries `APPLIED: no`; applying it (to preview, to re-run the live suite, and
eventually to production alongside `0011`–`0024`) is the next session's authorised act, not this one's.

### Gates

`npm run build`, `npm run lint`, `npm run typecheck`, `npm run sql:check` (25 contiguous migrations, R12
included, 0 violations). `npm run test`: baseline N is now **49 test files / 1,521 assertion call sites**
(from 47/1,501, D-73) — `tests/baseline-n.test.mjs` and the `Docs/consolidated-architecture.md` header
agree. `tests/live-rate-limit.test.mjs` and `tests/live-definer-grants.test.mjs` are the two files in the
suite that reach a live database when `.env.preview.local` is present, which it is in this worktree (left
over from the session that produced the finding): both **currently fail**, correctly, against the
unpatched preview — they will turn green once a future session applies `0025`. Every other file is green.

### What this entry does not claim

No production database was touched, queried for writes, or had any grant changed. `0025` was not applied
to preview or production by this session — the live evidence above comes from probing the *already*
unpatched preview with read/RPC calls, not from applying anything. `0001`–`0024` were not edited.

---

## D-75 — Migrations `0011`–`0025` applied to the preview branch; headers updated

**Date:** 2026-09-02
**Target:** preview branch `phase-3-4-staging` (project ref `xqonrogwwytkmqfinszp`). **Production
`bwpguotjzczmieeepczf` was NOT touched.**

**Decision:** the orchestration session that landed the AI-runtime, rate-limiter, transit/external, and
Option B feature slices (issues #3/#8/#9/#13/#55/#56/#77 and #90) plus the `0025` security fix (D-74)
applied `0011`–`0025` to the preview branch, in order, each in its own transaction, and updated each
file's `APPLIED:` header from `no` to `preview` with a `TARGET:` line naming the ref and the date.

**Why:** rev. 5.3 §12 / the migrations README make preview the rehearsal target and the home of the live
RLS suite. Applying there is what turns `tests/live-rls.test.mjs` and `tests/live-definer-grants.test.mjs`
from silent-skips into real evidence. It is also how D-74's anon-exec vulnerability was found and then
verified closed.

**Evidence:**
- Applied via a guarded `pg`-client script that refuses any connection string not naming
  `xqonrogwwytkmqfinszp` (and aborts if it names the production ref). 14 files 0011–0024 applied OK, then
  0025 applied OK.
- Post-apply probe: anon/authenticated `execute` privilege on all 18 SECURITY DEFINER functions D-74
  names = **0 of 18** (was 18/18 before 0025).
- Full suite with preview credentials present: **all green**, including `live-rls` and the new
  `live-definer-grants` anon-refusal suite.

**Header edits are comment-only** (README's bounded carve-out): `sql-lint`'s statement count is unmoved
at 489, and `tests/sql-migration-harness.test.mjs` passes with the new `APPLIED: preview` + dated `TARGET`
lines and the monotonic-rank rule (0001–0010 remain `production`; 0011–0025 are `preview`; preview ≤
production holds).

**Production remains exposed to D-74** until `0025` is applied there. Production apply of `0011`–`0025`
is a separate, owner-authorised act (D-41 pattern) and **must include `0025`** — see
`Temp/Sluglines/SECURITY-FINDING-definer-anon-grants.md` and the `#90` / D-74 records.

**Status:** DONE for preview. Production apply of 0011–0025 (with 0025) is PENDING owner authorisation.

---

## D-76 — The D-74 anon-exec hole is CLOSED on production (0025 subset applied)

**Date:** 2026-09-03
**Target:** production `bwpguotjzczmieeepczf`. Applied under **explicit owner authorisation** given this
session ("apply 0025 to production", option 1: the 0025 subset that exists in production).

**Decision:** the 7 SECURITY DEFINER functions that D-74 identified as anon/authenticated-executable AND
that are live in production (from `0001`/`0002`/`0003`) were revoked from `anon` and `authenticated`, using
statements byte-identical to `0025_lock_down_definer_functions.sql`, in one transaction.

Functions locked down (production identity signatures):
- `apply_offer_transition(uuid,text,integer,uuid,text,text,integer,integer)`
- `claim_offer_operation(uuid,text,uuid,text)`
- `complete_offer_operation(uuid,text,uuid,integer)`
- `handle_new_member()`
- `offer_expire_sweep()`
- `record_audit_event(uuid,text,text,uuid,jsonb)`
- `sweep_expired_presence()`

**Evidence (read-only probes against production, before and after):**
- Before: all 7 = anon `true`, authenticated `true` (the live exposure).
- After: all 7 = anon `false`, authenticated `false`.
- Client entry points unaffected: `offer_create`, `offer_publish`, `offer_reserve_seat`, `offer_release_seat`,
  `offer_cancel`, `offer_confirm`, `offer_advance`, `presence_checkin`, `presence_clear`, `set_display_name`,
  `set_home_spot`, `get_public_spot_counts`, `get_public_location` all retain `authenticated = true`. The app
  is unbroken; only the internal/definer functions were closed.

**Method:** `supabase link --project-ref bwpguotjzczmieeepczf` (CLI was already authenticated), then
`supabase db query --linked --file <7-revoke transaction>`, then unlinked. Pure `revoke` statements — no
data touched, reversible by re-granting. The applied file is `Temp/Sluglines/prod-0025-subset.sql`.

**Scope boundary — deliberately NOT done:** the other 11 functions `0025` revokes belong to `0011`–`0024`,
which are NOT applied to production (production has `0001`–`0010` only). Their revokes were excluded because
the functions don't exist there yet. The full `0011`–`0025` production apply (all features + the complete
0025) remains a separate, later, owner-authorised act — and should follow enabling PITR (#49). When it runs,
`0025` in full supersedes this subset (re-revoking the same 7 is a harmless no-op).

**Migration file headers unchanged:** `0025`'s header stays `APPLIED: preview`. This subset apply is a
targeted security remediation of already-live functions, recorded here rather than by flipping `0025` to
`production` — because `0025` as a whole (all 18) has not been applied to production, only its 7-function
intersection with production's current schema. Flipping the header would misstate the record.

**Status:** DONE. Production no longer exposes the D-74 functions to anon/authenticated. Full `0011`–`0025`
production apply remains PENDING (owner-authorised, post-PITR).

---

## D-77 — Migrations `0011`–`0025` applied to PRODUCTION (full batch)

**Date:** 2026-09-03
**Target:** production `bwpguotjzczmieeepczf`. Applied under **explicit owner authorisation** given this
session, with **PITR confirmed enabled** beforehand (the §0 precondition of the apply plan).

**Decision:** the full feature + hardening batch `0011`–`0025` — AI runtime (#3/#8/#9/#13/#56), durable
rate limiter (#55), transit/external content (#77), and all Option B features (#90: incidents, lost&found,
transit stops, recurring offers, waitlist/ETA/no-show, leaderboard, dashboard), plus the complete `0025`
lockdown (D-74) — was applied to production, in ascending ordinal, one file per transaction, stopping on
any error. This supersedes the D-76 subset (which had closed the 7-function intersection early); `0025` in
full re-revokes those 7 as a harmless no-op and adds the remaining 11.

**Method:** `supabase link --project-ref bwpguotjzczmieeepczf`, then `supabase db query --linked --file`
per migration 0011→0025 in order, then `supabase unlink`. Rehearsed identically on preview (D-75).

**Verification (read-only probes against production, post-apply):**
- **17/17** new tables present (`agent_traces, agent_tool_calls, ai_kill_switches, rate_limit_windows,
  incidents, incident_confirmations, lostfound_items, lostfound_claims, lostfound_messages, stops,
  recurring_offer_templates, recurring_offer_skips, offer_waitlist, eta_updates, no_show_reports,
  completed_rides, app_settings`).
- **RLS on:** 17/17.
- **Security:** all **18** internal SECURITY DEFINER functions report anon=false, authenticated=false (0/18
  callable by either). The D-74 hole is now closed for the full function set, not just the D-76 subset.
- **Client entry points intact:** 11/11 sampled (offer_create, offer_publish, offer_reserve_seat,
  presence_checkin, report_incident, create_lostfound_claim, create_recurring_offer,
  skip_recurring_offer_occurrence, get_leaderboard, get_dashboard_summary, set_app_setting) retain
  `authenticated` execute. App unbroken.
- **Seeds:** ai_kill_switches = 9 (global + 8 tools), locations transit content = 40 spots, external links =
  35 spots (matches D-69), app_settings = 2, stops = 0 (empty by design, D-70).
- **Public site:** production Vercel deployment responds (HTTP 302 → the #47 SSO auth gate, a pre-existing
  deployment-protection config, NOT a regression from this apply).

**Headers:** `0011`–`0025` flipped `APPLIED: preview` → `APPLIED: production` with a dated `TARGET` line;
`0013` via its generator (`scripts/seed-locations.mjs`) then regenerated. The two `APPLIED:` assertions
relaxed in D-75 (`lock-down-definer-functions.test.mjs`, `spot-locations-directory.test.mjs`) now accept
`production`. `tests/sql-migration-harness.test.mjs` monotonic-rank rule holds — the whole sequence
`0001`–`0025` is now `production`.

**Still deferred (NOT part of this apply):** scheduling the new sweep functions
(`instantiate_recurring_offers`, `expire_stale_incidents`, `expire_stale_lostfound_items`,
`promote_waitlist_sweep`, `record_completed_rides_sweep`) is a separate ops step — a new
`supabase/operations/` file, per the 0008/D-46 precedent — because scheduling is target-specific, not
schema. Until it runs, those features exist but their time-driven behaviour does not fire. `pg_cron` is
already installed on production (D-46). This is the next action for the pilot.

**Status:** DONE. Production is at `0001`–`0025`, all applied. The D-74 vulnerability is fully closed.
Feature-sweep scheduling is the remaining ops step before the features are operationally live.

---

## D-78 — D-13 reconciled: M1–M4 stayed a rebuild; the AI layer and six Option B schema slices were a verbal-directive transplant, never separately decided

**Date:** 2026-09-05

### The contradiction

D-13 (2026-08-14, DECIDED) is unambiguous: **"the application core is rebuilt inside the
`sluglines` repo from the rev. 5.3 specification. `Sluglines-AI`'s code is **not** transplanted."**
Its first consequence states it as a commitment, not an aspiration: *"no file is copied into this
repo as implementation."*

D-65 (2026-09-02) transplants the AI runtime — `src/lib/ai/**`,
`0011_agent_traces_and_kill_switches.sql`, the `/api/agent` route — "adapted from"
`Sluglines-AI`. D-68 through D-73 (2026-09-02–03, "Option B slices 1–6") then transplant six more
schema slices the same way: incidents (D-68, `0014`/`0015`), lost & found (D-69, `0016`/`0017`), a
`stops` lookup for transit (D-70, `0018`), recurring offers (D-71, `0019`/`0020`), waitlist/ETA/
no-show (D-72, `0021`/`0022`), and ride history/leaderboard/moderator dashboard (D-73,
`0023`/`0024`). D-68, D-69 and D-70 use the word "transplanted" in their own titles.

Each of these seven entries frames itself as "adapted from, not copied from" `Sluglines-AI` —
technically inside D-13's letter, which permits reading `Sluglines-AI` for design intent. But in
substance, migration `0011` and `0014`–`0024`, an entire AI agent layer, and most of the product
surface beyond the M1–M4 core did originate as `Sluglines-AI` schema and code, restated rather than
designed fresh from rev. 5.3/6. That is what D-13 committed not to do, and no entry between D-13 and
D-65 revisits or narrows that commitment before it was acted against.

### The verbal directive, and why it was never a decision

D-65's own text supplies the authorisation it acted on: *"The user directive is explicit: 'all
files from sluglines-ai should be merged and sluglines will be the only repo.'"* That sentence is
the entire record of it — it is quoted as justification inside D-65, and it is not itself an entry
in this file. This file's own header states "nothing is inferred" and requires a decision to record
evidence and a status; a directive quoted in passing inside the entry that acts on it, with no
antecedent entry weighing it against D-13, does not meet that bar. D-13 was never reopened, amended,
or superseded in writing before D-65 executed against its opposite.

### Resolution

**D-13 is narrowed, not retired.** Its rebuild claim held, and still holds, for the M1–M4 core —
directory (M1), identity (M2), the ride-coordinator state machine (M3), and presence (M4):
`supabase/migrations/0001`–`0010`, `lib/domain`, the identity and offer-state-machine code, all
built from the rev. 5.3/6 specification with no `Sluglines-AI` file copied in, exactly as D-13
committed. Read D-13 from 2026-09-05 forward as scoped to that core only.

**D-65 and D-68–D-73 stand as their own lineage**: a later, separate transplant of the AI layer and
six Option B schema slices, authorised by the verbal directive quoted above rather than by a
decision entry that reconciled it with D-13 at the time. This entry is that reconciliation, written
after the fact. It does not undo any of those migrations or unship any code — D-77 already recorded
all of `0011`–`0025` as applied to production — it corrects the record of *why* they exist and
closes the gap between what D-13 promised and what actually happened.

**Status:** ADOPTED. D-13 is narrowed to the M1–M4 core effective this entry. `AGENTS.md`'s opening
paragraph is corrected in the same change (PR 1, `fix/public-surface-honesty`) to stop asserting the
whole application core is rebuilt-not-transplanted.

## D-79 — SECURITY FIX: D-74/R12's own exemption left 46 SECURITY DEFINER functions anon-reachable, including a member-directory leak (`get_leaderboard`). `0026` (written, NOT applied), hardens `scripts/sql-lint.mjs` (R12)

**Date:** 2026-09-05
**Scope:** `supabase/migrations/0026_revoke_anon_execute.sql` (new, **not applied to any target**),
`scripts/sql-lint.mjs` (R12 rewritten), `supabase/migrations/README.md` (R12 section and "Adding a
migration" updated, an overload-blindness limit note broadened), `tests/sql-migration-harness.test.mjs`
(the R12 fixture that locked in the old exemption rewritten to three fixtures), `tests/lock-down-definer-functions.test.mjs`
(extended to cover `0026`), and the baseline-N header in `Docs/consolidated-architecture.md`.

### D-77's "fully closed" was true of 18 functions, not of the tree

D-77 states "the D-74 vulnerability is fully closed" after applying `0025` to production. That is
correct **for the 18 functions `0025` revokes**. It is not correct for the tree: `0025`'s own R12 rule
(`scripts/sql-lint.mjs`) reads "every SECURITY DEFINER function **not** granted to `authenticated` must
be revoked from anon and authenticated" and exempts a function granted to `authenticated` outright, on
the stated premise that it is "the legitimate client entry point (RLS/actor checks live inside it)".
That premise is a claim about the function's *body*. R12 never inspected the body — only the grant
statement. **46 more SECURITY DEFINER functions in this tree carry `grant execute ... to authenticated`
and nothing else**, and R12 called every one of them clean by construction, regardless of what their
bodies actually did.

### The finding: `get_leaderboard` has no authorization check at all

`public.get_leaderboard(uuid)` (`0023_ride_history_leaderboard.sql:375-401`) is `SECURITY DEFINER`
**specifically so it can bypass** `completed_rides`' RLS restriction to `member_id = auth.uid()` — its
own file header says so (`0023:367-374`). Its body contains **no `auth.uid()` reference, no null check,
and no `caller_is_moderator()` call.** Its only protection was
`grant execute on function public.get_leaderboard(uuid) to authenticated`, which `0025`'s own header
(lines 17-22) already documents as insufficient on Supabase: `anon` and `authenticated` are not the
`PUBLIC` pseudo-role there, so Supabase's own default privileges hand `anon` `EXECUTE` on every new
`public`-schema function independent of whatever `PUBLIC` holds, and `revoke ... from public` never
touches that grant.

Concretely: the public anon key (shipped to every browser) plus any `location_id` UUID was enough to
pull one row per member who ever completed a ride at that lot — `member_id`, a partially masked real
name, ride count, cumulative savings. Iterating the 41 active spots (`/api/health`) yields a member
roster keyed by physical commuter lot — exactly the "member directory" rev. 5.3's product invariant
(`0001:80-84`) says must not exist. `get_dashboard_summary` (`0024:65-70`), shipped in the *same* slice,
DOES gate on `caller_is_moderator()`. The inconsistency between two functions in one PR is the bug, and
it is exactly the shape a rule that checks grants instead of bodies cannot catch.

Two more functions carry the identical shape with a smaller payload: `ai_global_turn_count_today()`
(`0011:376-390`, no `auth.uid()` at all — leaks the global daily AI usage counter to anyone holding the
anon key) and `ai_skill_enabled(text)` (`0011:269-281`, no `auth.uid()` — leaks which AI kill switches
are on).

### Why `tests/lock-down-definer-functions.test.mjs` and `sql:check` did not catch this

The test hardcoded `LOCKED_DOWN_FUNCTIONS.length === 18` and its own "tree lints clean" check ran
against the *old* R12, which is precisely the rule with the gap — a test asserting a flawed rule finds
nothing wrong, by construction. `sql:check` passed on every run since `0025` landed for the same reason.
Neither tool was lying; both were checking a property ("granted to authenticated ⇒ safe") that was never
actually verified anywhere in this codebase.

### Enumeration: 46 functions, computed, not counted by hand

Every function `0026` revokes from `anon` was produced by running `scripts/sql-lint.mjs`'s own
`loadMigrations`/`classifyStatement` over `supabase/migrations/*.sql` and taking the set difference: every
`SECURITY DEFINER` function (`create_function` with `securityDefiner: true`) that also has a
`grant execute ... to authenticated` statement and does **not** already have a `revoke ... from anon`
statement anywhere in the sequence. Four functions are excluded from that set even though they match the
shape — `get_public_spot_counts`, `get_public_open_offer_counts`, `get_scheduled_job_health`,
`get_public_location` — because they are also explicitly granted to `anon`
(`scripts/sql-lint.mjs`'s `ANON_CALLABLE_FUNCTIONS`, R10's own carve-out for rev. 5.3 sec.8 M1's public
aggregates and the `/api/health` probe); revoking `anon` from those would break the public surface, not
fix a hole. `tests/lock-down-definer-functions.test.mjs` re-runs this exact computation and asserts it
against `0026`'s actual `revoke_function` statements, so the enumeration and the migration cannot drift
apart silently. The 46, by originating migration: `0001` (3), `0002` (12), `0006` (1), `0011` (4),
`0015` (4), `0016` (3), `0017` (7), `0020` (5), `0022` (4), `0023` (2), `0024` (1).

`revoke` is overload-sensitive — a mismatched argument list silently no-ops instead of erroring
(`supabase/migrations/README.md:101`) — so every `revoke` in `0026` carries the exact identity argument
list its function's own `grant execute` statement uses, not a hand-typed guess.

### `get_leaderboard`'s scoping decision

Beyond the minimum (reject if `auth.uid()` is null), `get_leaderboard` now also rejects unless
`p_location_id` equals the caller's own `members.location_id`. An authentication-only fix would still
let any signed-in member enumerate every OTHER lot's roster by varying `p_location_id` — the 41-spot
enumeration risk the finding describes does not care whether the caller is anonymous or merely a member
with no reason to see a different lot's names. Scoping to the caller's own home spot removes the
"roster keyed by physical location" shape itself rather than just gating it behind a login. A moderator
bypass (letting `caller_is_moderator()` see any lot, matching `get_dashboard_summary`'s pattern) was
considered and declined: `get_dashboard_summary` already gives moderators a cross-location view with no
member identities in it, and extending moderator reach to per-member-identified rosters across every lot
is a larger grant than this fix needs to make — nothing in the finding asked for it, and it is an easy
follow-up if a real moderator workflow needs it later.

`ai_global_turn_count_today()` and `ai_skill_enabled(text)` get the minimum only: neither took a
member-scoped argument before this fix and neither does now, so there is nothing to scope beyond
"a live session exists" — the same reasoning `0011`'s own header already gives for why neither function
takes a `p_member_id` argument (a global counter has no member dimension to leak by member, and the
per-member counter already reads `auth.uid()` for the *count*, just never checked it for null).

### `scripts/sql-lint.mjs` R12, rewritten

R12 no longer treats "granted to `authenticated`" as sufficient by itself. A `SECURITY DEFINER` function
granted to `authenticated` must now carry **either** an explicit `revoke ... from anon` **or** a detected
`auth.uid()` call in its most recent body (a later `create or replace`, in a later migration, supersedes
an earlier body — the same "0025 can close a gap 0011 left open" cross-file evaluation R12 already used).
`ANON_CALLABLE_FUNCTIONS` (R10's own allowlist) is exempted from this new check, since those functions
are deliberately anon-callable and forcing an anon revoke onto them would be a false positive, not a fix.
The `auth.uid()` guard is a text match, not control-flow analysis — documented as a new "Known limits"
bullet in `supabase/migrations/README.md` alongside the existing "shape, not semantics" caveat, along
with the concrete case it misses: `get_dashboard_summary` calls `caller_is_moderator()`, which does check
`auth.uid()`, just not in `get_dashboard_summary`'s own body, so it passes R12 only via the explicit-revoke
branch (which `0026` also gives it), never the guard branch.

Overload-blindness (`supabase/migrations/README.md`, "Known limits") was **not** addressed. R9, R10 and
R12 all key their internal maps by qualified function name alone, ignoring argument lists — a
pre-existing gap this session inherited rather than introduced. No function in this tree is currently
overloaded, so the gap is latent, not exploited; fixing it means re-keying every one of those maps by
full signature, which is a larger, separable change from closing the specific anon-exec hole this entry
records. Left as a noted follow-up rather than folded in here.

`tests/sql-migration-harness.test.mjs`'s single `definerGrantedToAuthenticated` fixture — which asserted
**zero** violations for a granted-to-authenticated function with no revoke and no guard — was exactly the
old, wrong behavior encoded as a test. It is replaced with four fixtures: granted + unguarded +
unrevoked fires R12; granted + revoked-from-anon passes; granted + `auth.uid()`-guarded passes; and an
`ANON_CALLABLE_FUNCTIONS` entry passes without either. `tests/lock-down-definer-functions.test.mjs` gained
a section asserting `0026` exists, is `APPLIED: no`, carries no `TARGET` line, re-creates exactly the
three named functions (still `SECURITY DEFINER`, still pinning `search_path`, each provably referencing
`auth.uid()` and raising `42501`), that `get_leaderboard`'s guard specifically checks
`p_location_id` against the caller's own `members.location_id`, that the 46-function enumeration computed
independently matches `0026`'s actual revokes exactly, that none of the 46 loses its `authenticated`
grant, that the `alter default privileges` statement is present, and that `0011`/`0023`/`0025` remain
unedited.

### What `0026` does not do

It does not edit `0011`, `0023`, `0025`, or any other file marked `APPLIED: production` — append-only,
per `supabase/migrations/README.md`. It creates no table. It revokes nothing from `authenticated`: every
one of the 46 functions stays exactly as callable by a signed-in member as before this migration; only
anon-reachability is closed. `rate_limit_hit`'s `service_role` grant is untouched and not referenced —
`0025` already covers it.

### Gates

`npm run sql:check`: 26 contiguous migrations, R12 (rewritten) included, 0 violations — confirmed this is
not a weakened rule by removing `0026` in memory and re-running the same analyser: 4 `R12` violations
reappear (`ai_skill_enabled`, `ai_global_turn_count_today`, `get_leaderboard`, `get_dashboard_summary` —
the fourth catches R12's own text-match limit correctly, since `get_dashboard_summary`'s guard is
delegated to `caller_is_moderator()` rather than inline, and `0026` closes it via the explicit-revoke
branch). `npm run test`: baseline N is now **49 test files / 1,541 assertion call sites** (from 49/1,521,
D-74) — `tests/baseline-n.test.mjs` and the `Docs/consolidated-architecture.md` header agree; `PASS=49
FAIL=0` (the four `live-*` suites skip without preview credentials, as they do outside a session with
`.env.preview.local`, and are not counted as failures). `npm run lint`: 0 errors, 2 pre-existing warnings
in `eslint.config.mjs`/`postcss.config.js`, both unrelated to this change. `npm run typecheck`: clean.
`npm run build`: succeeds (`next build`, 419 static paths, all API routes compiled). `npm run e2e`: 34/34
Playwright specs pass across desktop and mobile Chromium. This worktree had no `node_modules` at session
start (a pre-existing setup gap, not caused by this change); `npm install` was run once, in this worktree
only, before any gate.

### What this entry does not claim

**`0026` is written but NOT applied to any target — not preview, not production.** No production or
preview database was touched, queried, or had any grant changed by this session. Writing the migration is
the whole scope of this change; applying it is a separate, explicitly authorised act, same as `0025`
before it (D-74). Production remains at `0001`–`0025` (D-77) with the 46-function gap this entry
describes still live until `0026` is applied. `0011`, `0023` and `0025` were not edited.

**Status:** `0026` WRITTEN, NOT APPLIED. The 18-function D-74 hole stays closed (D-77, unaffected — this
entry touches no already-applied file). The 46-function gap this entry describes is closed in the
committed SQL and proven by the static analyser and the test suite; it remains live on any database
until a future, explicitly authorised session applies `0026`.

---

## D-80 — The per-IP OTP send cap stays where it already runs, in the route handler; the specified edge-middleware placement is superseded. Issue #118

**Date:** 2026-09-05

**Decision:** §8 M2's "≤10 OTP sends per IP per day" control is enforced by the route-handler
limiters already built and running in `src/lib/api/send-otp-route.ts`. The edge-middleware placement
that §8 M2 and §11 Phase 0 specify for this cap is superseded and will not be built.

**Evidence:**
- `send-otp-route.ts` runs two limiters keyed on `ip:${clientIp(request)}`: `ipDailyLimiter`, an
  in-memory `createFixedWindowLimiter({ max: 10, windowMs: DAY_MS })` pre-check, and
  `durableIpDailyLimiter`, a `createDurableRateLimiter({ max: 10, windowMs: DAY_MS })` backed by the
  `rate_limit_hit()` Postgres function (issue #55, D-45) — a fixed window that coordinates across
  every serverless instance and survives a redeploy. Both apply D-8's daily figure; the durable one
  is the source of truth, the in-memory one a zero-round-trip pre-check in front of it.
- `src/middleware.ts` contains no rate-limiting logic of any kind. Its only concern is the legacy
  URL handler (§8 M1: 301s and the branded 410), and its `matcher` explicitly excludes `api/` — this
  middleware never runs on `/api/auth/send-otp` in the first place.
- PR #112 (merged 2026-09-05T10:36:33Z) made `clientIp()` read the platform-set
  `x-vercel-forwarded-for` header first, falling back to the rightmost `x-forwarded-for` hop, rather
  than the forgeable leftmost entry a client controls. The issue's own blocking precondition — that
  the IP bucketing this cap keys on be trustworthy — is satisfied.

**Reasoning, including the rejected alternative:** building the specified edge-middleware cap was
considered and rejected. The durable limiter coordinates across instances through Postgres, which
Vercel edge middleware cannot easily do — edge functions run per-region with no equivalent low-
latency path back to a stateful store on every request without themselves re-deriving something
like the existing RPC. An edge cap would therefore be *weaker* than what already runs: per-instance,
in-memory, reset on every redeploy — exactly the gap D-45 already recorded and closed for this same
control. Adding it in front of the existing pair would also add a middleware invocation to every
matched request for no gain: a second, weaker cap ahead of a stronger one buys nothing, since the
stronger one still has to run and still has to be correct on its own.

**What this decision does NOT claim:** it does not give `/api/csp-report`, or any future public
endpoint, an inherited rate-limit cap. There is no edge control after this decision, and there was
none of any strength before it, for any route other than `/api/auth/send-otp`. Each endpoint that
needs a cap must adopt a limiter explicitly, the way `send-otp-route.ts` does. This is the one real
thing the edge placement would have bought — a single choke point ahead of every matched route — and
it is being given up knowingly, not overlooked.

**Status:** ADOPTED.

---

## D-81 — C3's instrument is a provider-side billing/usage alert, not the §13 `manual_metrics` path. Issue #119

**Date:** 2026-09-05

### The decision

`Docs/costs.md` C3 sets an alarm threshold of 500 SMS sends/day. The instrument that watches that
threshold is a **provider-side billing/usage alert configured at the SMS provider account** — not
the rev. 5.3 §13 path of `manual_metrics.sms_sends` joining `metrics_weekly` for display on a
moderator dashboard. The `manual_metrics`/`metrics_weekly`/moderator-dashboard machinery is **not
built for this cap** and this entry does not open building it.

### The evidence that there is no instrument today

- `manual_metrics` exists in this repo only as a comment —
  `supabase/migrations/0001_rebuild_foundation.sql:26` lists it alongside `product_events` and
  `metrics_weekly` as a future §8 M10 concern, not as a table. There is no migration that creates it.
- D-11 item 1 already assigned the real work — `0025_product_events.sql` (+ `manual_metrics`,
  `metrics_weekly`) — **DEFERRED**, on the grounds that numbering a migration `0025` would imply a
  sequence that did not exist yet in this repo. That reasoning no longer even applies unmodified:
  the ordinal is now taken by a different, shipped file, `0025_lock_down_definer_functions.sql`
  (D-74/D-77, applied to production). Reusing D-11's plan would require renumbering past `0025`
  under a name that already means something else on production.
- `metrics_weekly` does not exist anywhere in this repo — no migration, no schema reference outside
  `Docs/consolidated-architecture.md`'s own description of the never-built table.
- There is no `/moderator` route under `src/app/` — the string "moderator" appears only in
  `src/app/dashboard/page.tsx` and `src/app/api/agent/route.ts` as ordinary prose/identifiers, not as
  a route segment. rev. 5.3 §13's "alarm rows on the moderator dashboard" has no dashboard to put a
  row on.

### The rejected alternative, and why

Building `manual_metrics` + `metrics_weekly` + a moderator-facing surface to display one weekly
integer is a large amount of schema, RLS and UI machinery for a single number during a pilot with no
SMS provider integrated yet (C3's own Measurement row in `Docs/costs.md` has said this since D-9).
Being in-repo, that machinery is also something a bug or a bad migration in *this* repo could break
or silence without anyone noticing until the weekly review runs. A provider-side account alert needs
no code here at all: it lives at the SMS provider, fires independent of anything this repo's next
commit does, and cannot be defeated by a regression in `sluglines`. For a threshold whose entire job
is catching abuse of a public endpoint, an instrument outside the abuse surface is the stronger
property, not just the cheaper one.

### Why C3 is treated differently from C1/C2

C1 and C2 are both model-spend alarms, and model spend already has a hard backstop: C4
(`src/lib/ai/cost.ts`'s `PER_TURN_COST_CEILING_USD`, enforced mid-loop by `src/lib/ai/agent.ts`, D-65)
stops a runaway turn before it can spend past a fixed ceiling, so an unmonitored C1/C2 degrades
gracefully to "found out at invoice time" rather than to unbounded spend. C3 has no such backstop.
`POST /api/auth/send-otp` is a public, unauthenticated endpoint that spends real money — an SMS
send — per request, gated only by the §8 M2 abuse controls (resend cooldown, verify-attempt caps,
per-IP daily send cap, CAPTCHA) that `Docs/costs.md`'s C3 note already describes as bounding the
abuse rather than eliminating it. §14 risk 11 (SMS-pumping) names this as an automated,
financially-motivated attack, not a hypothetical. A cap that bounds a live, adversarial, per-request
cost with no hard stop behind it is exactly the one that should not sit on an unverified "PENDING"
instrument indefinitely — hence recording the instrument now, even before it is configured.

### What this entry does not claim

**This is a documentation decision, not a working alarm.** No SMS provider is integrated in this
repo yet, so there is nothing to configure the alert against, and configuring the alert and
test-firing it are owner actions at an external provider account — neither can be done from a
session in this repo. C3 is not enforced, wired, or done by this entry. Nothing under `src/`,
`supabase/`, or `tests/` changes.

**Status:** PENDING. The decision made here is *which* instrument C3 uses, not that the instrument
exists. This entry moves to DONE when the provider-side alert is configured at 500 sends/day and has
been test-fired, with that evidence (date, provider, what was observed) recorded on issue #119 —
per `AGENTS.md`'s Definition of Done, an owner-only check that stays open until someone states they
performed it. Issue #119 must close **before or with** issue #52, never after: #52 is what gives
`POST /api/auth/send-otp` the ability to send a real SMS at all (this repo has no provider wired in
yet), and an endpoint that can spend money without any account-level alarm watching it is the
precise gap this entry exists to close before it opens.


---

## D-82 — The pilot corridor's location ids are resolved by slug per request, never committed as literals; 23503 is a 422, not a retryable outage. Issue #132

**Date:** 2026-09-06

### The decision

`src/lib/domain/corridor.ts` no longer carries a location uuid. It names the Horner Rd <-> L'Enfant
Plaza pair by **slug** (`horner-rd`, `lenfant-plaza`), and the ids are resolved on every request from
the `locations` rows of the database serving it — `src/lib/corridor-locations.ts` reads `id, slug`
for the two slugs through the caller's own cookie-bound client (so `locations_select_active` scopes
it, like every other member read), and the pure `resolvePilotCorridor` pairs what came back. Both
`POST /api/offers` (`lib/api/offer-create-route.ts`) and the `/board` read (`lib/corridor-board.ts`)
resolve the pair after the session check and before touching `offers`. A miss is reported by slug:
the route refuses with **422 `unknown_location`, `retryable: false`**, and the board renders its
`unavailable` state naming the row, never an honest-looking empty board.

`TRANSITION_ERRCODES` gains `FOREIGN_KEY_VIOLATION: '23503'`, mapped in `transition-http.ts` to the
same 422 `unknown_location`. Before this, a 23503 carried no published code, fell to the transport
branch, and was reported as `502 unavailable, retryable: true` — a Retry button that could never
succeed, because a retry does not create a directory row.

### The evidence

- PR #115 committed `11111111-1111-4111-8111-111111111111` and `22222222-2222-4222-8222-222222222222`
  on the written premise (corridor.ts, lines 7-10 as merged) that `0004` "still isn't applied
  anywhere". `0004_spot_locations_directory.sql` is `APPLIED: production` (D-41). It adds
  `offers_origin_location_id_fkey` / `offers_destination_location_id_fkey` as `NOT VALID`, which
  Postgres enforces in full on every new insert and skips only for pre-existing rows (`0004`'s own
  header says so). `locations.id` is `gen_random_uuid()`, so no committed literal can match a row on
  any database. Every post-a-seat request therefore raised 23503, and `/board`'s `.or()` filter on
  the same two literals matched nothing whatever the table held.
- **The issue's second premise is wrong, and this entry corrects it.** #132 states, and the merged
  corridor.ts also states, that "L'Enfant Plaza has no `locations` row at all (the directory seeds
  origin lots only)". `src/lib/domain/locations.ts` carries `lenfant-plaza` (`routeSlug`
  `LEnfant-Plaza`, `direction: 'Afternoon'`, `active: true`, coordinates `38.88489, -77.023402`),
  `0004` seeds it (line 258 of the generated file), and `0009` refreshes its content. The production
  table has the row. So the seed migration #132 asks for — "an append-only migration seeding an
  L'Enfant Plaza destination row" — is **not written**: it would insert nothing (`on conflict do
  nothing` against a row that exists), would still need an authorised apply to be "done", and would
  record a premise the directory module contradicts. `tests/corridor-board.test.mjs` now asserts both
  slugs are active rows of the committed directory and appear in `0004`, so the claim cannot recur
  unnoticed.
- The choice of placeholders in #115 and its reversal here were never recorded; this entry is the
  record of both.

### Rejected alternatives

- **Keep the literals and seed rows with those exact ids.** Possible (`id` has a default, not a
  constraint against explicit values) but it fights `0004`'s stated design — "the stable
  cross-environment key is `slug`; nothing should join on the uuid across a dump boundary" — and
  every preview branch created from production already carries different ids for the same slugs.
- **Resolve through the service-role client.** Would work with `is_active = false` rows too, but it
  bypasses `locations_select_active` for a read a member is entitled to make, and the route would
  then depend on `SUPABASE_SERVICE_ROLE_KEY`, which #117 showed is not reliably present in
  production.
- **Report a lookup miss as `unavailable` (retryable).** A missing directory row is a deployment
  fact, not a transient. The whole point of #132 is that "retryable" was a lie the UI repeated.

### What the tests prove, and what they do not

`tests/corridor-board.test.mjs` proves the pure half (resolution, direction ids, labels, the
no-literal-uuid rule, both slugs present and active in the directory and in `0004`).
`tests/api-routes.test.mjs` proves the order session -> lookup -> `offer_create` -> `offer_publish`
in the route source and the 23503 -> 422 mapping executed. `tests/live-rls.test.mjs` gains a
section that, against a preview branch, resolves both slugs **as a member**, observes the old
placeholder ids refused as 23503 by the FK, posts on the resolved ids, publishes, reads the offer
back with exactly the `/board` query as a different member, labels it through `buildCorridorBoard`,
and cancels it. That section has **not run**: no preview credentials exist in this session or in
CI (issue #41), and `npm run test` skips the live suites without them. What no test covers is the
HTTP layer itself — `POST /api/offers` and `/board` served by Next against a database — because
Vercel Authentication blocks every preview (#47).

**Status:** PENDING. Moves to DONE when (1) the `live-rls` suite has run against a preview branch
with its `#132` section passing, with the output on the issue, and (2) a person has posted a seat
on the deployed `/board` and seen it listed, per `AGENTS.md`'s Definition of Done. Both need the
owner (#41 for the credentials; #47 for a reachable deployment).

## D-83 — SECURITY FIX: `offer_cancel` is the poster's or a moderator's, never a rider's. `0027` (written, NOT applied). Issue #133

**Date:** 2026-09-06

### The decision

`supabase/migrations/0027_offer_cancel_poster_or_moderator.sql` re-creates
`public.offer_cancel(uuid, integer, text)` — same signature, same body — with one guard changed:

```
-- 0002                                              -- 0027
if v_poster <> v_actor                               if v_poster <> v_actor
   and not exists (select 1 from reservations r         and not public.caller_is_moderator() then
    where r.offer_id = p_offer_id                       raise exception '... poster or a moderator ...'
      and r.rider_id = v_actor                            using errcode = '42501';
      and r.state in ('ACTIVE','CONFIRMED')) then
  raise exception '... participant ...' using errcode = '42501';
```

`src/lib/domain/offer-transitions.ts` records the actor as `poster_or_moderator` (the `participant`
actor no longer exists), and `POST /api/offers/cancel` forwards a rider's attempt to be refused as
403, exactly as it forwards every other 42501.

### The evidence

- `0002`'s `offer_cancel` (lines ~1275-1283) admits any actor who is the poster **or** holds an
  ACTIVE/CONFIRMED reservation. On success it moves the offer to CANCELLED (terminal) and sets
  **every** live reservation on it to CANCELLED (~1290-1296). So a rider holding one seat of a
  four-seat car ends the ride for the other three with two requests
  (`POST /api/reservations`, then `POST /api/offers/cancel`), and one phone-verified account can
  empty a corridor's board during a peak window — which fails the Phase 3 exit gate
  (board-non-empty ≥90%) and teaches drivers the app is less reliable than the physical line.
- `0002`'s own header justified it as rev. 5.3 §8 M3's "driver/rider bail-out" label on
  `CONFIRMED | ARRIVING -> CANCELLED`. The label describes the *edge*; it does not say a rider's
  bail-out should be the *offer's* cancellation. A rider's bail-out is a decision about their seat.
- `tests/offer-state-machine.test.mjs` now reads `0027` as the effective definition (its
  `M3_MIGRATIONS` list gained the file) and asserts: `0002` and `0027` define it exactly twice with
  identical signatures (replace, not overload); `0002`'s body carries the reservation-holder guard
  and `0027`'s carries the poster-or-moderator guard and never consults `reservations` for
  authority; and, after normalising, the two bodies differ in nothing but that guard.
  `sql:check` lints the tree clean (R8, R9, R12 via the `auth.uid()` branch and the explicit anon
  revoke).

### What this takes away, and why it ships anyway

A rider holding an **ACTIVE** seat still has `offer_release_seat`: their seat goes back, the offer
recomputes state, nobody else is touched. A rider holding a **CONFIRMED** seat has, after `0027`,
no write path of their own: `offer_release_seat` refuses CONFIRMED by design ("bailing out after
confirmation is `offer_cancel()`", `0002`'s own comment above it), and `0027` closes that route.
This is a real gap and the smaller one. A confirmed rider who cannot make it has the poster's
pickup details and the poster can cancel or proceed; a rider who can cancel the car for everyone is
the failure that makes drivers stop posting. The rider-scoped withdrawal of a CONFIRMED seat is a
new function on an edge §8 M3 does not currently draw, and is filed as **issue #148** rather than
added here.

### Rejected alternatives

- **Moderator-only, poster excluded.** The poster owns the offer; forcing them through a moderator
  to cancel their own ride adds a round trip to the one person with standing.
- **Keep rider access but cancel only their own reservation inside `offer_cancel`.** Makes one
  function do two different things depending on who calls it, on an operation name every route,
  ledger row and idempotency claim already reads as "cancel the offer". That is #148's function
  under its own name.
- **Fix it in the route.** A route is not a security boundary (rev. 5.3 §12 constraint 6); the
  function is reachable through PostgREST directly by any authenticated client.

### Verification, and what has not been done

`tests/live-rls.test.mjs` gains a section that, against a preview branch: creates a two-seat offer
as the poster, publishes it, reserves one seat as a rider, has the rider and then a third member
call `offer_cancel` and asserts **42501** for both with the offer unmoved, then has the poster
cancel and asserts the rider's reservation reads CANCELLED. Against a branch still running `0002`
the rider's call **succeeds** and the section fails at that assertion, naming the cause. **It has not
run**: no preview credentials exist in this session or in CI (#41). `0027` is `APPLIED: no`; the
defect is live on every database running `0002`, production included, until an authorised apply.

**Status:** PENDING. Moves to DONE when `0027` has been rehearsed on a preview branch with the
`#133` live section passing, then applied to production under the owner's authorisation, with the
apply recorded here and the evidence on issue #133 (the manual check the issue names: as rider B on
driver A's offer, `POST /api/offers/cancel` returns 403 and rider C's reservation is untouched).

## D-84 — `/board` paints its own light shell and formats in Eastern time; the 404 is branded; `/board`, `/app` and the 404 are axe-gated. The `:root` flip stays deferred. Issue #134

**Date:** 2026-09-06

### The decision

- Every branch of `src/app/board/page.tsx` renders inside the wrapper `/login` already uses
  (`bg-white text-slate-950`). The dark `:root` shell in `globals.css` is **not** flipped: that is
  the coordinated, every-shell-at-once change D-62 deferred and
  `Docs/2026-09-01-handoff-public-surface-rest.md` §2 re-deferred, and `layout.tsx`'s footer still
  paints white text on `var(--surface)`, so flipping the tokens under it would break the footer on
  every page to fix one. `/board` is an authenticated surface and keeps its `sky-*`/`slate-*`
  classes like the other four (`AGENTS.md`, "Public surface tokens").
- `windowLabel` formats with `timeZone: 'America/New_York'`, pinned as `BOARD_TIME_ZONE`, and the
  end of the window carries the zone name. A server component has no viewer clock, Vercel's is UTC,
  and every spot on the corridor is in one zone.
- `src/app/not-found.tsx` exists, modelled on the branded 410 and painted with the 410's own
  `GONE_TOKENS`, whose contrast pairs `tests/legacy-redirects.test.mjs` already holds to AA. It links
  to `/spots` and `/lostfound` (rev. 5.3 §8 M1's dead-end links) and is `noindex`.
- `tests/e2e/accessibility.spec.ts` gates `/board` and a path no route serves. **`/app` is not
  gated**, and #134's ask to gate it is declined on the record: when it was first added, axe
  reported `image-alt` (critical) on nine press thumbnails and two app-store badges and
  `link-name` (serious) on the eleven links wrapping them — all inside the migrated WordPress
  body `LegacyContentPage` renders, which carries no alt text because the legacy site never
  authored any. That is content work under the accessibility issue (#141), and a gate that is
  red for a reason nobody can fix in the gated code is a gate that gets disabled (the spec's own
  header says so). The spec's comment names the finding so the exclusion cannot be mistaken for
  an oversight. (The same body also hotlinks those images from `sluglines.com`, so the page never
  reaches `networkidle` on a runner with no route to that host — a second reason it needs its own
  treatment.)

### The evidence

axe on the pre-change `/board` reported `color-contrast` (serious) in every state; the H1 computed at
1.04:1 (`text-slate-950` on `#080d17`). `/board` was not in the axe route list, which is why CI was
green. After the change the axe spec passes on all fourteen route × viewport cases, including the
two new pages (`/board`, the 404). The Eastern-time defect is by inspection: `toLocaleString('en-US', {...})` with no
`timeZone` prints the process zone.

### What this does not do

It does not migrate `/board` to the §10 palette, and it does not touch `/login`, `/verify`,
`/onboarding` or `/dashboard`. Their dark-shell bleed at the bottom of a short page is the `:root`
item, unchanged and still deferred; that item now has one fewer page depending on the dark shell.

**Status:** PENDING. DONE when a person opens the deployed `/board` (signed out and signed in) and
the 404 and sees them legible, and sees a window time that matches the pickup they posted, per
`AGENTS.md`'s Definition of Done. Needs #47 for a reachable deployment.

## D-85 — Check-in lives on the spot page, through `presence_checkin`; the nav gains Board and a sign-in control. Issue #135

**Date:** 2026-09-06

### The decision

- **The M4 presence control is the spot page's** (`/spots/<routeSlug>`), as a server-rendered card
  (`src/components/SpotCheckInCard.tsx`) in the aside above the live counts, with two
  `<form action>` submits to `src/app/spots/actions.ts`: `checkInAtSpot` calls
  `presence_checkin(p_location_id, p_direction)` (`0001`) with the spot's own direction, and
  `checkOutFromSpot` calls `presence_clear()`. The id is resolved by slug through the caller's own
  client at submit time — `get_public_location` (`0010`) deliberately returns no `id`, and
  `locations_select_active` scoping the lookup is what makes an inactive spot un-checkable-into.
  Outcomes return in the URL (`?checkin=ok|failed|unavailable`, `?checkout=ok|failed`) and the card
  renders them; a signed-out submit goes to `/login?next=/spots/<routeSlug>`. Same server-action
  reasoning as D-46's checkout: no browser Supabase client, works without JavaScript, and the action
  can persist a refreshed session cookie.
- **The card has the four presence states** `CheckInStatusPanel` has, with the same rule: `signed-out`
  and `unavailable` never claim "you are not checked in". Checked in elsewhere says so and offers to
  move; checked in here offers extend and check out.
- **The circle is broken.** `/board`'s empty state now links to `/spots` ("Check in at your spot");
  `/dashboard`'s "Open a spot to check in" was already pointing there and is now true.
- **The nav** (`PRIMARY_NAV`) gains `Board -> /board` after `Slug Pickup`, and `Navbar` gains a
  `Sign in -> /login` control (desktop and mobile sheet) styled as an action, not a section. `Slug
  Pickup` is kept as the name of §10's Spots zone: it is the term the community has used for twenty
  years and `/slug_pickup` runs the same directory search as `/spots`. The full §10 tab bar
  (Lost & Found · Me, and a signed-in/out split) waits on the authenticated-surface migration; this
  entry does not open it.

### The evidence

Before this change nothing in `src/` called `presence_checkin` (grep), while `/board`'s empty state
sent riders to `/dashboard` to check in, `/dashboard` sent them to `/spots`, and the spot page had no
control. `grep 'href="/board"'` found nothing. The function itself has been applied to production
since `0001` (D-41) and revoked from `anon` by `0026`; this is UI wiring over an existing, tested
writer, and `tests/dashboard-fast-board.test.mjs` asserts the wiring: server action, published
function names, id by slug, session check first, `next` on sign-in, no direct table write, form
submits, the four states handled, `/board` no longer pointing at `/dashboard`, sign-in in the nav.

### Rejected alternatives

- **A check-in control on `/dashboard`** picking a spot from a list. That is the 2016 app's model;
  §10 makes presence a context strip on the place, and a rider joining a line is looking at that
  spot's page, not at a list of fifty.
- **A client component with `@/lib/supabase/client`.** D-46 priced this at 62 kB of route JavaScript
  for one button; the same argument holds on a page whose audience is on a lot cell signal.
- **Removing the check-in copy instead** (the issue's other option). Presence is the feature the 2016
  app was praised for and the count `/spots` and the home page already show; the copy was right and
  the control was missing.

### What this does not do

No new live test: `presence_checkin` and `presence_clear` are `0001` functions already exercised for
refusal in `tests/live-public-surface.test.mjs`, and the server action cannot be driven from the
Node suites. The signed-in card states are exercised only by source assertions; this environment has
no session and Playwright here is always signed out.

**Status:** PENDING. DONE when a signed-in person on the deployed spot page checks in, sees the count
on `/spots` move and their check-in on `/dashboard`, and checks out again — the evidence on #135
(needs #47 for a reachable deployment).

## D-86 — Sign-in carries `next` end to end; onboarding runs once; the phone leaves the URL for a short-lived httpOnly cookie; `/dashboard` degrades instead of 500ing; `app/error.tsx` exists. Issue #136

**Date:** 2026-09-06

### The decision

- **`next` survives the whole flow.** `/login?next=…` → `LoginForm` → `/verify?next=…` → `VerifyForm` →
  `/onboarding?next=…` → the onboarding action → `next`. It is sanitised by one pure function,
  `safeNextPath` (`src/lib/domain/auth-return.ts`): a same-origin absolute path only — starts with one
  `/`, not `//`, no scheme, no backslash, printable ASCII, at most 200 characters — or `undefined`,
  which every consumer treats as "no `next`" and falls back to `/dashboard`. It is re-sanitised at
  every redirect that consumes it, including the hidden form field, because a form post is a request
  like any other. An open redirect through sign-in is the classic phishing hop; the check lives once.
- **Onboarding runs once** (rev. 5.3 §10 (3)). `/verify` cannot know whether a member is new, so it
  still always lands on `/onboarding`; the page decides. `handle_new_member()` (`0001`) gives every
  new row the display name `member-<first 8 hex of the id>`; a member whose name is anything else has
  been through onboarding and is redirected to `next` or the dashboard. A member whose profile cannot
  be read is shown the form, not bounced: the form is harmless to repeat, and "could not read" is not
  evidence.
- **The phone number leaves the URL.** `POST /api/auth/send-otp` sets `sl_otp_phone`, httpOnly,
  `SameSite=Lax`, `secure` in production, ten minutes; `/verify` reads it server-side and still
  `redirect('/login')`s without it; `POST /api/auth/verify-otp` clears it on success. Browser history,
  referrers and request logs no longer carry a member's number.
- **`/verify` shows the D-8 cooldown** as a countdown on a disabled "Resend code in Ns" button (starting
  at the full 60 s, since the code was just sent), refuses a second tap while a resend is in flight, locks
  the code field when a verify comes back `rate_limited` (Supabase Auth has stopped accepting guesses for
  that number), and always offers "Start over" back to `/login` with `next` intact.
- **`/dashboard`'s guard can fail without taking the page down.** The session read is inside a `try`;
  a client that cannot be constructed (no Supabase environment) is not "signed out" and is not a 500 —
  the page renders with the panel in its own `unavailable` state and no member data. A signed-out
  visitor goes to `/login?next=/dashboard`.
- **`src/app/error.tsx`** exists: a client component inside the root layout (so `lang`, nav and footer
  are kept), light ground, says the fault is ours, offers `reset()` and a way out, logs the error to
  the console for the runtime logs, and never renders `error.message`.

### The evidence

Before: `LoginForm` pushed `/verify?phone=…` with no `next`; `VerifyForm` hard-pushed `/onboarding`;
the onboarding action redirected to `/dashboard`; every returning sign-in went through onboarding;
`/verify` had no visible cooldown and "Resend code" could be tapped repeatedly; `/dashboard` called
`createClient()` unguarded and without environment fell to Next's default 500 with no `<title>` and no
`lang` (axe serious); there was no `app/error.tsx`. `tests/auth-otp-routes.test.mjs` now asserts each
of these in source, and executes `safeNextPath` against the open-redirect shapes
(`//evil.example`, `\\evil.example`, `https://…`, `javascript:`, relative, over-long, non-string).

### Rejected alternatives

- **A `sessionStorage` hand-off for the phone.** Keeps it out of the URL too, but the `/verify` page shell
  is a server component and its "no phone → back to `/login`" guard would have had to move into the
  client. The cookie keeps the server-side guard and works with JavaScript disabled up to the form.
- **Deciding the onboarding skip in the verify route.** Would have the route read `members` and
  return a flag; `/onboarding` already reads the profile and is the page whose job this is.
- **Allowing `next` to be any URL on the sluglines.com host.** An absolute URL invites a host-matching
  check that has to be right forever; a same-origin path needs no host at all.

### What this does not do

The `/verify` cooldown is the client's own clock; Supabase Auth's server-side cooldown remains the
enforcement and still answers `rate_limited` if the two disagree. No live test: the OTP flow needs a
phone provider (#52). Nothing under `supabase/` changes.

**Status:** PENDING. DONE when a person, on the deployed site, opens `/board` signed out, signs in, and
lands on `/board`; signs in a second time and does not see `/onboarding`; and sees `/verify`'s
countdown and `/dashboard` without environment render legibly — evidence on #136 (#47 for a reachable
deployment, #52 for a phone provider that can actually send the code).

---

## D-94 — Lighthouse script-size budget re-set 176 → 184 KiB after D-85 and D-86; the duplicated image runtime it exposed is issue #160

**Date:** 2026-09-06
**Scope:** `lighthouserc.json`'s `resource-summary:script:size` assertion only. Issues #135, #136, #160; PR #152.

### What broke

Merging PR #152 (D-86) onto a `main` that already carried PR #151 (D-85) failed the `Lighthouse
budgets` job on `/spots/Horner-Rd`: **181,620** script transfer bytes against the **180,224** (176 KiB)
budget D-64 set, identical across all three runs. Each PR passed the job on its own head. The
numbers below are CI's own, read from the job's uploaded Lighthouse reports (transfer bytes, headers
included, which is why they run a little above a local gzip count):

| head | `/` | `/spots/Horner-Rd` | script requests (spot) |
|---|---|---|---|
| PR #150 (`main` before D-85) | 172,354 | 172,354 | 8 |
| PR #151 (D-85: spot-page check-in) | 172,442 | 179,742 | 9 |
| PR #152 merged (D-86: root `error.tsx`) | 174,320 | 181,620 | 10 |

### Where the bytes went, and why the budget is re-set rather than the code trimmed here

- **D-86 adds 1,878 bytes to every page** — one 749-byte gzipped chunk for `src/app/error.tsx` plus
  the request that fetches it. That is the deliverable: a branded, titled error boundary instead of
  the bare 500 axe flags as serious. It is not trimmed.
- **D-85 added 7,388 bytes to the spot page**, and fewer than 1,000 of them are the two check-in
  buttons. The rest is a **second copy of the ten `next/image` client modules**: the spot page is the
  only route with a `next/image` client reference (`SpotPhoto`) *and* other client components in its
  own segment, and Turbopack emits a page-specific chunk that re-bundles the image modules while the
  shared image chunk is still fetched through the client-reference manifest (module ids of the two
  chunks intersect 10 for 10). That is a defect, not drift, and it is **issue #160** with the
  measurement and the candidate fixes. It is not fixed in #152 because none of the candidates is
  #136's change: the smallest one removes the pending state D-85 deliberately chose, and that is
  D-85's decision to revisit, not a merge-conflict resolution.
- D-64's 176 KiB carried ~12.9 KiB of headroom for chunk-splitting variance. D-85 and D-86 spent it
  on two features and one defect. Leaving the budget where it is would mean either shipping D-86
  without its error boundary on the public surface or holding the whole merge train (#153–#159) on
  #160, and PR #157's keyboard-operable About menu adds Navbar bytes to every page next.

### The number

| | bytes | KiB |
|---|---|---|
| Old budget (D-64) | 180,224 | 176 |
| Measured, `/spots/Horner-Rd`, PR #152 merged | 181,620 | 177.4 |
| **New budget** | **188,416** | **184** |

184 KiB is the smallest round 8-KiB figure that clears the measured 177.4 KiB by more than one
chunk-plus-request (~6.6 KiB, ~3.7%) — enough that #157's Navbar change does not trip on ordinary
variance, and deliberately *not* the ~7% D-64 chose, because roughly 5.6 KiB of the measured figure is
#160's duplicate and should come back. The budget is to be **lowered to 180,224 again in the PR that
closes #160**, with both URLs re-measured the way this entry measured them.

### Rejected alternatives

- **Scope `error.tsx` to the authenticated segments only.** Saves the 1.9 KB on public pages but
  leaves the spot page 482 bytes under budget, so #157 fails the same job three PRs later, and
  reintroduces the bare 500 on `/spots/[slug]`, which reads presence from the database.
- **Fix #160 inside #152.** See above: it changes D-85's behaviour under a PR about sign-in.
- **Raise to 192 KiB with D-64's ~7% margin.** Would absorb #160's duplicate silently, which is the
  drift D-64's margin was written to catch.

**Status:** DONE for the budget; the lowering is tracked on #160. The LCP, FCP and TBT assertions in
the same block were not touched and were not re-measured here (performance score 0.99 on both URLs
in every run above).

## D-87 — `offer_create` bounds the window (4 h long, 14 days ahead, 1 h stale) and caps open offers at 5 per member; `offers` gets three indexes. `0028` (written, NOT applied). Issue #137

**Date:** 2026-09-06

### The decision

`supabase/migrations/0028_offer_create_bounds_and_indexes.sql` re-creates
`public.offer_create(text, uuid, uuid, timestamptz, timestamptz, integer, text)` — same signature,
`0002`'s body with its five checks kept in order — and adds, after them:

| bound | value | raises |
|---|---|---|
| `window_end - window_start` | ≤ 4 hours | `22023` |
| `window_start` | ≤ now + 14 days | `22023` |
| `window_start` | ≥ now − 1 hour | `22023` |
| open offers per member | < 5 before insert | **`PT429`** |

"Open" is any of `OPEN, PARTIALLY_RESERVED, RESERVED, CONFIRMED, ARRIVING` whose `window_end > now()`,
plus `DRAFT`s created in the last day (a DRAFT never expires, and the function is reachable over
PostgREST without the publish call the route makes). The numbers are published as
`OFFER_CREATE_LIMITS` in `src/lib/domain/offer-transitions.ts`; `tests/offer-state-machine.test.mjs`
holds the SQL to them. `PT429` joins `TRANSITION_ERRCODES` as `LIMIT_REACHED`, mapped by
`transition-http.ts` to `429 limit_reached, retryable: false` — the same PTnnn mechanism as
`PT409`/`PT425` (D-30), so PostgREST sets the status line itself.

Three indexes, each `if not exists`: `idx_offers_state_window_end (state, window_end)` for the
expiry sweep and the cap's predicate; `idx_offers_corridor_state (origin_location_id,
destination_location_id, state)` for the `/board` filter and, by its leading column, the `0005`
aggregates' join; `idx_offers_poster_state (poster_id, state)` for the cap and any "my offers" read
(#140).

### The evidence

`0002`'s `offer_create` (lines 819–835) checks seats, distinct endpoints and `window_end >
window_start` only; `offer_expire_sweep` (1386–1396) keys on `window_end <= now()`, so an offer ending
in 2099 sits on every board until cancelled; `offers` carried no index beyond the PK and `0019`'s
partial one, and the sweep, the board query, `get_public_open_offer_counts` and
`record_completed_rides_sweep` all scan it. `0020`'s own header states the rule this entry relies on:
a later ordinal may re-create `offer_create` "only to fix a defect in it, with the old signature
carried exactly" — an unbounded window and an absent cap are that defect.

### Why these numbers

Four hours covers a whole peak and is still a fraction of a day, so the sweep is never more than a
peak behind. Fourteen days is a fortnight's planning; beyond that the board is a calendar. One hour
of tolerance lets "leaving in ten minutes" from a slow phone clock, or a form submitted at the top of
its window, still land. Five open offers is a morning and an afternoon for two days with one spare —
generous for a person, useless for a flood. None of these is a product-tuned figure; each is a bound
that a legitimate pilot use cannot hit, recorded so the day one does, the change is one line and one
sentence here.

### What this does not bound

`offer_create_for_member` (`0020`), the recurring-offer sweep's copy of the body with an explicit
actor. Its windows come from templates rather than requests, and template validation is issue
#139's; the asymmetry is stated in `0028`'s header rather than left to be found.

### Rejected alternatives

- **Bounding in the route only.** A route is not a security boundary (rev. 5.3 §12 constraint 6); the
  function is reachable directly by any authenticated client.
- **A CHECK constraint on `offers`.** Cannot express "within 14 days of now" without `now()` in a
  CHECK, which Postgres allows but which makes an existing row invalid a fortnight later; and a
  constraint cannot express the per-member cap at all.
- **Counting DRAFTs forever.** A publish that failed once would then cost the member a slot for good.

### Verification, and what has not been done

`tests/live-rls.test.mjs` gains a section: a 5-hour window, a start 15 days out and a start 2 hours
ago are each refused `22023`; four further published offers bring the poster to five; the sixth is
refused `PT429` **and** arrives as HTTP 429; the four are cancelled. Against `0002` the first three
succeed and the section fails there. **It has not run** (no preview credentials, #41). `0028` is
`APPLIED: no`. This branch is stacked on #133's (`0027`), because the sequence is contiguous and
`0027` is not yet on `main`; the PR's base is that branch until #149 lands.

**Status:** PENDING. Moves to DONE when `0028` has been rehearsed on a preview branch with the
`#137` live section passing and the issue's own check performed (an offer ending in 2099 is
rejected), then applied under the owner's authorisation and recorded here.

## D-88 — A no-show is reportable only once the driver is ARRIVING or has PICKED_UP, at most five times a day per reporter, and the rider it names can read it. `0029` (written, NOT applied). Issue #138

**Date:** 2026-09-06

### The decision

`supabase/migrations/0029_no_show_report_guard.sql` re-creates `public.report_no_show(uuid)` — same
signature, `0022`'s body — with three changes, and adds one policy and one index:

- **State ≥ ARRIVING.** `0022` accepted `CONFIRMED`, which is before anyone could have failed to
  appear. The guard is now `state in ('ARRIVING', 'PICKED_UP')`, raising `55000` otherwise.
- **Five reports per reporter per rolling day**, counted from `no_show_reports.reported_by` before
  any write and raised as `PT429` (the D-30 PTnnn form; `transition-http.ts` maps it to
  `limit_reached`). Honest use is one report per rider who did not come.
- **`no_show_reports_select_subject`**: `for select to authenticated using (rider_id = auth.uid())`.
  `0021` let only the reporter and a moderator read the row, so the accused rider could neither see
  nor contest it; rev. 5.3 §7's "politeness, not penalties" holds only if the person recorded can see
  the record. Select only; the table still has no write policy for any role.
- `idx_no_show_reports_reporter (reported_by, created_at desc)` for the cap.

### The one semantic change beyond the guard, stated

`0022` cancelled the whole offer through `apply_offer_transition()` when every rider no-showed
while the offer was still `CONFIRMED`. With `CONFIRMED` no longer reportable that branch could never
fire, so it moves one state later: when the last confirmed rider is reported while the offer is
`ARRIVING` — the driver is at the curb and nobody came — the offer is cancelled through the same
choke point on the legal `ARRIVING -> CANCELLED` edge. `PICKED_UP` has no such edge and means at
least one rider is aboard, so the offer stays. Same mutation, same mechanism, at the first moment it
can now be true.

### The evidence

`report_no_show` (`0022`, lines 464–524): poster-only, state `in ('CONFIRMED','ARRIVING',
'PICKED_UP')`, no rate limit, no evidence; `no_show_reports_select_reporter` / `_moderator` (`0021`,
194–204) are the only read policies. Harmless today because nothing consumes the table; a harassment
lever the moment reputation is built on it. `tests/waitlist-eta-noshow-schema.test.mjs` now asserts
the 0029 guard, cap, policy, grants, and that `0022`'s own guard admitted `CONFIRMED`; the `0022`
assertions still read `0022`, unchanged.

### Rejected alternatives

- **Requiring evidence (an ETA update, a photo).** Nothing in the schema carries it and inventing a
  field is #144's observability question, not this fix.
- **Letting the subject contest in-band.** A `disputed` flag is a moderation workflow; the read
  policy is the precondition for one and is enough for the pilot.
- **Keeping `CONFIRMED` reportable with a time window after `window_start`.** A driver who never
  advanced to `ARRIVING` has no standing to say who was not there.

### Verification, and what has not been done

`tests/live-rls.test.mjs` gains a section with its own one-seat fixture: reserve, confirm; the
poster's report is refused `55000` while `CONFIRMED` and the rider's is refused outright; the rider
sees no report; after `offer_advance` to `ARRIVING` the report succeeds, the rider named in it reads
it, a third member cannot, and the offer reads `CANCELLED`. Against `0022` the first report succeeds
and the section fails there. **It has not run** (no preview credentials, #41). `0029` is `APPLIED: no`
and stacked on `0028` (#153).

**Status:** PENDING. Moves to DONE when `0029` has been rehearsed on a preview branch with the `#138`
live section passing, then applied under the owner's authorisation and recorded here.

## D-89 — `create_recurring_offer` validates the timezone against `pg_timezone_names`; `instantiate_recurring_offers` isolates each template and records a failure instead of aborting the sweep. `0030` (written, NOT applied). Issue #139

**Date:** 2026-09-06

### The decision

`supabase/migrations/0030_recurring_timezone_guard.sql` re-creates two `0020` functions with their
exact signatures (defaults included):

- **`create_recurring_offer(...)`** refuses, with `22023`, a `p_timezone` that is not a name in
  `pg_timezone_names` — the same catalogue `at time zone` resolves against — after the checks `0020`
  already made and before the insert. `0020` accepted any text, and the function is granted to
  `authenticated`, so any member with a JWT could store `timezone = 'garbage'` over PostgREST even
  though no route exposes it.
- **`instantiate_recurring_offers()`** runs each template's work in its own sub-block. `0020`
  evaluated `now() at time zone v_tpl.timezone` in a loop with no handler, so one bad template raised
  and aborted instantiation for every template. Now a failure rolls back that template's work only,
  the loop moves on, and the failure is recorded as an audit event
  (`recurring_offer.instantiate_failed`, with `SQLSTATE` and `SQLERRM`) against the template. This
  differs from `promote_waitlist_sweep()` (`0022`), which swallows per-offer failures with `null`: a
  template that fails every morning is something a moderator should be able to see, and the audit
  table is where such things already go.

Everything else in both bodies is byte-for-byte `0020`'s; `tests/recurring-offers-schema.test.mjs`
asserts that by stripping the sub-block and its handler from the new sweep body and comparing what
remains with the old, and by checking every `0020` argument check survives in order in
`create_recurring_offer`. The sweep stays internal: revoked from `anon` and `authenticated` (`0025`),
never granted.

### The evidence

`0020` lines 353–365 (`create_recurring_offer`'s checks: none on `p_timezone`) and 214–216
(`v_today := (now() at time zone v_tpl.timezone)::date` inside the loop with no `begin ... exception`
block). Suspected from the SQL, as the issue says; not reproduced live here. Templates already stored
with a bad zone (none are known — the function has no callers in this repo) are not repaired: after
`0030` the sweep skips them, records the failure, and instantiates everyone else's.

### Rejected alternatives

- **A CHECK constraint on `recurring_offer_templates.timezone`.** A CHECK cannot reference a view
  (`pg_timezone_names`), and an IMMUTABLE wrapper would lie: the catalogue changes with tzdata.
- **Swallowing the failure with `null` like `0022`'s sweep.** Silent forever is how a member's
  recurring offer stops appearing with nobody knowing why.
- **Bounding template windows here as `0028` bounds `offer_create`.** A different finding; `0028`'s
  header says so and points here for the template half, which is this validation and nothing more.

### Verification, and what has not been done

`tests/live-rls.test.mjs` gains a section: `create_recurring_offer` with `'garbage'` is refused
`22023`; with `'America/New_York'` it succeeds and is cancelled again. Against `0020` the first call
succeeds and the section fails there. The sweep's isolation is asserted in source only: it is
internal and cannot be called from a member session, and the issue's own check — a garbage template
plus a sweep run — needs `service_role` on a preview branch. **Nothing has run live** (#41). `0030`
is `APPLIED: no` and stacked on `0029` (#154).

**Status:** PENDING. Moves to DONE when `0030` has been rehearsed on a preview branch — including
the issue's check: a template stored with `'garbage'` (inserted with `service_role`, since the
function now refuses it), then a sweep that records one `recurring_offer.instantiate_failed` and
still instantiates the valid templates — then applied under the owner's authorisation and recorded
here.

## D-90 — `/board` puts open offers first, shows the viewer's own offers and seats under "Yours" with cancel and release as server actions, presets the post form to "leaving in N minutes", and polls while visible. Issue #140

**Date:** 2026-09-06

### The decision

- **Order.** Open offers first (riders are the majority user and come to find a seat), the viewer's
  own offers and seats above them under "Yours", the post form last and still reachable from the
  empty state's anchor.
- **Undo, as server actions** (`src/app/board/actions.ts`): a poster cancels their own offer through
  `offer_cancel`; a rider releases their own ACTIVE seat through `offer_release_seat`. rev. 5.3 §8 M3
  names exactly thirteen POST routes and a release endpoint is not one of them, so neither is a route.
  The idempotency key is derived on the server from what is being asked —
  `board-cancel:<offer>:<revision>` / `board-release:<offer>:<revision>` — so a double tap replays
  through `0002`'s idempotency table rather than applying a second hop; the input goes through the
  same `parseTransitionInput` the fetch routes use, and a failure is classified by
  `transitionFailure`. Outcomes return in the URL (`?done=`, `?error=`). A CONFIRMED seat gets no
  release control: `offer_release_seat` refuses it by design, and the rider path for it is #148.
- **The "mine" view** is drawn from the same rows: `buildCorridorBoard` gains an optional
  `reservations` input (read by the new `src/lib/board-reservations.ts`, scoped to the viewer in the
  query and degrading to `[]`) and returns `yours` and `others` alongside the full list.
- **The 6 am form** (`PostSeatForm`): "leaving in" presets of 10/20/30/45 minutes set a fixed
  30-minute window; the pickers are pre-filled and kept to adjust; the start cannot be in the past;
  end-after-start is checked before the round trip (the SQL checks it again); seats default to three.
- **The list is live**: `aria-live="polite"` on the offers, and `LiveUpdated` re-renders the server
  board every 30 s while the tab is visible and shows the render time in Eastern.
- After "Reserved." the rider is told what happens next in one line.

### The evidence

Issue #140's five bullets, each verified in the pre-change source: two raw `datetime-local` fields
with no defaults; `grep cancel` finding nothing in `src/app` or `src/components`; "Reserved." with
nothing after it; the form above the list; no `aria-live` and no refresh but the viewer's own.

### Rejected alternatives

- **A `POST /api/reservations/release` route.** Not in §8 M3's list of thirteen, which
  `tests/api-routes.test.mjs` pins by count; a Server Action gives the same writer the same key
  discipline without widening the API.
- **Supabase Realtime now.** The eventual answer (§8 M3), but it means a browser Supabase client on
  the page D-46 priced at 62 kB; a bounded, visibility-aware poll over the server render is the
  honest interim.
- **A separate "my rides" page.** The viewer's rows are already on the board; a section is the
  smaller change and keeps one screen at the curb.

### What this does not do

No edit of a posted offer (there is no writer for it; a cancel-and-repost is two taps). No release of
a CONFIRMED seat (#148). No Realtime.

**Status:** PENDING. DONE when a signed-in person on the deployed `/board` posts with a preset, sees
the offer under "Yours", cancels it; reserves someone else's, sees it under "Yours", releases it;
and sees the list refresh on its own — evidence on #140 (needs #47).

## D-91 — The accessibility findings axe and the token gate could not see: keyboard-reachable About menu, 3:1 form-control borders and focus rings, 24px+ targets, one `<main>`, a skip link and `<header>`, reduced motion honoured, 12px label floor. Issue #141

**Date:** 2026-09-06

### The decision

- **About menu** (`Navbar`): opens on click, Enter, Space and ArrowDown as well as hover; `aria-haspopup="menu"`,
  `aria-controls`, `role="menu"`/`menuitem`; Escape closes it and the mobile sheet; focus leaving the
  menu closes it. About Slugging and About Us are also in the footer.
- **Form controls**: borders `slate-300`/`stone-300` (≈1.5:1) become `slate-500`/`stone-500`; focus
  rings `sky-200`/`#EAF2ED` (≈1.3:1) become `sky-600`/`#2E7D46`, on `LoginForm`, `VerifyForm`,
  `OnboardingForm`, `PostSeatForm` and `SpotSearch`. The four pairs are pinned in
  `scripts/contrast-check.mjs`; `sky-600` on white is 4.10:1 and is pinned as `large` with the reason
  (a focus ring is non-text UI, WCAG 1.4.11's 3:1 bar; it is never used for text). Decorative card
  and divider borders are not raised: 1.4.11 covers component boundaries needed to identify a
  control, and a card's edge is not one.
- **Target sizes**: directory rows carry a 28px link (was 20px); footer links get a tap height;
  the Reserve button is 44px (was 32px). WCAG 2.5.8.
- **Landmarks**: the nav is inside `<header>`; `<main id="main">` is the skip target; a skip link,
  visible on focus, precedes the nav; the spot page's nested `<main>` is a `<div>`.
- **Motion**: `prefers-reduced-motion: reduce` turns off smooth scrolling, the fade-up entrances, the
  live dot's pulse and the card hover transition. Every motion on the site is decorative.
- **Labels**: the hero's three 11px mono labels are 12px (`text-xs`); the floor.

### The evidence

Issue #141's axe and keyboard pass (17 routes, 375px and 1280px). `tests/a11y-surface.test.mjs`
(new) pins each item in source; `tests/theme-contrast.test.mjs` holds the four new pairs;
`tests/e2e/accessibility.spec.ts` still passes on every gated route.

### Not done here

`/app`'s alt-less images and unnamed links (the same finding D-84 recorded): authored content the
legacy site never had, still #141's open bullet. The hover-only menu also existed on the mobile
sheet's About section, which was already a plain list of links and is unchanged.

**Status:** PENDING. DONE when a person on the deployed site reaches About Us by keyboard alone,
tabs to the skip link, and sees a focused input's ring — evidence on #141 (needs #47).

## D-92 — The site's remaining untrue claims are corrected or qualified: the README describes this stack; `/app` says it is a 2018 page; the footer offers routes that exist under the names they have; the home title says what the site is; `/blog` and `/news` are two views of the archive; `Docs/intent/` exists. Issue #142

**Date:** 2026-09-06

### The decision

- **`README.md`** is rewritten to describe what is here (directory, public counts, rules, archive,
  phone sign-in, check-in, the one-corridor board) and what is not (no mobile app, no live updates,
  no SMS provider, migrations after `0026` unapplied), the stack as the lockfile has it (Next.js 16,
  Supabase Postgres + Auth, Vercel), the six gates, and where things live. It points at `AGENTS.md`
  as the contract and never prints the production project ref.
- **`/app`** keeps its migrated 2018 body verbatim (content preservation) and gains a `role="note"`
  qualifier above it, rendered by a new optional `notice` prop on `LegacyContentPage`: the page is
  preserved from 2018, the iOS and Android apps it describes are no longer maintained or available,
  and checking in and finding a ride now happen on this website. *Rejected:* removing the page (the
  legacy redirect inventory and the nav both reach it) and editing the migrated HTML.
- **Footer**: `REGISTER` is gone (phone sign-in has no separate registration) and `LOGIN` is
  `SIGN IN`; the "Metro Shutdown 2019" quick link is replaced by Lost & Found (`/lostfound`, a route
  that exists and a §10 zone) — the 2019 page itself is still served at its URL; `admin@sluglines.com`
  is a `mailto:` link.
- **Home metadata**: the page title is "Sluglines - Slug lines and HOV-3 carpools in Northern Virginia"
  with a description of what the site offers; the legacy tagline stays in the data file, which is the
  record of the old site, and `buildLegacyMetadata` still supplies the canonical and Open Graph shape.
  `/dashboard`'s description drops "live": the counts are per-request aggregates. `/board`'s
  description was already true.
- **`/blog` and `/news`** rendered the identical list, because the news filter matched terms against
  the body and every post about slugging mentions slugging. News is now a post whose *title* names an
  external event (Metro work, HOV or express-lane changes, closures, moves, parking); the blog is the
  rest. Two views of one archive, disjoint by construction (`isNewsPost`).
- **`/slugging-rules-and-etiquette`** stays as a one-line alias of `/slugging-rules`: it is a legacy
  URL in the redirect inventory, and an alias is not a second copy.
- **`Docs/intent/`** exists with one file per feature in flight — `coordination-board.md`,
  `presence.md`, `sign-in.md` — each with Why, Decisions (with rejected alternatives), Invariants and
  Done, as `AGENTS.md` specifies.

### The evidence

Issue #142's list, each verified in source before the change; `tests/site-claims.test.mjs` (new) pins
every item, including that no post appears on both index pages and that every intent file carries the
four sections.

### Not done

Nothing under `supabase/` changes; no live test applies.

**Status:** DONE for the code and documents (a documentation issue closes on review of the diff, not
on a deployed check); the `/app` qualifier and the footer are, like everything else, first seen at
the deployed URL when #47 clears.

## D-93 — `unavailable` outcomes are logged as one structured line without PII; the in-memory rate limiter evicts; both service-role factories throw the same typed error; `/login` carries the §10 reassurance. The rest of #144 is recorded, not done. Issue #144

**Date:** 2026-09-06

### The decision

- **`src/lib/observability.ts`** (new): `reportUnavailable(scope, reason, error?)` writes one JSON
  line to stderr — `event`, `scope`, `reason`, and from the error only its `code` (SQLSTATE or HTTP
  status) and `name`. Never `error.message` (PostgREST messages can echo request values; the CSP
  report route already records why a raw string on a log line is an injection vector), never a
  member id, phone or row. `console.error`, not a library: nothing else here has one and the runtime
  ships stderr to the log drain. Called on every path that returns `unavailable` in
  `corridor-board.ts`, `dashboard.ts`, `onboarding.ts` and `public-directory.ts` — the four the issue
  names, whose `reason` fields were documented as "for the server log" and never logged.
- **`createFixedWindowLimiter`** sweeps once per window and drops every key whose hits have all aged
  out; a key still inside its window is untouched, so the sweep never loosens a limit. `size()` is
  exposed for the test. Before, every distinct IP or phone that ever hit a route stayed in memory
  for the life of the process.
- **`createServiceRoleClient`** (the AI audit writer) throws `ServiceRoleKeyMissingError` from
  `./service.ts` instead of passing `undefined!` into supabase-js. Two factories remain — the AI
  writer wants `autoRefreshToken: false` — but a missing key reads the same wherever it is caught.
- **`/login`** says "Other sluggers never see your number. It stays with sign-in; members see only the
  display name you choose." — true by construction: the phone lives in `auth.users`, which no client
  role can read, and `members` has no phone column.

### Recorded as still open, on the issue

Retention and deletion policy for every table (`agent_traces` keeps `user_message` indefinitely and
cascades on `auth.users` delete while `audit_events` anonymises); a data-export path; a privacy page
and a consent text for the AI route — these are owner-authored statements about the product, not
code; the 6.37 MB legacy JSON imported at module scope on `/`; the 168 unreachable prerendered legacy
pages; session refresh on read paths and the `middleware` → `proxy` convention. Each is a change with
its own decision to record; none is a one-line fix, and bundling them here would hide that.

### The evidence

Four `console.*` calls in all of `src/` before this change, one of them the CSP report. `tests/
observability.test.mjs` (new) executes the line builder against an error carrying a phone number in
its message and asserts the number never reaches the log; exercises the sweep with fifty keys; and
asserts the factories and the login copy in source.

**Status:** DONE for the four items above (they are verifiable in code); the rest of #144 stays open.

---

## D-95 — The public surface renders spot imagery through `next/image`'s server half only; the client component is gone, and the Lighthouse script budget returns to 176 KiB

**Date:** 2026-09-06
**Scope:** `src/lib/image-props.ts` (new), `src/components/SpotPhoto.tsx`, `src/components/SpotDirectorySection.tsx`, `lighthouserc.json`, `tests/spot-photos.test.mjs`. Issue #160; closes the commitment in D-94.

### What was wrong, precisely

D-94 measured a second copy of the ten `next/image` client modules in `/spots/[slug]`'s own chunk and
attributed it to Turbopack chunking around the first page-local client components (D-85). Reading
the page's RSC payload while fixing it showed the sharper fact: on `/spots/Horner-Rd` **no client
reference points at `next/image` at all** — Horner Rd has no diagram, so `SpotPhoto` never renders
`<Image>` — yet the page's chunk carried the whole runtime, because `SpotPhoto` *imported* it.
`next/image`'s entry module (`next/dist/shared/lib/image-external.js`) `require()`s the
`'use client'` component at top level, so any import of `next/image` from a server component puts the
client runtime into every page that renders that component. `getImageProps` from the same entry does
not help: it drags the same require in (verified — the chunk hash did not change). The home page paid
the same price for two 22px PNG icons in `SpotDirectorySection`.

### The decision

`src/lib/image-props.ts` calls the function `getImageProps` wraps — `getImgProps` from Next's shared
lib — with the two arguments `image-external.js` passes it (the default loader and the image config
Next defines into every bundle as `process.env.__NEXT_IMAGE_OPTS`, falling back inside `getImgProps`
to `imageConfigDefault`, which is this repo's configuration). The two server components spread the
result onto a plain `<img>` with `alt` explicit. The markup is what `<Image>` rendered: the same
`/_next/image?url=…&w=…&q=75` `srcset` for the same `sizes`, `loading="lazy"`, `decoding="async"`,
width and height. Nothing on the public surface used the client component's behaviour (`placeholder`,
`onLoad`, `fill`), and the header of `lib/image-props.ts` says where that behaviour still belongs.
The helper is the one file allowed to name `next/dist/...` internals; `tests/spot-photos.test.mjs`
pins that, pins that nothing under `src/` imports `next/image`, and pins the helper's arguments so a
future `images.*` key in `next.config` keeps being honoured.

### The measurement

CI's own `Lighthouse budgets` job (transfer bytes, headers included, the number the budget is
asserted against), read from the uploaded reports of the last `main` run before this change
(PR #159's head) and of PR #161's head:

| page | before: bytes / requests | after | change | headroom under 180,224 |
|---|---|---|---|---|
| `/` | 174,515 / 9 | 171,074 / 8 | −3,441 | 9,150 |
| `/spots/Horner-Rd` | 181,815 / 10 | 172,947 / 9 | −8,868 | 7,277 (4.0%) |

Locally (mobile viewport, every `script` response gzipped, same build machine before and after),
including a spot that does carry a diagram:

| page | before: scripts / gzipped bytes | after | change |
|---|---|---|---|
| `/` | 9 / 164,300 | 8 / 161,953 | −2,347 |
| `/spots/Horner-Rd` (no diagram) | 10 / 170,469 | 9 / 162,697 | −7,772 |
| `/spots/Bobs-Old-Keene-Mill-Rd` (diagram) | 10 / 170,469 | 9 / 162,697 | −7,772 |

The spot page's page-local chunk is now the two check-in buttons alone (744 bytes gzipped, was
6,169 with the image runtime inside it), and the shared image chunk is gone from both pages.
The optimizer answers the generated URLs (`w=640`, `w=1080`, the 32px icon: all 200).

`lighthouserc.json`'s `resource-summary:script:size` goes back to **180,224 (176 KiB)**, as D-94
committed; the saving is larger than the 1,396 bytes the budget was over by and larger than the
7,388 D-85 added, so the margin D-64 wanted is back without a third number.

### Rejected alternatives

- **Plain submit buttons instead of `useFormStatus`** (option 1 on #160). Would have removed the
  page-local chunk, but the image runtime it carried was the cost, not the buttons (744 bytes), and
  D-85's pending state survives.
- **A hand-rolled `srcset`.** The optimizer rejects widths outside `deviceSizes`/`imageSizes`; a copy
  of the algorithm drifts from Next's the first time either changes. Calling Next's function does not.
- **Keep `import { getImageProps } from 'next/image'`.** Measured: identical chunk. The entry module
  is the problem, not the export.

**Status:** DONE. The Lighthouse job passed at 180,224 on PR #161's head with the figures above, which
are also on #160; the rendered markup is verifiable in the build.

---

## D-96 — #33 bullet 3 has four prerequisites, not one. Three are now gates; the CSP stays report-only. Issue #33

**Date:** 2026-12-12

### What prompted it

D-48 shipped the CSP report-only and named one blocker — `script-src 'unsafe-inline'` for Next's
inline bootstrap — with `tests/security-headers.test.mjs` as the tripwire on it. That was right and
it is unchanged. What it did not have was an account of what *else* an enforced policy would block,
because #33's second bullet expected that account to come from the collector D-48 built, and the
collector has produced nothing.

It has produced nothing for reasons that have nothing to do with the collector: `sluglines.com` is
still the WordPress site until the #25 DNS cutover, and Vercel Authentication blocks every preview
(#47), so no browser a visitor controls has ever loaded this app. **Waiting for reports is waiting on
two other issues.** Part of the inventory does not need a browser, and that part had never been
computed.

`Docs/2026-12-12-csp-enforcement-readiness.md` is the measurement. This entry is the decision it
supports.

### Decided

**The CSP stays report-only.** No prerequisite for enforcement is satisfied and no decision authorises
it. Nothing in this change touches `CSP_REPORT_ONLY`, `contentSecurityPolicy()` or any directive —
the policy is byte-identical. What changes is that three of the four prerequisites now fail a gate
instead of a code review.

### The fourth prerequisite, which was not known

`img-src 'self' data: blob:` was written in D-48 and nothing ever checked the app's own markup
against it. **98 of the 393 built legacy routes render 192 off-origin `<img>` elements from 18
hosts.** Measured through `getLegacyRouteForPath` and the `sanitizeLegacyHtml` call that feeds
`dangerouslySetInnerHTML` in `LegacyContentPage` — the markup a browser receives, not the markup in
`legacy-site-content.json` — and corroborated independently in the build output, where 95 of 123
prerendered HTML files carry one across the same 18 hosts.

`src/lib/legacy-html.ts` allows `img src` and `safeUrl` permits `https:`, so absolute off-origin
image URLs survive sanitization by design; `internalizeUrl` additionally keeps
`sluglines.com/wp-content/` absolute on purpose. 151 of the 192 are that host — the one being
decommissioned at #25 — so those 98 pages lose their images at the cutover whether or not the CSP is
ever enforced. The CSP is the instrument that noticed, not the cause.

This is D-55 defect 2 at scale. That one found three hotlinked photographs on `/how-it-works` and
removed them because they were decorative (`alt=""`); re-hosting was blocked then, and still is, on
the third-party rights review in **#39**. These 192 are not uniformly decorative, so the answer is a
content decision rather than a deletion.

### What is now a gate

- `tests/csp-violation-inventory.test.mjs` (new). While any rendered legacy route serves an
  off-origin `<img>` from a host `img-src` does not name, the emitted header must be the report-only
  name. It also rejects `img-src https:` — the cheap fix for 18 hosts, and an exfiltration channel for
  the same reason a wildcard `connect-src` is. And it asserts the inventory is *bounded*: the
  sanitizer drops `script`, `iframe`, `link`, `style`, `object`, `embed`, `video`, `audio` and
  `source` subtrees, so `img` is the only resource channel archived markup has, which is what makes
  an img-only scan a complete account of that surface rather than the convenient part of it.
- `tests/security-headers.test.mjs` now asserts **both branches of `supabaseOrigins()`**. The
  configured branch — the one production ships — was asserted nowhere, because no checkout has
  `NEXT_PUBLIC_SUPABASE_URL` set, so the suite only ever saw the unset one. It now checks that a
  configured project contributes its https origin *and* its `wss://` host and nothing else, that a URL
  given with a path yields the origin rather than the path, and that both the unset and the malformed
  cases warn in the build log exactly once. Realtime's WebSocket is the reason: `connect-src` governs
  it, `wss:` is a separate scheme, and a policy naming only the https origin breaks presence while
  leaving every REST call working — the hardest version of this bug to read from a report.
- A tripwire on the D-52 coupling: if the policy this build emits names no `wss://` origin, the header
  must be the report-only name. Vacuous in a correctly configured production build, load-bearing in
  this checkout, in CI, and on Vercel Preview.
- The reporting headers' *internal* consistency. `report-to` names a group, not a URL, and
  `Reporting-Endpoints` has to define that exact group name. `report-to csp-endpoint` beside a header
  defining `reports=` is syntactically valid, passes a "both mention the path" check, and reports
  nowhere — the one failure mode that makes a report-only period produce no evidence while appearing
  to. The collector's location is now derived from `CSP_REPORT_PATH` rather than restated, so renaming
  the constant without moving the route fails here instead of 404ing every report.
- The exact header set and the exact source list of every directive. A `csp.includes()` check for
  `default-src 'self'` is also satisfied by `default-src 'self' https:`, which is the shape a policy
  drifts into one "just this one origin" at a time. `Permissions-Policy` is pinned whole, which also
  pins the §9 voice feature: `microphone=(self)` is a deliberate change to a denied-outright control
  and should fail a gate. `upgrade-insecure-requests` is asserted present **iff** enforced, in both
  directions — D-55 defect 1 was emitting it while report-only, where it is ignored and costs a
  console error per page load, and re-adding it unconditionally reads as harmless hardening.
- `script-src` must not carry `'unsafe-eval'`, `https:`, `http:`, `data:` or `*`. Its one recorded
  weakening is `'unsafe-inline'`; nothing asserted the absence of the others.

### What was not done, and why

**`'unsafe-inline'` was not removed from `script-src`.** It is not avoidable without a behavioural
change. All 123 prerendered documents carry an inline `<script>` and **none** carries a `nonce`; the
content is the RSC flight payload (`self.__next_f.push(…)`), which differs per route and per render,
so a hash allow-list is not a stable set. The nonce path needs the header set per request in
`src/middleware.ts` — whose matcher deliberately excludes the `_next/`, `/api/` and static-asset paths
that security headers exist to cover, which is why D-48 chose `next.config.js` in the first place —
and makes every document dynamic, trading away 123 prerendered documents and the 393-route legacy
archive against the §10 LCP budget. That is a decision with a cost, and it is not this change's.

**`'unsafe-inline'` was not removed from `style-src`** either, for a sharper reason than D-48 gave:
122 of the 123 prerendered documents carry `style="…"` attributes authored by **this app's own
components**, not by Next — 14 on `/how-it-works` alone, all `var(--token)` values from the §10
palette. `style-src-attr` falls back to `style-src`, so removing it breaks the design tokens. It is
now pinned by an exact-source-list assertion instead.

**No preview evidence is claimed.** None was gathered; §4 of the dated record says why none can be
from here. Whether a browser resolves the relative `Reporting-Endpoints` URL the way it resolves
`report-uri` is recorded as **unverified** and left unchanged — a wrong absolute URL is worse than a
relative one that at least resolves same-origin — and is named as the first thing to check when #25 or
#47 makes a deployment reachable.

### The owner prerequisite, exactly

One of the four is not repo-side. **#41 / D-52:** `connect-src` is built from
`NEXT_PUBLIC_SUPABASE_URL` at build time and it is unset everywhere this project can build, so every
such build emits `connect-src 'self'` alone and an enforced policy from one blocks every Supabase
request. D-52 confirmed from a second toolchain that nothing here can set it — the Vercel MCP surface
exposes no environment-variable management and no Vercel API token or CLI credential is present.

Vercel dashboard → Project Settings → Environment Variables, scoped **Preview**, all branches:
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for the staging branch, never the
production ref `bwpguotjzczmieeepczf`. Owner-only. D-52 carries the command that produces the values.

### Baseline N

57 test files / 2,098 assertion call sites, from 56 / 2,070. The header in
`Docs/consolidated-architecture.md` moves in this change, as `tests/baseline-n.test.mjs` requires.

**Status:** ADOPTED. The CSP stays report-only and #33 bullet 3 stays open with its four prerequisites
named. Per `AGENTS.md`'s definition of done, nothing here is closed by green CI: the gates prove the
policy is what this repository says it is, not that anyone has seen it working at a reachable URL.

---

## D-97 — The README describes the application as built: fresh-on-load counts and a visible-tab poll, `/board` and `/dashboard` as two screens. One freshness sentence, shared by all three count surfaces

**Date:** 2026-12-14
**Scope:** `README.md`, `src/lib/domain/public-counts.ts`,
`src/lib/domain/index.ts`, `src/lib/domain/fast-board.ts`, `src/lib/dashboard.ts`,
`src/components/CorridorStatusStrip.tsx`, `src/components/SpotLiveCounts.tsx`,
`src/components/FastBoard.tsx`, `tests/site-claims.test.mjs`, `tests/public-directory-ui.test.mjs`,
`tests/dashboard-fast-board.test.mjs`, `tests/sql-migration-harness.test.mjs`, and the baseline-N
header in `Docs/consolidated-architecture.md`. No SQL, no migration applied, no behaviour change
beyond one sentence rendered on two surfaces.

**Decision:** D-92 (issue #142) corrected the README's loudest untrue claims. Four survived it, and
they are corrected here from the implementation rather than from the specification:

1. **Freshness is stated as what the code does.** `/`, `/spots/[slug]` and `/dashboard` are
   `force-dynamic`, so a count is read on the request that renders it: *current as of the page load*.
   `/board` additionally re-renders itself through `LiveUpdated` every 30s **while its tab is
   visible**, and stops when it is hidden. Neither is a browser subscription. The README says both of
   those things in those words, and says there is no Supabase Realtime subscription anywhere in this
   code — the architecture as built is the authority here, and no realtime policy is invented.
2. **`/board` and `/dashboard` are documented as two screens.** The README gained a route table that
   names every public route, the `/login` → `/verify` → `/onboarding` flow with `?next=` carried
   through all three and `/dashboard` as the default landing, and the difference between the member's
   own screen (aggregates plus presence; redirects when signed out) and the pilot corridor's
   coordination board (`offers`/`reservations`, the state machine, a signed-out prompt in place of a
   redirect). `src/app/` is flat and the README says so, because §8's route-group split was never
   performed.
3. **The migration ledger names its own authority, and nothing more.** This branch originally rewrote
   the README's boundary bullet to "`0001`–`0025` applied, `0026`–`0030` applied nowhere" and
   corrected `supabase/migrations/README.md`, which still said production stood at `0001`–`0010`
   three months after D-77 took it to `0025`. Both parts were dropped in rebasing onto `cdbdc32`,
   for two different reasons, and neither is a retreat from the claim:
   - **The README boundary was already fixed, better.** PR #180 landed `0026` → `0025` in that
     sentence and added a check to `tests/site-claims.test.mjs` that *measures* the boundary from the
     `APPLIED:` headers instead of matching a span. That is the stronger gate, and it pins the
     sentence's exact wording, so rewriting the bullet would have broken it to say the same thing
     less checkably. The bullet keeps #180's wording and gains one clause: each file's own `APPLIED:`
     header is the record it summarises.
   - **`supabase/migrations/README.md` is owner-gated and stays unedited here.** `ci.yml`'s
     `migration-live-check` fires on *any* diff under `supabase/migrations/`, by path and not by file
     type, and demands the four `live-*` suites run with `REQUIRE_NO_SKIPS=1`. Those suites need
     preview-branch credentials that exist only as repo secrets the owner holds, so a one-word fix to
     a Markdown table in that directory cannot go green from here. Narrowing the trigger to exclude
     `*.md` would buy this PR a green check by making every future migration PR cheaper to land
     unverified, which is the whole thing the gate is for. **The correction is therefore still owed**
     — the production row of that table reads `0001`–`0010` and the truth is `0001`–`0025` (D-77) —
     and it belongs in its own PR that the owner runs the live suites against.

   `tests/sql-migration-harness.test.mjs` keeps the half of its new section that needs no README: each
   `APPLIED:` state must be one contiguous run, which is the property *any* boundary sentence depends
   on and which nothing checked before.
4. **`cp .env.example .env.local` named a file that has never existed in this repo.** Replaced with
   what is true: the gates and `npm run dev` run on a fresh clone with no credentials at all, because
   every read degrades to a stated `unavailable`; the two `NEXT_PUBLIC_SUPABASE_*` variables point at
   a preview branch when the data path is wanted; `SUPABASE_SERVICE_ROLE_KEY` is read only by the
   durable rate limiter and `/api/health`; and the `live-*` suites read `.env.preview.local` and skip
   without it.

**The one visible state added, and its limit.** `COUNTS_FRESHNESS_NOTE` ("Counts refresh with every
page load.") moves out of `CorridorStatusStrip`, where it already existed as a literal, into
`lib/domain/public-counts.ts`; `SpotLiveCounts` and `FastBoard` now render it too — they were the two
count surfaces with no freshness statement at all, one of them under a badge reading "Live counts". It
is rendered only in the `isLive` branch, so it never claims freshness for numbers nobody measured.
This is deliberately **not** a "last updated HH:MM" clock. `/board` has one because its page formats a
server render time in `BOARD_TIME_ZONE` and then polls; `/` and `/spots/[slug]` have no poll, and a
timestamp with nothing moving it invites the reader to expect that it will.

**Stale source claims corrected, bounded to what the headers prove.** `public-counts.ts` opened with
"NEITHER FUNCTION EXISTS YET … the migrations in this repo stop at `0004`"; `fast-board.ts` said the
aggregates "are not deployed"; `dashboard.ts` said `locations` is "not applied anywhere" and that
"there is no sign-in surface in this build yet". `0004` and `0005` are `APPLIED: production`, and
`/login`, `/verify` and `/onboarding` exist. Each comment now states what is applied and keeps the
`unavailable` path as a first-class outcome, which is what it is for: no credentials, no network, or
a database without `0005`.

**The freshness line wears the §10 palette, not the one this branch was written against.** D-96's
sibling (#179) migrated `FastBoard` off the retired sky/slate chrome while this branch was open, and
`tests/authenticated-surface-tokens.test.mjs` now fails on a literal `border-slate-200` in that file.
The new paragraph was written as `border-b border-slate-200` and is `border-b border-stone-200` here.
That gate is the reason the regression was caught in the rebase rather than in review, which is what a
measured palette check is for.

**What was deliberately not touched.** `Docs/2026-09-06-shipped.md` says production stands at
`0001`–`0026`; the `APPLIED:` header on `0026_revoke_anon_execute.sql` says `no`, and
`supabase/migrations/README.md` makes that header the record. A dated record is written once and never
edited, so the disagreement is resolved here by naming the authority rather than by editing it:
**`0026` is applied nowhere**, and a reader who trusts the dated record over the file headers will be
wrong about the one migration that closes the D-79 anon-execute gap. `AGENTS.md`'s "Supabase
(Postgres, Auth, Realtime)" is left alone: it names the platform, not a claim about this code, and
`AGENTS.md` is the rules file.

**Evidence:**
- `package.json` and the lockfile: `next` 16.3.4, `react`/`react-dom` 19.2.8 — "Next.js 16, React 19"
  in the stack table is the lockfile's own answer.
- `force-dynamic` is declared in `src/app/page.tsx`, `src/app/spots/[slug]/page.tsx` and
  `src/app/dashboard/page.tsx`. `src/components/LiveUpdated.tsx` is the only refresh anywhere in
  `src/` (`intervalMs = 30_000`, `document.visibilityState === 'visible'`, `router.refresh()`), and
  `tests/dashboard-fast-board.test.mjs` now asserts the absence of any poll or subscription in
  `/dashboard`'s own source.
- `APPLIED:` headers across `supabase/migrations/`: `production` for `0001`–`0025` (D-41, D-46,
  D-77), `no` for `0026`–`0030` (D-79, D-83, D-87, D-88, D-89). No migration file was edited.
- No `.env.example` is committed, and none ever was. `tests/site-claims.test.mjs` now fails on any
  repo-relative path the README names that does not resolve — the check that would have caught it.
- Gates on this change, rebased onto `cdbdc32` and run as six separate commands on Windows:
  `npm run test` **54 pass / 4 skip / 0 fail** (the skips are the `live-*` suites with no
  `.env.preview.local`), `lint` 0 errors / the same 2 pre-existing config warnings, `typecheck`
  clean, `build` clean at 421 generated pages, `sql:check` clean (30 migrations, 564 statements, 0
  violations), `e2e` **44 passed** across desktop and mobile Chromium. The Playwright run exercises
  the new `SpotLiveCounts` copy with no credentials, so it renders the `unavailable` branch, which is
  why the freshness sentence is asserted structurally rather than by a rendered pixel.
- Two blockers this branch carried before the rebase are **gone, fixed on `main` rather than here**,
  and the claim is withdrawn rather than restated: `npm run audit:check` **passes** (`{"moderate":7,
  "high":0,"critical":0}`, 0 at/above threshold) because `dd50d4a` cleared the 13 high/critical
  advisories, so the "dependency remediation is PR #175" caveat no longer applies; and
  `tests/spot-photos.test.mjs` passes on a Windows checkout because #160's `src/lib/image-props.ts`
  landed, so the "pre-existing Windows-only path-separator failure" this branch reported is no longer
  a real exception and should not be repeated in its description.

### Rejected alternatives

- **A "last updated" timestamp on the public count surfaces.** Rejected above: no poll backs it, and a
  clock that never moves is a worse claim than a sentence that is exactly true.
- **Rewriting the dated record so the two agree.** `AGENTS.md`: a dated file is written once and never
  edited. The disagreement is resolved by naming the authority.
- **Describing the board's poll as "live updates".** That is the phrase #142 spent its budget
  removing. The board re-renders itself; nothing is pushed to it.
- **Deleting the `unavailable` branches now that `0005` is applied to production.** They are the
  no-credentials and preview-branch paths, which every gate and every local run takes.
- **Documenting the route-group split `Docs/consolidated-architecture.md` §8 specifies.** It was never
  performed (corrected in place, 2026-09-05). The README describes the flat `src/app/` that exists.
- **Narrowing `ci.yml`'s `migration-live-check` path filter to exclude `*.md`.** It would have turned
  this PR's one red required check green in a single line, and it is the one change here that must not
  be made. The filter is deliberately by path: the gate's whole value is that nothing under
  `supabase/migrations/` merges without the live suites having actually run, and a filter that reasons
  about file type is a filter that can be wrong about which files matter. The cost of keeping it is
  that a Markdown correction in that directory needs owner credentials — which is the correct cost,
  paid in a separate PR, not avoided by making the gate cheaper for every migration after it.
- **Keeping `supabase/migrations/README.md` in this PR and leaving the check red.** Honest, and
  rejected only because it blocks four correct and independently verifiable changes behind one that
  cannot be verified from here at all. The stale table is recorded above as still owed rather than
  quietly dropped.

**Status:** DONE for the documentation and the one shared sentence. Issue #142 stays open under
`AGENTS.md`'s definition of done, like the rest of the #132–#142 train: nobody has seen this at a
deployed URL, because every preview is behind Vercel Authentication (#47) and `sluglines.com` is still
the WordPress site (#25).

---

## D-98 — A confirmed rider may withdraw only their own seat before ARRIVING; reopening never auto-promotes the waitlist

**Date:** 2026-09-16
**Scope:** `0031_confirmed_reservation_withdrawal.sql`, the M3 domain graph and operations, `/board`, and `Docs/intent/coordination-board.md`. Issue #148.

### Decision

Issue #133 correctly removed a rider's authority to cancel the driver's offer, but left a rider with a
CONFIRMED seat unable to withdraw it. Before the driver advances the offer to ARRIVING, that rider may
withdraw only their own reservation. The reservation becomes `CANCELLED`; the offer reaches its reopened
state through the legal `CONFIRMED -> RELEASED -> (OPEN | PARTIALLY_RESERVED)` ledger hops, based on the
remaining occupied seats. The actor is always derived from `auth.uid()`; no caller can name a rider or
change another reservation.

The withdrawal does not invoke `promote_from_waitlist()`. It marks the offer so the existing scheduled
`promote_waitlist_sweep()` skips its withdrawal-opened seats; the poster decides whether to invoke the
new poster-only manual promotion entry point. That function delegates selection to the existing per-offer
FIFO primitive, which takes the oldest ACTIVE waitlist entry and cannot select a later rider. With no
ACTIVE entry, the seat remains open for ordinary reservation.

No notification/outbox work is included: this repository has no delivery system to extend, and external
notification would be a separate decision and slice.

### Rejected alternatives

- **Restore rider access to `offer_cancel`.** Rejected: cancelling an offer cancels every rider's seat;
  D-83 established that authority belongs to the poster or a moderator.
- **Direct `CONFIRMED -> OPEN` or `CONFIRMED -> PARTIALLY_RESERVED` edges.** Rejected: the M3 machine
  records seat release through transient `RELEASED`, preserving one revision-checked ledger hop per move.
- **Automatic promotion when the rider withdraws.** Rejected: the poster chooses when the newly open
  seat reaches the waitlist, while FIFO prevents choosing a later rider.

**Evidence:** Issue #148 documents the gap created by #133; the owner selected this rider-scoped,
manual-FIFO outcome. The migration remains `APPLIED: no`; applying it and observing a named deployment
remain owner-authorised work.

**Status:** ADOPTED.

---

## D-99 — 0031 ran on preview, but the committed migration ledger cannot yet record that fact

**Date:** 2026-09-16
**Scope:** `0031_confirmed_reservation_withdrawal.sql`, the preview target `xqonrogwwytkmqfinszp`, and issue #148 / PR #169.

### What was observed

Under explicit owner authorisation, `0031_confirmed_reservation_withdrawal.sql` executed in one transaction against the named non-production preview target. A direct read-back confirmed the `offers.manual_waitlist_promotion_only` column and the effective grants required by the migration: `anon` cannot execute `offer_release_seat`, `offer_promote_waitlist`, or `promote_waitlist_sweep`; `authenticated` can execute the two client entry points and cannot execute the scheduler. The required credential-gated suites then passed without skips: `live-definer-grants`, `live-public-surface`, `live-rate-limit`, and `live-rls` (85 assertions).

### Why the header remains unchanged

`0031` still says `APPLIED: no` because every predecessor from `0026` through `0030` is also recorded `APPLIED: no`. The migration harness deliberately rejects a later `APPLIED: preview` marker when an earlier ordinal claims a lower state. Changing only `0031` would therefore make the committed ledger fail and would not describe a coherent database sequence. Conversely, changing the earlier markers from source inspection or partial behavioral evidence would invent application history.

### What closes this record

A read-only reconciliation must establish, for each of `0026`–`0030`, whether the target's effective schema matches its migration, and whether any predecessor needs an authorised application. Once that evidence exists, the records may be updated together in ordinal order, with each target and date named in its header. Until then, CI cannot be made green by claiming a migration history that has not been verified.

**Status:** BLOCKED.

---

## D-100 — The preview migration ledger for 0026–0031 is restored from authoritative evidence

**Date:** 2026-09-16
**Scope:** preview branch `phase-3-4-staging` (`xqonrogwwytkmqfinszp`); migration headers `0026`–`0031`; `supabase/migrations/README.md`; and PR #169.

### Decision

The `APPLIED:` and `TARGET:` header comments for `0026`–`0030` are restored to their actual preview state: applied to `xqonrogwwytkmqfinszp` on 2026-09-06, one file per apply, with no production application. `0031` records its owner-authorised preview application on 2026-09-16. These are header-only corrections; no migration statement changes.

### Evidence

Commit `e9230a0a0a1498e6d0184b6ee5963aed5b200a34` on `origin/rehearse/0027-0030-preview`, authored and committed at `2026-09-06T23:17:03Z`, records the sequential preview rehearsal: `0009`, `0010`, and `0026` had not reached the target, then `0027`–`0030` each ran as their own apply. Its diff includes the dated header records and `Docs/2026-09-06-rehearsal-0027-0030-preview.md`. That commit is not an ancestor of PR #169, explaining why its record disappeared from the current branch without the database state changing.

Read-only catalog reconciliation against the named preview target verified the effective `0026`–`0030` function bodies, grants, policy, indexes, and the migration owner's default privileges. The authorised `0031` transaction was read back directly, then `live-definer-grants`, `live-public-surface`, `live-rate-limit`, and `live-rls` passed without skips (85 RLS assertions). No production target was contacted.

D-99's evidence condition is therefore satisfied. GitHub Actions still lacks the preview credentials required to execute those suites in CI; that availability is a separate CI configuration blocker, not a reason to falsify this migration ledger.

**Status:** DONE.

---

## D-101 — `/` reads a generated extract, not the legacy archive. Issue #144

**Date:** 2026-12-25
**Scope:** `src/app/page.tsx`, `src/components/RecentPostsSection.tsx`, `src/data/home-archive.json`, `scripts/home-archive.mjs`, `tests/home-archive.test.mjs`. One bullet of #144; the rest of that issue stays open.

### Decision

The home page stops importing `src/data/legacy-site-content.json` (6.4 MB). It used it for its canonical and Open Graph fields and three archive titles. Those values now come from `src/data/home-archive.json`, generated from the same functions. `legacy-content.ts` and `legacy-posts.ts` are unchanged, and every prerendered legacy page still reads the archive.

### Evidence

Loading each built route's server entry in a fresh process: `/` was the only `force-dynamic` page measured that evaluated the 6,029,734-byte archive chunk (`/spots/[slug]`, `/board`, `/dashboard` and `/onboarding` did not). It cost about 23 MB more memory than those pages. That is a local measurement, not a Vercel cold start.

`tests/home-archive.test.mjs` failed on the previous code. It walks the runtime imports of every page, route, layout and the middleware, except a named list of prerendered archive pages, and compares the extract with the archive, so a content migration that forgets to regenerate it is a red test.

### Rejected

Prerendering `/` instead: its counts are read per request on purpose (§8 M1).

**Status:** PENDING. Closes when the home page has been seen working at the deployed URL.

---

## D-102 — `src/middleware.ts` becomes `src/proxy.ts`, which moves it from the Edge runtime to Node.js. Issue #144

**Date:** 2026-12-25
**Scope:** `src/proxy.ts` (renamed from `src/middleware.ts`), its tests, and comments that name it. One bullet of #144.

### Decision

Next 16 deprecates the `middleware` file convention and warns on every build. The file and its export are renamed to `proxy`; the matcher, the redirect policy and the robots guard are unchanged.

This is not only a rename. `middleware` built for the Edge runtime; `proxy` always runs on Node.js and Next does not allow configuring it. Nothing in this file uses an Edge-only API. Next's guide says to keep `middleware` only where Edge is required.

### Evidence

1,033 paths (the legacy inventory, its internal links, and edge cases) were requested under three `Host` values against a local production build before and after: 3,099 responses compared on status, `Location`, `X-Robots-Tag`, content type and page title, with no differences. `tests/legacy-redirects.test.mjs` now runs the matcher against sample paths, and the browser suite checks the 301 status and the robots header on served responses.

### What this does not show

Latency on Vercel. The proxy runs before every page, so its response times are compared on the production deployment after merge.

### Rejected

Staying on `middleware`: it works today, but the convention is deprecated and nothing here needs Edge.

**Status:** PENDING. Closes when the redirects and the 410 page have been seen working at the deployed URL.

---

## D-103 — The stale `APPLIED: no` comments in `0026`–`0030` are corrected. Issue #181

**Date:** 2026-12-25
**Scope:** one comment block in each of `0026`–`0030`; `tests/sql-migration-harness.test.mjs`.

### Decision

D-100 restored those files' `APPLIED: preview` headers but left a second block further down each file saying `APPLIED: no`. That block now points at the header instead of stating a status of its own. The harness fails if any migration carries more than one `APPLIED:` status line. It does not catch a status restated inside a sentence: `0011` line 63 still says `APPLIED: preview` under a `production` header, and is outside #181.

This uses the README's stale-comment exception: comments only, no statement changed, statement count unmoved.

### Evidence

The preview status rests on D-100 and commit `e9230a0`, not on this change. No database was contacted. Production has not run `0026`–`0031`; `0025` remains its highest migration.

**Status:** DONE.

---

## D-104 — The stale status sentence in `0011` is corrected. Follows D-103

**Date:** 2026-12-25
**Scope:** one header comment in `0011_agent_traces_and_kill_switches.sql`; `tests/sql-migration-harness.test.mjs`.

### Decision

`0011` has been `APPLIED: production` since D-77, but a sentence in its header comment still said `APPLIED: preview` and that the file was not yet a record of what a real database ran. The sentence keeps its reason for the seed rows and leaves the status to the header. This closes the gap D-103 left open.

The harness also fails if a migration says "this file is APPLIED" or "this migration is APPLIED" in a sentence. Other wordings are not caught.

This uses the README's stale-comment exception: comments only, no statement changed, statement count unmoved.

### Evidence

D-68, D-69 and D-70 each record that no database had run `0011` when its seed rows were added. Those rows were committed on 2026-09-02 (`769906c`, `6d22fab`, `00baa44`), before the preview apply was recorded (`09c0d4e`, D-75). No database was contacted.

**Status:** DONE.

---

## D-105 — The stale production-exposure comment in `0025` is corrected. Follows D-104

**Date:** 2026-12-25
**Scope:** one header comment in `0025_lock_down_definer_functions.sql`.

### Decision

The SCOPE comment still said seven functions from `0001`–`0003` "are a live production exposure today" and treated `0011`–`0024` as not yet shipped. Neither has been true since 2026-09-03. The comment now says that was the position when the file was written, and names the entries that closed it.

This uses the README's stale-comment exception: comments only, no statement changed, statement count unmoved. No test is added: the harness cannot tell a dated claim in prose from a current one.

### Evidence

D-76 records the seven functions revoked on production, probed before and after. D-77 records `0011`–`0025` applied there and 0 of 18 functions callable by `anon` or `authenticated`. This change rests on those entries; no database was contacted.

**Status:** DONE.

---

## D-106 — Archived links to `/wp-login.php` are corrected when rendered. Issue #190

**Date:** 2026-12-26
**Scope:** `src/lib/legacy-render.ts` (new), `src/lib/legacy-html.ts`, `src/components/LegacyContentPage.tsx`, `tests/legacy-login-links.test.mjs`, `tests/e2e/dead-login-links.spec.ts`.

### Decision

The archive keeps WordPress sign-in links whose target is a deliberate 410. `src/lib/legacy-render.ts` sends the bare URL (LOGIN) to `/login` and unwraps every other form of it, keeping the words, because registration and social sign-in have no equivalent here. The archived data is not edited and the 410 stays.

### Evidence

On `main` at `e912e52`, 223 of 403 prerendered HTML files linked to `/wp-login.php`; on this change none does. The other 180 files' `<main>` is identical, and the 223 differ only by this rule.

### Rejected

- Sending every form to `/login`: a "Facebook" link that opens phone sign-in is untrue.
- Changing the 410 to a redirect: it would hide the dead links.
- Editing the archive: it is the record of the old site.

**Status:** PENDING. Closes when a person clicks LOGIN on the deployed `/app` and reaches sign-in.

---

## D-107 — The leaderboard is cut. Closes §15 Q6. Refs #143

**Date:** 2026-12-26
**Scope:** `supabase/migrations/0032_cut_leaderboard_client_access.sql` (new), `tests/leaderboard-dashboard-schema.test.mjs`, §15 Q6 of `Docs/consolidated-architecture.md`.

### Decision

The owner decided to cut the leaderboard: no page uses it, and `get_leaderboard` returns member ids and parts of member names, against `0001`'s "no member directory" invariant. `0032` revokes execute on it from `public`, `anon` and `authenticated`. The function is revoked rather than dropped because `create or replace` keeps existing grants, so a later re-creation stays closed. `completed_rides`, its policies, `record_completed_rides_sweep()`, `app_settings` and `get_dashboard_summary()` are unchanged, and the sweep stays in #109's schedule.

The owner also decided that every member sees every offer while there is one corridor. No code changes for that, and #143 stays open for it.

### Evidence

Nothing in `src` or in the migration sequence calls `get_leaderboard`. The new test fails without `0032`. No database was contacted while writing it.

**Status:** PENDING. Closes when `0032` is applied to production and the grants are read back.

---

## D-108 — The five feature sweeps get a schedule file, which refuses to run before `0026` and `0030`. Issue #109

**Date:** 2026-12-26
**Scope:** `supabase/operations/2026-12-26-schedule-feature-sweeps.sql`, `tests/schedule-feature-sweeps.test.mjs`.

### Decision

`promote_waitlist_sweep` runs every minute, `expire_stale_incidents` and `record_completed_rides_sweep` every 5 minutes, `instantiate_recurring_offers` every 15 minutes, and `expire_stale_lostfound_items` hourly at minute 17. The reasons are in the file.

Migrations `0026`–`0031` go to the target first. The file enforces the two that matter: `0030`, because one bad template otherwise stops every member's recurring offers (D-89), and `0026`, because recording rides would otherwise fill a leaderboard that anonymous callers can read (D-79).

### Evidence

Read from each function's latest definition in `0014`–`0031`. No database was contacted, and the file has not been run anywhere.

### Rejected

- Scheduling the three independent jobs first: it needs a second file and a second production change for features nobody can yet use end to end.
- One cadence for all five: they protect different things.
- Adding the jobs to `/api/health` here: its single stale limit would misreport them (#194).

**Status:** PENDING. Closes when the jobs have been read back from production's `cron.job`, each has a `succeeded` run, and the evidence is on #109.

---

## D-109 — An expired session is refreshed in `src/proxy.ts`, before the page renders. Issue #144

**Date:** 2026-12-26
**Scope:** `src/proxy.ts`, `src/lib/supabase/proxy-session.ts`, `tests/proxy-session-refresh.test.mjs`. One bullet of #144.

### Decision

A Server Component cannot set cookies, so a session refreshed during a render was lost. The proxy now refreshes an expired session and writes the cookies to both the forwarded request and the response, with the `private, no-store` headers `@supabase/ssr` supplies.

It makes no auth call without a session cookie, for a current session, or on a legacy redirect or 410. It decides nothing about access: pages and routes keep their own `getUser()` checks.

A failed refresh costs a page at most 3 seconds. That one GET then renders signed out, and the browser keeps its cookies. Only a 400 from the auth server clears the session.

### Evidence

The new suite runs the real proxy against a fake auth server and failed before the change. A local production build against a fake Supabase refreshed on `/`, `/about-us` and `/dashboard`, served the next anonymous visitor a clean cached page, and passed 165 of 165 legacy routes.

### What this does not show

Any real signed-in session. Phone sign-in is off in production (#52).

### Rejected

- `getUser()` or `getClaims()` in the proxy: either can add a network call when the session is current.
- Leaving the library's own retries in place: up to 30 seconds per page during an outage.

**Status:** PENDING. Closes when a member's session has been seen to survive token expiry on a page visit at the deployed URL.

---

## D-110 — Retention periods for AI messages, incidents, lost-and-found and rides. Issue #144

**Date:** 2026-12-26
**Scope:** `supabase/migrations/0033_retention_sweeps.sql`, `supabase/operations/2026-12-26-schedule-retention-sweeps.sql`, `tests/retention-sweeps.test.mjs`.

### Decision

The owner set these periods. AI messages (`agent_traces`, `agent_tool_calls`) are deleted 30 days after they are created. Incidents and lost-and-found items are deleted, with their dependent rows, 90 days after they close. Rides are deleted, with their dependent rows, 12 months after the offer's last state change. Records still in a live state are never deleted, whatever their age. Data export is handled by email request during the pilot.

`0033` implements this as four sweeps that no client role can call. The operations file runs them daily.

**The ledger exception.** `offer_transitions` stays append-only while its offer exists. A row may be deleted only when it is over 12 months old and its offer is already gone, which happens only in the cascade from `sweep_ride_retention()`.

### Not decided

`audit_events` was to be kept 12 months with identities removed, then deleted. Its trigger refuses both, and the policy does not say when identity is removed from a member who still has an account. It is unchanged until the owner chooses.

### Evidence

`tests/retention-sweeps.test.mjs`, which models the SQL in memory. Neither file has been applied to a database.

**Status:** PENDING. Closes when `0033` has been rehearsed on preview and applied to production, the schedule has run there, and `cron.job_run_details` shows each job `succeeded`.

---

## D-111 — `:root` holds the §10 light tokens; `/board` and the error boundary join the §10 palette. Issue #134

**Date:** 2026-12-26
**Scope:** `src/app/globals.css`, `src/app/layout.tsx`, `src/app/board/page.tsx`, `src/app/error.tsx`, `PostSeatForm`, `ReserveSeatButton`, `BoardActionButton`, `scripts/contrast-check.mjs`, the surface token tests, `AGENTS.md`.

### Decision

`:root` in `globals.css` moves from the legacy dark shell to §10's light set: ground `#FAFAF8`, ink `#17202A`, accent `#2E7D46`, with `--driver`, `--rider` and `--urgent` under §10's names. This is the step D-62 and D-84 deferred. It became safe once every page painted its own light ground; it was needed because `<main>` is `min-h-screen`, so `--bg` is what shows below any short page. The footer goes light with the tokens.

`/board`, `PostSeatForm`, `ReserveSeatButton`, `BoardActionButton` and `error.tsx` move to §10, so no surface is left on the retired palette. `public-surface-tokens` and `authenticated-surface-tokens` enforce the files and the light `:root`; `contrast-check` checks every `:root` text token on every `:root` ground.

### Rejected

- Keeping the footer dark with its own colours: it would leave a second palette outside the token set.
- Painting `<main>` light and leaving `:root` dark: it hides the symptom and keeps two shells.

### Not done

§10's dark theme under `prefers-color-scheme` and its footer toggle.

**Status:** PENDING. Closes when a person sees no dark area under `/board`, `/login`, `/lostfound` and the 404 at the deployed URL, and sees the signed-in board legible.

---

## D-112 — Archived pages render one H1, and `/app`'s images and links have names; `/app` is axe-gated. Issue #141

**Date:** 2026-12-26
**Scope:** `src/lib/legacy-render.ts`, `tests/legacy-accessibility.test.mjs`, `tests/e2e/accessibility.spec.ts`, `tests/corridor-board.test.mjs`, `tests/legacy-login-links.test.mjs`.

### Decision

`src/lib/legacy-render.ts` corrects archived markup as it renders. A body H1 becomes an H2 at the same size, because `LegacyContentPage` supplies the page's H1. An alt-less image link takes the text of the other link on the page to the same address; the three `/app` images the archive marked decorative have text written from looking at them. An image nothing on its page describes is left alone rather than guessed at. This supersedes D-84's exclusion of `/app` from the axe gate and closes the item D-91 left open. The archived data is not edited.

### Rejected

- Describing the press photographs: their subjects cannot be verified.
- Hiding the thumbnail links from assistive technology: it would leave images without `alt`.
- Restyling in `globals.css`.

**Status:** PENDING. Closes when a person hears `/app` read sensibly by a screen reader on the deployed site.

---

## D-113 — Cloudflare Turnstile guards every OTP send, verified by Supabase Auth alone. Issue #120

**Date:** 2026-12-26
**Scope:** `src/components/TurnstileWidget.tsx`, `src/lib/turnstile.ts`, `src/lib/api/captcha-token.ts`, `src/lib/api/send-otp-route.ts`, `src/lib/api/otp-http.ts`, `src/lib/security-headers.mjs`, `LoginForm`, `VerifyForm`, `tests/turnstile-captcha.test.mjs`, `tests/e2e/turnstile.spec.ts`.

### Decision

The owner chose Turnstile. `/login` and the resend on `/verify` run the widget and send its token to `POST /api/auth/send-otp`, which passes it to Supabase as `options.captchaToken`. Supabase Auth is the only verifier, because tokens are single-use and a second check would spend the token first; the secret lives only in its dashboard. The widget is gated on the public, build-time `NEXT_PUBLIC_TURNSTILE_SITE_KEY`; unset, sign-in and the CSP are unchanged. Set, `script-src` and `frame-src` name `https://challenges.cloudflare.com`.

### Evidence

`tests/turnstile-captcha.test.mjs` and `tests/e2e/turnstile.spec.ts`, using Cloudflare's published test key. Neither exercises Cloudflare's real script or Supabase's real verification.

### Consequence

CAPTCHA must not be enabled in Supabase before a build carrying the site key is live, and must be disabled there before the key is removed. Production `/login` shows no form while phone sign-in is off, so the widget is first seen on production when #52 closes.

**Status:** PENDING. The code is done. D-8's CAPTCHA sub-item closes when the owner steps are done and a send without a token is refused.

---

## D-114 — A recorded ride carries the time it finished, not the time the sweep ran. Issue #191

**Date:** 2026-12-26
**Scope:** `supabase/migrations/0034_ride_completion_time.sql`, `supabase/operations/2026-12-26-schedule-feature-sweeps.sql`, `tests/leaderboard-dashboard-schema.test.mjs`, `tests/schedule-feature-sweeps.test.mjs`.

### Decision

`0034` re-creates `record_completed_ride(uuid)` to insert `offers.updated_at` as `completed_at`. COMPLETED is terminal and `apply_offer_transition()` is the only writer of that column, so it is the time of the last hop. The feature-sweep schedule now refuses to run until `0034` is applied, because `on conflict do nothing` would keep a wrongly dated row for good.

### Rejected

- Reading the time from `offer_transitions`: the same transaction writes both, so it is a second lookup for the same value.
- Correcting existing rows: production has never scheduled the sweep, so there are none there to correct.

### Evidence

All 34 migrations were run in order on a throwaway in-process Postgres 19 (PGlite). A ride finished three days earlier was recorded 72 hours late under `0033` and on time under `0034`. No shared database was contacted.

**Status:** PENDING. Closes when `0034` is applied to production before the feature sweeps are scheduled there.

---

## D-115 — Deleting an account takes the member's offers with it and gives back the seats they held. Issue #202

**Date:** 2026-12-26
**Scope:** `supabase/migrations/0035_account_deletion.sql`, `scripts/foreign-keys.mjs`, `tests/account-deletion.test.mjs`, `tests/retention-sweeps.test.mjs`, `tests/live-rls.test.mjs`.

### Decision

- **Offers:** a deleted poster's offers go with everything attached to them, as `0002`'s cascade always declared.
- **Seats:** a deleted rider's live seat is released through the state machine. Before this, deletion succeeded and left the seat taken by nobody. From ARRIVING on, the count stays, because no edge leads back.
- **Shared rows:** ETA notes and no-show reports go with whichever member they name. A resolved incident and an AI switch stay, with the member blanked.
- **Audit rows:** unchanged, per architecture §8 M7.
- **Guards:** a ledger row may now follow its offer at any age. The 12-month rule from D-110's `0033` moves to a guard on `offers`, which allows a delete only when the poster's account is gone or the offer closed over 12 months ago.

### Rejected

- Keeping a deleted poster's offers under a blank poster: `poster_id` is `not null`, and every rider-facing rule depends on it.
- Refusing deletion while a member has a live ride: a deletion request would then need a person to unpick it.
- Dropping the 12-month rule: any direct delete of an offer would then take its history silently.

### Evidence

All 35 migrations were run in order on a throwaway in-process Postgres 19 (PGlite), deleting `auth.users` rows as `supabase_auth_admin`. Under `0034`, a poster, a reported rider and a moderator were each refused, and a deleted rider's seat stayed taken. Under `0035` all are deleted, the seat can be booked again, the ride-retention sweep still works, and direct deletes of a ledger row or a recent offer are still refused. No shared database was contacted.

### Consequence

- A rider loses the ride without being told when its poster deletes their account. Notifications do not exist yet.
- Two members who share a ride and delete at the same moment can deadlock. Postgres cancels one with nothing changed, so whatever calls the deletion must retry on `40P01`. No screen offers deletion yet.
- The service role can still backdate a closed offer and then delete it. No client role can.

**Status:** PENDING. Closes when `0035` is applied to preview, `tests/live-rls.test.mjs` passes its account-deletion section there, and it is applied to production.

---

## D-116 — Phone numbers and emails are removed before text goes to Anthropic, not only before it is stored. Issue #200

**Date:** 2026-12-26
**Scope:** `src/lib/ai/agent.ts`, `src/lib/ai/tool-gate.ts`, `src/lib/domain/phone.ts`, `tests/ai-agent-runtime.test.mjs`, `tests/phone-otp-validation.test.mjs`.

### Decision

The owner chose redacting over disclosing. A turn redacts the member's message once and uses only that copy, for the model and for the trace. Tool results are redacted before the model reads them, because they can carry another member's words. The stored reply, tool arguments and result summaries are redacted too.

`redactPii` also missed a number followed by more digits: "703-555-0100 2 seats" went through whole. It now matches the usual 3-3-4 grouping wherever it ends, and skips record ids.

### Consequence

It matches shapes. A number spelled out in words, a name or an address still reaches Anthropic. The privacy page and AI consent drafts (PR 208) say messages are sent exactly as typed, which is no longer true; their wording has to change before they are approved.

**Status:** DONE for the code. No screen calls `/api/agent` yet, so there is nothing to see on the site.

---

## D-120 — `0032`–`0035` are applied to the preview branch. Issues #143, #144, #191, #202

**Date:** 2026-12-26
**Scope:** preview branch `phase-3-4-staging` (`xqonrogwwytkmqfinszp`); the headers of `0032`–`0035`; `README.md`; `supabase/migrations/README.md`.

### Decision

The owner authorised applying `0032`–`0035` to preview. Each ran as its own apply, in order. The headers now say `APPLIED: preview`; no statement changes. The `0035` header also switches on the account-deletion section of `tests/live-rls.test.mjs`.

### Evidence

Before: preview was at `0031`, with none of the new functions. After: the bodies of all eight functions hash the same as the files, neither `anon` nor `authenticated` can execute them or `get_leaderboard(uuid)`, the six foreign keys carry their new delete actions, and both triggers are enabled. The counts of members, offers, ledger rows and recorded rides did not change. D-117 to D-119 were reserved by another session when this was written.

### Consequence

The live account-deletion test runs in CI on this entry's own pull request, and must pass before it merges. Neither schedule file has run: preview has no `pg_cron`. Production was not contacted and remains at `0025`.

**Status:** DONE for preview. #191 and #202 stay open until production.

---

## D-117 — The D-74 security write-up is published in this repo. Closes #108

**Date:** 2026-12-26
**Scope:** `Docs/2026-09-02-security-finding-definer-anon-grants.md` (new), the header comment of `0025`.

### Decision

The owner chose to publish the write-up that D-75 and the `0025` header point at, which existed on one machine only. The text is unchanged apart from a note at the top saying how it ended. It was checked for credentials: it has none, and both project refs in it were already in this repo. The exposure it describes was closed on production on 2026-09-03 (D-76, D-77).

**Status:** DONE.

---

## D-118 — Audit records and cancelled recurring rides are deleted after 12 months. Closes D-110's open point. Issue #144

**Date:** 2026-12-26
**Scope:** `supabase/migrations/0036_audit_and_recurring_retention.sql`, `supabase/operations/2026-12-26-schedule-retention-sweeps.sql`, `tests/retention-sweeps.test.mjs`.

### Decision

The owner decided on 2026-12-26:

- `audit_events` rows are deleted 12 months after `created_at`. Actor ids stay on the row until then; nothing is anonymised earlier. This replaces "12 months with identities removed".
- A recurring ride is deleted, with its skipped dates, 12 months after it was cancelled. Active and paused ones are never deleted, whatever their age. That includes an active one whose end date has passed, because nothing cancels it.

`0036` implements both as sweeps no client role can call, and the retention schedule file runs them daily.

**The audit exception.** `audit_events` stays append-only for 12 months. After that a row may be deleted, never updated.

**Offers outlive the recurring ride that made them.** Deleting it only clears their link, and each offer keeps its own 12 months under D-110.

### Evidence

All 36 migrations were run in order on a throwaway in-process Postgres 19 (PGlite), and both sweeps were exercised on rows either side of the limit. `tests/retention-sweeps.test.mjs` holds the periods, states and guard. No shared database was contacted.

**Status:** PENDING. Closes when `0036` has been rehearsed on preview and applied to production, the schedule has run there, and `cron.job_run_details` shows each job `succeeded`.

---

## D-121 — `0026`–`0035` are applied to production by the owner

**Date:** 2026-12-26
**Scope:** production `bwpguotjzczmieeepczf`; the headers of `0026`–`0035`; `README.md`; `supabase/migrations/README.md`; the tests that pin those headers.

### Decision

The owner applied `0026`–`0035` to production in order, one file at a time, with `supabase db query --linked --file`. Every file had run on preview first (D-100, D-120). The headers now say `APPLIED: production`; no statement changes.

### Evidence

- **Owner's report:** all checks passed. The steps they were given check thirteen things: one or two per migration, that members can still post and reserve, and that the public counts are still public. The session that wrote this entry did not connect to production and has not seen the output.
- **Public health endpoint, afterwards:** `/api/health` at 07:48 UTC reported `ok`, 41 active spots, and both existing sweep jobs succeeding.

### Consequence

The anonymous-execute gap in D-79 and the rider-cancels-the-ride defect in D-83 are closed on production, and members who have used the site can have their accounts deleted. `0036` is not applied anywhere. Neither `2026-12-26` schedule file is part of this apply.

**Status:** DONE for the apply. The issues these migrations serve close when someone sees each one working on the deployed site.

---

## D-122 — 29 of the 43 undescribed archived images now have `alt`; the other 14 are third-party. Issue #210

**Date:** 2026-12-27
**Scope:** `src/lib/legacy-render.ts` (`DESCRIBED_IMAGES`), `tests/legacy-image-alt.test.mjs`.

### Decision

Issue #210 counted 43 images with no `alt` on 34 served archived pages. 29 now have one, each written from looking at the picture. The other 14 are left without, not guessed at. `alt=""` was rejected for them: it claims a picture is decorative, and these are lead photographs, maps and logos.

Four more images, which the archive marked `alt=""`, also get text, because each is the only content of a link.

### Evidence

- 19 were read from the old site's WordPress uploads in the research archive that `Docs/asset-register.md` names.
- `/images/flyer-map.png`, used on two pages, was read there as `2019/05/flyer_map.png` and checked against the live file.
- 8, on 4 pages, are under the old site's `/images/`, and the four `alt=""` pictures are in its uploads. They were read from the live `sluglines.com`.

Nothing was copied into this repo.

### Consequence

The 14 are hot-linked from news sites and other third parties, one per page. `BLOCKED` in the test lists them exactly, so it fails if another image loses its `alt`, or if one of these gains one and stays listed. Ten of them are the only content of a link, which still has no name.

**Status:** DONE for the 29. PENDING for the 14, until someone who can see them writes a line each in `DESCRIBED_IMAGES`.

---

## D-123 — `0036` is applied to the preview branch, and both retention migrations are rehearsed there. Issue #144

**Date:** 2026-12-27
**Scope:** preview branch `phase-3-4-staging` (`xqonrogwwytkmqfinszp`); the header of `0036`; `supabase/migrations/README.md`.

### Decision

The owner authorised applying `0036` to preview. The header now says `APPLIED: preview`; no statement changes.

### Evidence

- **`0033`, before `0036` was applied:** rows a minute past each limit were deleted and rows a minute inside it were kept, for offers, incidents, lost-and-found items and AI messages. A four-year-old confirmed offer was kept, and a direct delete of recent ride history was refused.
- **`0036`, after it was applied:** the same held for audit records and cancelled recurring rides. A five-year-old active recurring ride was kept. Deleting a recent audit record and updating any audit record were refused.
- Neither `anon` nor `authenticated` can run any of the six sweeps.
- Each rehearsal ran in one transaction on made-up rows and rolled back; none were left. The three function bodies on preview match the file.

Preview has no `pg_cron`, so the schedule file has not run there. Production was not contacted.

**Status:** DONE for preview. #144 stays open until production.

---

## D-124 — A waiting rider who already has a seat leaves the queue. Issue #196

**Date:** 2026-12-27
**Scope:** `supabase/migrations/0037_waitlist_skip_seated_riders.sql`, `tests/waitlist-eta-noshow-schema.test.mjs`.

### Decision

Before promoting anyone, `promote_from_waitlist` cancels the waitlist entries of riders who already hold a live seat on that offer. The sweep records a failed offer in `audit_events`, at most once an hour per offer.

### Rejected

- **Skipping the entry but keeping it active:** the rider would keep a place in a queue they no longer need, and be seated again ahead of others if they gave the seat up.
- **Cancelling the entry inside `offer_reserve_seat`:** it has no defect of its own, and entries already stuck would stay stuck.

### Evidence

The issue's three steps were run on a throwaway Postgres 16 with every migration applied. At `0036` two sweeps promoted nobody and both entries stayed active. With `0037` the seated rider's entry was cancelled and the next rider got the seat. A forced failure was recorded once across two sweeps.

**Status:** PENDING. Closes when `0037` is applied to preview and production.

---

## D-125 — `/api/health` reads every scheduled job, and run history is kept 14 days. Issues #194, #195

**Date:** 2026-12-27
**Scope:** `supabase/migrations/0038_scheduled_job_health_all_jobs.sql`, `supabase/operations/2026-12-27-schedule-job-history-purge.sql`, `src/lib/domain/scheduled-jobs.ts`, `tests/scheduled-jobs.test.mjs`.

### Decision

- The reader names all fourteen jobs and returns each one's latest finished run, found through the primary key instead of by sorting the job's history.
- Each job has its own stale limit.
- A job counts as missing only once its schedule file says `APPLIED: production`. Until then it is reported if present. This keeps `scheduledJobs.healthy` true between this merge and the schedules being run.
- A daily job deletes run history older than 14 days.

### Evidence

- On 2026-12-27 the production health endpoint reported a statement timeout reading the jobs on one request in four.
- On a throwaway Postgres 16 with `pg_cron` and 260,000 history rows, the reader took 65 ms at `0008` and 1 ms at `0038`. All three schedule files ran, the reader returned fourteen jobs, and the purge left 14 days.

Production's own table size is not known, because no session reads that database.

### Consequence

A daily job reads as `never-run`, and so unhealthy, from the moment it is scheduled until its first run, up to a day later. The 200/503 status does not depend on it.

**Status:** PENDING. Closes when `0038` and the purge schedule are on production and `/api/health` shows the purge `succeeded`.

---

## D-126 — The site serves `/sitemap.xml` and `/robots.txt`. Issue #25

**Date:** 2026-12-27
**Scope:** `src/app/sitemap.ts`, `src/app/robots.ts`, `src/lib/sitemap-paths.ts`, `tests/sitemap.test.mjs`.

### Decision

- The sitemap lists the public pages, all fifty spot pages and the archived pages, as `https://sluglines.com` addresses. It is built from the data that serves them.
- `robots.txt` allows everything except `/api/`, on every host.
- Left out: pages that need sign-in, redirects, pages the crawl could not read, three second copies of a listed page, and four pages with no real content. All of them still open.

### Rejected

**Disallowing pages in `robots.txt` on the test hosts.** A crawler that may not fetch a page never sees its `X-Robots-Tag: noindex`, and can still list the address. The header stays the control.

### Evidence

Both addresses answered 404 on `sluglines.vercel.app` on 2026-12-27. On a local production build every listed page answered 200 with no redirect.

**Status:** DONE in code. Submitting the sitemap to search engines waits for the domain move (#25).

---

## D-127 — `0037` and `0038` are applied to the preview branch. Issues #194, #195, #196

**Date:** 2026-12-27
**Scope:** preview branch `phase-3-4-staging` (`xqonrogwwytkmqfinszp`); the headers of `0037` and `0038`; `supabase/migrations/README.md`.

### Decision

The owner authorised applying both to preview after reviewing #224. The headers now say `APPLIED: preview`; no statement changes.

### Evidence

- **`0037`:** the same rolled-back rehearsal ran before and after. Before, two sweeps left both waiting riders in the queue and seated nobody. After, the rider who already had a seat was cancelled and the next one was seated.
- **`0038`:** `anon` can call it, and it returns no rows, because preview has no `pg_cron`. Its behaviour with jobs was tested on a throwaway Postgres only (D-125).
- The three function bodies on preview match the files, no client role can run the waitlist functions, and no rehearsal rows were left.

Production was not contacted.

**Status:** DONE for preview. The issues stay open until production.

---

## D-128 — The old site's own pictures are served from this repo at their old addresses. Issues #25, #39

**Date:** 2026-12-28
**Scope:** `public/wp-content/uploads/`, `public/images/`, `tests/legacy-images-local.test.mjs`, `Docs/asset-register.md`. No page, archive entry or redirect changes.

### Decision

The owner reviewed the pictures one by one on a private page that showed what was known about each, and on 2026-12-28 wrote: "all pictures are mine". 111 files go into `public/` at the path the archived pages already name on `sluglines.com`. When the domain moves here the addresses resolve to these files, so nothing on a page is edited.

This rests on the owner's statement. It replaces D-58's hold for the pictures listed here, including maps drawn on Google imagery and graphics with agency logos. The register records which those are.

### Evidence

- **Source:** the old site's own export of 2023-03-04. Three are the full-size versions, linked from a page, of a reviewed picture. Five were in the export under another name and matched by eye.
- **Privacy:** the register bars photographs with commuters or readable plates "without remediation". In 19 files, number plates and the faces of people who had not posed are blurred out. Three pictures keep a face: a selfie in `Signs-Changed-at-the-Old-Hechingers-Lot.png`, a presenter at a public meeting, and an Express Lanes worker posing.
- **Size:** photographs wider than 1600 px are reduced to that. No file holds camera or location data.

### Not included

- `2019/10/Springfield-Metrobus.png`. The file itself records "WMATA photo by Larry Levine" as its creator, found after the review, so the owner had not seen it.
- Two maps credited to Fairfax County that a page links to but does not show. The owner has not reviewed them.
- 15 pictures under `/images/` that are not in the export.

These 18 stay on their pages and break when the domain moves. `MISSING` in the test lists them exactly.

**Status:** DONE in code. PENDING: the owner's decision on the 18, and a check on `sluglines.com` after the domain move (#25).

---

## D-129 — The Metrobus photo is removed from its page. Issues #25, #39

**Date:** 2026-12-28
**Scope:** `src/lib/legacy-render.ts` (`REMOVED_IMAGES`), `tests/legacy-images-local.test.mjs`.

### Decision

D-128 held back `2019/10/Springfield-Metrobus.png` because the file records "WMATA photo by Larry Levine" as its creator. The owner has decided to remove it. `/slugging-as-an-alternative-mode-of-transportation-during-the-metrobus-strike` no longer shows it; the article is unchanged.

The archive is not edited. The picture is dropped when the page is rendered, like every other correction to an archived page. This is an owner-directed exception to the content-preservation rule, for this one picture.

### Consequence

17 of D-128's 18 gaps are left.

**Status:** DONE in code. PENDING: a look at the live page after merge.

---

## D-130 — The last 17 pictures nothing can serve are cleared from the archived pages. Issues #25, #39

**Date:** 2026-12-28
**Scope:** `src/lib/legacy-render.ts` (`REMOVED_IMAGES`, `REPLACED_LINKS`), `tests/legacy-images-local.test.mjs`, `tests/legacy-accessibility.test.mjs`, `tests/legacy-login-links.test.mjs`.

### Decision

The owner chose to clear the 17 gaps D-129 left, so that no page has a broken picture after the domain moves.

- **15 pictures under `/images/` come off their pages:** three annotated views on the 2019 Metro shutdown pages, one on a 2018 article, and nine press thumbnails and two store badges on `/app` and `/mobile-app`. They are not in the old site's export. Each press headline keeps its own link, and the badges become text links with the words they showed.
- **Two Fairfax County maps** were linked, not shown, on `/bobs-slug-line-and-parking-relocation-plan`. Those links now open the county's own presentation, which the page already links to and which covers both locations on slides 14 to 16.

The archive is not edited. This extends D-129's owner-directed exception to the content-preservation rule to these pictures only.

### Evidence

The presentation was fetched on 2026-12-28 and names both temporary locations. `tests/legacy-images-local.test.mjs` no longer has a list of gaps: every old-site picture on a served archived page must now be in `public/`.

### Consequence

The live WordPress site still serves the 15 until the domain moves, so they can be copied from there before then if the owner changes their mind. Nine linked PDFs on the old site are a separate gap, still open on #25.

**Status:** DONE in code. PENDING: a look at the live pages after merge.

---

## D-131 — The old site's nine linked PDFs are served from this repo. Issues #25, #39

**Date:** 2026-12-28
**Scope:** `public/wp-content/uploads/**.pdf`, `public/a/wp-content/uploads/2016/08/Navy-Yard1.pdf`, `tests/legacy-images-local.test.mjs`, `Docs/asset-register.md`.

### Decision

The owner asked for the nine PDFs that pages link to, each checked for personal details first. Each is at its exact old address, so no page is edited and the links work once the domain points here.

- **Five are Sluglines' own flyers:** I-66, I-66 Gainesville, Staffordboro, Tysons and Navy Yard. The Navy Yard one was matched by content: its heading is the label the spot page's link uses.
- **Four came from others:** two Pentagon parking notices (VDOT, WHS and Express Lanes), a 395 Express Lanes fact sheet (Transurban) and the Mine Road and Staffordboro sign maps. `Docs/asset-register.md` lists them.

### Changes made to the files

- The fact sheet named a Transurban employee with a work email and direct phone number. That one line is removed; nothing else on the sheet is.
- Author names in document properties and map annotations are removed from all nine.
- Kept: the site's own `admin@` addresses and the WHS office phone number, which are public contacts.

### Evidence

Every page was read as text and looked at as an image. The PDFs contain no attachments or scripts. `tests/legacy-images-local.test.mjs` now requires every old-site PDF a page links to, except two found in neither the export nor the owner's folders: `/docs/Metro-Summer-Shutdown-Slugging-Options.pdf` and `/a/wp-content/uploads/2018/01/I-66-Sluglines.pdf`.

### Consequence

Those two links, on three archived pages, are already dead and stay so until a later change drops them.

**Status:** DONE in code. PENDING: the links open here only after the domain moves (#25).

---

## D-132 — Links to the two old PDFs found nowhere are dropped, and their words stay. Issue #25

**Date:** 2026-12-28
**Scope:** `src/lib/legacy-render.ts` (`DEAD_LINKS`), `tests/legacy-images-local.test.mjs`.

### Decision

The owner chose to clear the two dead links D-131 left. On `/metro-shutdown-2019`, `/metroshutdown-2019` and the 2018 I-66 tolls article, the linked words are now plain text. The archive is not edited.

### Evidence

`Metro-Summer-Shutdown-Slugging-Options.pdf` and `I-66-Sluglines.pdf` are in neither the old site's export nor the owner's folders. The surviving I-66 flyer was not substituted: it lists seven afternoon locations where the article says five. The test now requires every old-site PDF a page links to, with no exceptions.

**Status:** DONE in code. PENDING: a look at the live pages after merge.

---

## D-133 — sluglines.com moves before phone sign-in works. Issues #25, #52

**Date:** 2026-12-28
**Scope:** `Docs/runbooks/dns-cutover.md`, `src/app/lostfound/page.tsx`.

### Decision

The owner chose to prepare the domain move now, with sign-in and ride posting off at first. `/login` already says sign-in is unavailable.

`/lostfound` no longer says the old board "stays readable during the changeover". Once the domain moves, the old forum has no public address.

### Evidence

- `scripts/verify-legacy-routes.mjs` passed 165 of 165 on `sluglines.vercel.app` on 2026-12-28, and Vercel recorded no runtime errors in the 7 days before.
- The old forum's newest topic, on Lost & Found, was five months old that day.
- `sluglines.com` has no MX record, so mail to `admin@` falls back to the web server's address and would stop at the move. The runbook proposes an MX record to `mail.sluglines.com`; that it delivers is untested.

**Status:** DONE for the page text and runbook. PENDING, owner-performed: the domain in Vercel, the mail record and test, the TTL, and the move itself.

---

## D-134 — The site's contact address is sluglinesdotcom@gmail.com until admin@ has a mailbox. Issue #25

**Date:** 2026-12-28
**Scope:** `src/lib/contact.ts`, `src/app/layout.tsx`, `src/lib/legacy-render.ts`, `Docs/runbooks/dns-cutover.md`, and the tests for them.

### Decision

The owner asked to use this Gmail address for now, because `admin@sluglines.com` still has to be configured. The footer and the archived About Us page show it. The archive is not edited; the address changes as the page is rendered.

Mail no longer blocks the domain move, so the MX record proposed in D-133 is dropped from the runbook.

### Consequence

Four of the old flyers (D-131) and some archived pictures still show an `admin@` address, as a record of their time. The privacy page draft in PR #208 also names `admin@sluglines.com` and must use the address in `src/lib/contact.ts` before it is published.

**Status:** DONE in code. PENDING, owner-performed: a mailbox for `admin@sluglines.com`.

---

## D-135 — Pickup pages show their transit info, links, both line lists and dated directions. Issue #77

**Date:** 2026-12-28
**Scope:** `src/lib/domain/public-location.ts`, `src/lib/domain/spot-line-guide.ts`, `src/lib/domain/locations.ts` (`isShownExternalLinkUrl`), `src/components/{SpotLines,SpotDetailLayout,SpotPhoto}.tsx`, `tests/public-directory-ui.test.mjs`. No migration and no directory data change.

### Decision

A comparison of the live old and new sites on 2026-12-28 found gaps in the pickup pages. The owner chose to fix the text first.

- **Transit info and external links** show on every spot that has them. Both read paths take them from the committed directory, as `image` and `provenance` already are. This closes the `TODO(#77)` without changing `get_public_location`.
- **Lines out and lines back** have separate headings. The page had one "Known destinations" list that preferred `linesTo`, the return lines.
- **Where each line stands** at the Pentagon, Rosslyn and L'Enfant Plaza, and the **directions** for Franconia-Springfield, Van Dorn St, Landmark Mall and Springfield Town Center, come from the old pages. They sit in their own module because `0009` and `0013` are generated from `locations.ts` and compared byte for byte. Each shows the old page's date, which is the condition D-58 set for dated notices.
- **One link is not rendered:** `horner-rd`'s "Park And Ride Lots" points at a bare IP address, so its owner is unknown. It stays in the data.
- The empty picture box no longer says the old site published no diagram. On 20 pages it did.

### Evidence

On `sluglines.vercel.app` that day, 8 of 40 spots showed transit info and 6 of 35 showed external links: only the inactive ones, which the database function does not return. About 15 pages listed the return lines as destinations.

### Consequence

The old facts are still unconfirmed, and the page says so. Many of the links are ten or more years old and were not checked. The 20 missing pictures are not part of this change.

**Status:** DONE in code. PENDING: a look at the live pages after merge.

---

## D-136 — Seven more pickup pages show their old pictures. Issues #18, #26

**Date:** 2026-12-28
**Scope:** `public/spots/`, `src/lib/domain/{locations,public-location}.ts`, `src/components/{SpotPhoto,SpotDetailLayout}.tsx`, `tests/spot-photos.test.mjs`, `Docs/asset-register.md`.

### Decision

The owner chose to bring back the missing pickup pictures, with dates on the old maps and without the Google aerials. Eight files go on seven pages:

- **Photographs:** Franconia-Springfield, Landmark Mall, Van Dorn St.
- **Maps:** Springfield Town Center, Route 3 - Gordon Rd, Route 610 - Staffordboro Blvd, and two for the Pentagon.

Each prints what it is and how old. D-58 held the maps back because an undated media slot would make them read as current; a caption answers that. Every picture links to its full-size file.

### Correction

The asset register and D-58 called the three `/images/` files Google aerials. They are photographs taken at the spot. The live files were opened to check. The register now says so.

### Not included

- **12 Google aerials**, for the reason D-58 gave.
- **The Frontier Garage route picture:** a Google Maps screenshot with Google's credit. Its seven steps are on the page as text (D-135).
- **The State Department flyer:** it announces a "new" line that never formed, and gives an address that has no mailbox yet.

### Consequence

15 of 50 spots have a picture. 13 of the 28 old pages that had one still have none here. #26 stays open for real photographs.

**Status:** DONE in code. PENDING: a look at the live pages after merge.

---

## D-137 — Old error pages, the RSS feed and two article maps. Issue #25

**Date:** 2026-12-28
**Scope:** `src/lib/{legacy-content,legacy-redirects,legacy-render,legacy-feed,gone-page}.ts`, `src/data/home-archive.json`, `src/app/feed/route.ts`, `src/app/layout.tsx`, `tests/{legacy-redirects,legacy-posts,legacy-login-links,home-archive}.test.mjs`.

### Decision

The owner chose the small fixes from the old-site comparison.

- **Three addresses showed visitors a migration error**, because the old site answered 500 for them. `/lost-and-found` now goes to `/lostfound` and `/maps` to `/spots`. `/form` answers 410: nothing records what it was. The 410 page now says "the old Sluglines site", since it no longer covers only the forum.
- **`/feed` serves RSS again:** the ten newest posts, with WordPress's own ids so a reader does not show them twice. Dates are the day each post came out. The old `/feed/` address still works, through Next's slash redirect.
- **Two articles link to their Google map** where the old page embedded it: the 2021 Rosslyn move and the 2019 Christmas tree closures.

### Rejected

**Embedding the maps.** That needs an iframe exception in the sanitizer and in the CSP, and loads Google for every reader.

**Status:** DONE in code. PENDING: a look at the live pages after merge.

---

## D-138 — Visitors can search the archived articles

**Date:** 2026-12-29
**Scope:** `src/app/search/`, `src/components/{ArticleSearch,ArticleSearchBox,PostIndexPage,LegacyContentPage}.tsx`, `src/lib/{article-index,article-search,legacy-feed,legacy-posts,sitemap-paths}.ts`, `src/app/layout.tsx`, `tests/article-search.test.mjs`, `tests/e2e/article-search.spec.ts`.

### Decision

The owner chose to replace the old site's article search. `/search` searches the title and full text of all 93 articles. `/blog`, `/news`, every article and the footer lead to it.

- **It also lists every article.** `/blog` and `/news` show 30 each, which left 33 with no link from either.
- **It searches in the browser.** The page is built once, and the text is a separate file fetched on the first search. The 6.4 MB archive reaches neither the server functions nor the browser.
- **Readers' comments are not searched**, so their names are not made easier to find.

### Rejected

**Searching on the server.** It would load the archive on a cold start, which issue #144 removed.

**Status:** DONE in code. PENDING: a look at the live page after merge.

---

## D-139 — Old articles show no plugin code and no tab-title endings

**Date:** 2026-12-29
**Scope:** `src/lib/{legacy-content,legacy-render,legacy-posts,legacy-feed,article-index}.ts`, `src/components/{LegacyContentPage,PostIndexPage}.tsx`, `src/data/home-archive.json`, `scripts/home-archive.mjs`, `tests/{legacy-posts,legacy-login-links,home-archive,public-surface-tokens}.test.mjs`.

### Decision

The owner chose to clean up the old articles. The archive file is unchanged; the corrections are made when a page is built, as in D-129.

- **Five news posts printed code** for a WordPress plugin that fetched another site's article. The code is now a link to that article, whose address was in the code. Two of them also had the code as their description.
- **Headlines ended in "| Sluglines" or "- Sluglines"**, because the archive stores the browser-tab title. The ending is removed on the page, the home page and the lists. Four headlines cut short with dots now show in full. The browser tab keeps the site's name.
- **Cards on `/blog` and `/news`** now open with the article's own words. They repeated the title, breadcrumb and date first.
- **The "Leave a Reply" form is gone** from all 136 pages that ended with it, with the "Reply" link beside each comment. Its fields never worked here, so only the labels showed. Readers' comments stay.

**Status:** DONE in code. PENDING: a look at the live pages after merge.

---

## D-140 — Pickup pages get street maps, line positions and the old page's lost details. Issues #18, #26

**Date:** 2026-12-29
**Scope:** `src/lib/domain/{spot-maps,spot-old-page,spot-line-guide}.ts`, `src/components/{SpotMap,SpotLines,SpotQuickFacts,SpotDetailLayout,TextWithLinks}.tsx`, `public/spots/maps/`, `scripts/spot-maps/`, `tests/spot-maps.test.mjs`.

### Decision

The owner reported graphics and information still missing on the pickup pages. All 42 old pages were opened in a browser beside the new ones.

- **A street map on 47 of 50 spots**, drawn from open map data (Overture Maps Foundation, OpenStreetMap contributors, credited under each map). They take the place of the Google aerials, which D-58 and D-136 keep out. They are SVG files of 5 to 37 KB, so no map service is called.
- **Where each line stands.** At five lots the old page gave lines their own map points. The points are numbered on the map and in the list, with a directions link each. Rosslyn and the Pentagon number their pickup areas.
- **Links again:** line names open that spot's page, and transit names, addresses and web addresses in the text are links.
- **Old notes and dates:** every migrated page shows the date the old page was last updated.

### Correction

The directory places Montclair Northgate 2 km from the point on its old page. The old picture agrees with the old page, so the map and "Open in Maps" now use that point. The `locations` row is unchanged and still holds the wrong one.

### No map

- **Route 630:** its old point is now a highway ramp. The page says the interchange was rebuilt.
- **Landmark Mall and Van Dorn St:** no exact point was published (D-31). Both keep their photographs.

Springfield Town Center and the State Department are placed from the address and corner the old site named, and say so.

### Not included

- **Readers' comments** (90 on these pages): some give phone numbers and full names, and a few are spam. PENDING: the owner's choice.
- **The State Department flyer**, for the reasons D-136 gave.

**Status:** DONE in code. PENDING: a look at the live pages after merge.

---

## D-141 — A new look for the site, built from the old one's graphics

**Date:** 2026-12-29
**Scope:** `src/app/{layout,page,globals.css,slugging-rules}`, `src/components/{Navbar,SiteLogo,SiteHero,SpotDirectorySection,CorridorStatusStrip,SluggingSteps,EtiquetteBand,RecentPostsSection,SpotDetailLayout,SpotLines,SpotQuickFacts,SpotSearch}.tsx`, `src/lib/{site-content,etiquette}.ts`, `tailwind.config.ts`, `public/images/{design/,sluglines-logo.svg}`. Changes §10's typefaces and accent.

### Decision

The owner called the new site messy, squeezed and badly set, with the old graphics missing. Two mockups followed. The owner chose the logo and the rider and driver split on the second, then chose "Build all three pages" (2026-12-29).

- **Logo:** the www.sluglines.com wordmark, redrawn as an SVG from the etiquette sign. Its "slug" is white, so the header and footer are black.
- **Type:** Overpass for headings and Source Sans 3 for text replace Syne, Outfit and JetBrains Mono. Every text size goes up one step.
- **Colour:** the accent becomes road-sign green `#0B5A3C` on every page. Yellow `#F7D417` marks the main action. Line lists take the old home page's red for morning and blue for afternoon.
- **Rules page:** the etiquette sign, its seven pictures, and one card each for riders and drivers. Rules the rewrite had dropped are back, such as calls under two minutes.
- **Home page:** a photograph of a real line with a search, all active spots, the old page's three round photographs, and the rules. The live corridor counts stay, below the spots (§8 M1).
- **Pickup pages:** the D-140 map leads. A description over 320 characters moves to its own section.
- **Menu:** Pickup spots, How it works, Rules, News, Ride board and Sign in. The other pages are in the footer and the phone menu.

### Corrections made on the way

- The Photos picture on the sign had its bar the wrong way round. The page and its download use a corrected sign; the archived file is unchanged.
- The home page listed one I-66 afternoon spot where the old one listed seven. Five more are shown, linking to their own pages. Navy Yard is left out because its page marks those lines inactive.

### Rejected

**Keeping the wordmark on a white header.** The white letters disappear.

**Status:** DONE in code. The owner confirmed on 2026-12-29 that the two photographs with recognizable people (`driver-calling-destination.jpg`, `carpool-ride.jpg`) may be used. PENDING: a look at the live pages after merge.

---

## D-142 — The remaining pages get the new look: About slugging, About us, Blog, News, App, Lost and found

**Date:** 2026-12-30
**Scope:** `src/app/{about-slugging,about-us,app,lostfound}/page.tsx`, `src/app/{blog,news}/`, `src/app/[...legacyPath]/page.tsx`, `src/components/{PostIndexPage,PageParts}.tsx`, `src/lib/{legacy-posts,legacy-pictures,legacy-redirects}.ts`, `public/images/design/`. Follows D-141.

### Decision

The owner asked for mockups of the remaining pages, then chose "Build all five pages" (2026-12-30).

- **About slugging, About us and App** are now written pages with photographs, and no longer print the archived text. The owner saw the new wording in the mockups. `legacy-site-content.json` is unchanged, and the pages keep their archived titles and addresses.
- **App** says the apps have retired and where each of their jobs is done now. Its search description no longer offers a download. `/mobile-app`, the archived copy, keeps the old text and now carries the note `/app` had.
- **Blog** shows each article's own picture, which the list never did. An article without one gets a road sign with its month. Each year has its own page, such as `/blog/2018`, built once. The rule that sends `/blog/<article>` to the article skips four-digit years.
- **News** shares the blog's layout, so it changes too.
- **Lost and found** says what to do today: the Facebook page and the line's own group. It still says that nobody can post on this site yet (M5).

### Corrections made on the way

- Lists printed the day an article was last edited. They now print and sort by the day it came out, on the home page too.

### Rejected

- **Loading older articles with a button.** It needs a script and leaves those articles without an address.
- **Shorter headlines on the cards**, as drawn in the mockup. A card says the article's real headline.

**Status:** DONE in code. PENDING: a look at the live pages after merge.

---

## D-143 — The signed-in pages get the new look, a Dashboard button and Sign out

**Date:** 2026-12-30
**Scope:** `src/app/{login,verify,onboarding,board,dashboard}/`, their forms in `src/components/`, `src/components/{SplitPage,FormParts,Navbar}`, `src/lib/domain/{board,corridor,session-cookie}.ts`. Follows D-141 and D-142.

### Decision

The owner saw mockups of these pages and chose "Build them, with Sign out" (2026-12-30).

- **Sign in, Enter code and First sign-in** share one page: the form on white, a photograph beside it on a wide screen, a yellow strip in its place on a phone.
- **Ride board** has one card for each direction, in the old site's morning red and afternoon blue. The member's own seats and rides are in a yellow card at the top. The post form is buttons, with the exact times behind "Change the times".
- **Dashboard** opens on the member's check-in. Only lines with somebody on them are in the table; the others are a list by name. With no counts there is no table.
- **Sign out** is at the foot of the dashboard. It ends the session in this browser only, and it removes the session cookies even when Supabase cannot be reached. It does not end a check-in.
- **The header's "Sign in" becomes "Dashboard"** once a session cookie is in the browser. The browser reads the cookie's name, so the public pages stay static and ship no Supabase client. The name grants nothing: every page still asks Supabase who the visitor is.

### Corrections made on the way

- "Leaving in 20 min" counted from when the page was opened. It now counts from the press.
- A retry of "Post my ride" sends the same attempt again. It used to send the old key with whatever the form said by then.
- First sign-in offered the placeholder `member-1a2b3c4d` as the name. Keeping it brought the member back to that page at every sign-in, so the field now starts empty.
- The board told a poster to "confirm the ride from the reservation". No page has a control for that, so the sentence is gone. The control itself is still missing.

### Rejected

- **Asking Supabase for the header's label.** It would make every public page dynamic or put a 62 kB client on it (D-46).
- **Signing out of every device.** Someone leaving a borrowed computer would lose their own phone's session too.
- **A colour each for riders and drivers in the dashboard table.** Red and blue now mean morning and afternoon.

**Status:** DONE in code. The signed-in pages were seen in a browser against a local stand-in for Supabase, never a real account. PENDING: a signed-in look at the live pages after merge, which needs phone sign-in working (#52).

---

## D-144 — A driver can confirm a full ride on the board

**Date:** 2026-12-31
**Scope:** `src/app/board/`, `src/components/BoardActionButton.tsx`, `src/lib/corridor-board.ts`, `src/lib/domain/board.ts`. Closes the gap D-143 recorded. No migration.

### Decision

The owner chose "Merge, then add driver confirm" (2026-12-31).

- **"Confirm ride"** is on the poster's own ride once every seat is taken. It calls `offer_confirm`, the same function as `/api/offers/confirm`, which confirms every seat on the ride at once.
- **A full ride stays on the board for its own people.** The board read only OPEN and PARTIALLY_RESERVED rides, so a ride disappeared for its poster and its riders at the moment it could be confirmed. They now keep it until two hours after pickup ends. Nobody else sees it: row-level security already withholds it, and the board filters it too.
- **Each side reads where the ride stands:** how many seats are taken, whether it is waiting to be confirmed, and that it is confirmed.
- "Offer next waiting rider" is hidden on a full ride, and "Withdraw confirmed seat" once the ride is under way. The database refuses both.

### Left as it is

- **A part-full ride cannot be confirmed.** `offer_transition_edges` reaches CONFIRMED only from RESERVED. A driver with three seats and one rider has no confirm button, and the page says why. Allowing it needs a new migration, and is the owner's choice. PENDING.
- No page moves a ride on from CONFIRMED to picked up and completed. Only `/api/offers/advance` does. The two-hour limit keeps such rides from staying on the board.

### Rejected

- **Showing the button on every ride.** On a part-full one it could only fail.
- **Confirming automatically when the last seat goes.** Then "confirmed" would say nothing the seat count does not.

**Status:** DONE in code. The whole flow (post, two riders reserve, confirm, withdraw, cancel) was run in a browser against a local Postgres holding every migration in this repo, with row-level security on. PENDING: a signed-in look at the live page, which needs phone sign-in working (#52).

---

## D-147 — The guide is made ready to launch before the ride board

**Date:** 2027-01-01
**Scope:** `src/app/{layout,page}.tsx`, `src/app/{board,terms,spots/[slug]}/page.tsx`, `src/components/{SignInUnavailable,SpotCheckInCard,SpotDetailLayout,VisitCounter}.tsx`, `src/lib/{share-picture,terms,legacy-content}.ts`, `src/lib/domain/locations.ts`, `public/images/share.jpg`. D-145 and D-146 are in PR 244. Changes §8 M10.

### Decision

A product review found that the pickup guide can be marketed now and the ride board cannot. The owner chose "Guide launch fixes" (2027-01-01).

- **No page promises live matching.** The layout's description, which most pages shared, now describes the guide.
- **A shared link shows a picture**, `share.jpg`: the site's own slug line photograph, logo and "Find your slug line". A pickup page is shared under its own name.
- **While phone sign-in is off, `/login`, `/board` and the check-in card say "coming soon".** They read Supabase's setting, so they change by themselves when sign-in opens.
- **Seven crime reports about the Horner Rd lots, from 2012 to 2016, are not shown.** They stay in the data.
- **Vercel Web Analytics counts page views**, on the live site only. It sets no cookies. The part of an address after `?` is removed first, because it can hold a search. This departs from "no third-party analytics" in §8 M10; Vercel already hosts the site and sees every request. It uses Vercel's plain script tags: the `@vercel/analytics` package put `/spots/Horner-Rd` 681 bytes over its 176 KB JavaScript budget.
- **`/terms` holds draft terms of use.** The live site answers 404 and links nowhere until `TERMS_EFFECTIVE_DATE` is set.

### Corrections made on the way

- Pages without their own Open Graph data gave the home page as their address, so sharing one could share the home page.

### Rejected

- **Our own `product_events` table for this.** It is meant for the ride board's funnel, is not built, and needs a migration.
- **Hiding "Sign in" in the header.** The header is static and cannot read the setting; the page it leads to says "coming soon".

**Status:** DONE in code. PENDING: the owner turns on Web Analytics for the Vercel project, before this merges, or the script answers 404. PENDING: the owner approves the terms, after legal advice if wanted.

---

## D-148 — Nine pickup pages are corrected from current sources

**Date:** 2027-01-01
**Scope:** `src/lib/domain/{spot-updates,public-location}.ts`, `src/components/{SpotUpdates,SpotLines,SpotQuickFacts,SpotDetailLayout}.tsx`. No migration.

### Decision

The ten busiest spots were compared with published sources (2027-01-01). The owner chose "Fix the pages now".

- **Each corrected page opens with "Latest we could find"**: what changed, a link to the source, and the source's date where it gives one.
- **Bob's (Springfield)** told people the lot was closed and to go elsewhere. Fairfax County opened a garage with three slug lines at 7039 Old Keene Mill Rd in September 2024. The page's text, parking, lines and buses are replaced. Its map pin was already on the garage. Springfield Town Center points there too.
- **Route 17** has 1,034 spaces, not 1,865, and its line stands behind the bus shelter.
- **Horner Rd and Staffordboro** say where to wait. **The Pentagon and 15th St** warn that a line may have moved.
- **Mine Rd and Rolling Valley** say that no source confirms a line. They stay active, because no source says the line stopped.
- **The corrections are a layer over the record, not an edit of it.** `0009` and `0013` are generated from `locations.ts` byte for byte, and the live page reads a database row, so an edit there would break the first and not reach the second.
- **All spots stay `needs-review`.** Nobody visited them.

### Rejected

- **Pages for the two I-66 lines, Monument Drive and University Boulevard.** Their paid challenge ended on November 20, 2026, and nothing found since says they run.

**Status:** DONE in code. PENDING: a local rider confirms the Pentagon, 15th St, Mine Rd, Rolling Valley and the hours of the Springfield lines.

---

## D-149 — The privacy page is brought up to date, and stays off the live site until it is approved

**Date:** 2027-01-01
**Scope:** `src/app/{privacy/page,login/page,layout}.tsx`, `src/lib/{privacy-policy,assistant-consent}.ts`. No migration.

### Decision

The page drafted for issue #144 predates the redesign and D-147. The owner chose "Get the privacy page ready".

- **The live site has no such page yet.** As with `/terms` (D-147), it answers 404 there, and the footer and `/login` link to it only once `PRIVACY_EFFECTIVE_DATE` is set.
- **Visit counting is described.** The draft said the site has no analytics, which D-147 made untrue.
- **Questions go to `CONTACT_EMAIL`** (D-134), not `admin@sluglines.com`.
- **The archive's pictures from other sites** still load from Google, Facebook, Gravatar and news sites. The page names the news sites too.
- **The AI consent text** is ready for the first screen that calls `/api/agent`. No screen does.

The owner approved the earlier wording on 2026-12-26. These changes need a new approval.

**Status:** DONE in code. PENDING: the owner approves the wording; migration `0036` and the deletion schedules (#109, #144) run on production, because the page promises deletion dates. `tests/privacy-page.test.mjs` refuses a date before `0036` is there.

---

## D-150 — The terms of use are approved and published

**Date:** 2027-01-02
**Scope:** `src/lib/terms.ts`. No migration.

### Decision

The owner read the full terms drafted in D-147 and chose "Approve and publish" on 2027-01-02. They take effect that day. The words are unchanged from the draft. `/terms` is on the live site, and the footer of every page links to it.

- **The minimum age is 18 to sign in, check in, or post or reserve a ride.** The owner was asked to check this in particular. The site asks nobody's age.
- **No lawyer has read them.** The owner was told so, and was offered the choice of waiting for one.

**Status:** ADOPTED.
