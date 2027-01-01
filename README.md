# Sluglines

> Slug lines and HOV-3 carpools in Northern Virginia — the directory, the rules, and a coordination board for one pilot corridor.

Slugging is casual carpooling: at designated lots on I-95, I-395 and I-66, drivers pick up strangers to meet the HOV-3 requirement, and riders get a free commute. No money changes hands. It has worked for decades on nothing but a queue and a destination called out of a window. This repository is the rebuild of `sluglines.com`, the community's site since 2016.

## What is here

- **The spot directory** — 50 pickup locations across three corridors, with directions, peak hours, parking and the lines each lot runs to and from, served at `/spots` and `/slug_pickup`. Public, no account needed.
- **Public counts** — aggregate rider and driver counts per spot on the home page and every spot page, read through SECURITY DEFINER functions so no member row is ever exposed. Those pages are rendered per request, so a count is current as of the page load and the page says so; nothing in the browser subscribes to a feed.
- **How slugging works and the rules** — the community's etiquette, migrated from the legacy site.
- **The archive** — every page and post from the WordPress site, served at its original URL or redirected, with a branded 410 for the forum paths that are gone for good.
- **Sign-in by phone code**, a display name and a home spot — the only identity a member has. Other members never see a phone number.
- **Check-in** — a member at a spot can say so from the spot page; drivers see the count, not the name.
- **The board** for one pilot corridor, Horner Rd ↔ L'Enfant Plaza: post a seat, reserve one, cancel or release your own. Offers move through a revision-checked, idempotent state machine in SQL.

## What is not here (yet)

- No mobile app. `/app` says the old ones have retired and where each of their jobs is done now.
- No live updates. Counts are fresh on page load, and `/board` re-renders itself on a 30-second poll while its tab is visible — a hidden tab stops polling. There is no Supabase Realtime subscription anywhere in this code, and no page pushes anything to the browser.
- No SMS provider wired in, so sign-in cannot yet send a code in production (issue #52).
- Every migration after `0035` is written and not applied to production (D-121). See `supabase/migrations/README.md` for what "applied" means here and who may do it. Each file's own `APPLIED:` header is the record that sentence summarises.

Open work lives in [GitHub Issues](https://github.com/cybersecurity-cell/sluglines/issues), and nowhere else.

## Stack

| Layer | Technology |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Data | Supabase — Postgres with row-level security and SECURITY DEFINER writers, Supabase Auth (phone OTP) |
| Hosting | Vercel |
| Tests | Node built-ins (`node:assert`), Playwright, axe, Lighthouse budgets, a SQL analyser (`scripts/sql-lint.mjs`) |

## Routes

`src/app/` is flat — the `app/(public)`/`app/(app)` route-group split in `Docs/consolidated-architecture.md` §8 was never performed — so a route's audience is a property of the page, not of its directory.

| Route | What it is | Who sees it |
|---|---|---|
| `/` | Hero, corridor status strip, directory entries, recent archive posts | Public |
| `/spots`, `/slug_pickup` | The searchable 50-spot directory | Public |
| `/spots/[slug]` | One spot: counts, directions, parking, the lines it runs, and the check-in control | Public; the check-in itself needs a session |
| `/how-it-works`, `/slugging-rules`, `/about-slugging`, `/about-us` | Etiquette, rules and the community's own copy | Public |
| `/blog`, `/news`, `/app`, `/[...legacyPath]` | The WordPress archive, at its original URLs or redirected | Public |
| `/lostfound` | Where the legacy forum's Lost & Found URLs land. The schema and its functions are live; no board reads or writes them yet, and the page says so and points to Facebook | Public |
| `/privacy` | What the site collects, who can see it and how long it is kept. A draft on previews; the live site answers 404 until `PRIVACY_EFFECTIVE_DATE` is set | Public |
| `/terms` | Terms of use. A draft on previews; the live site answers 404 until `TERMS_EFFECTIVE_DATE` is set | Public |
| `/login` → `/verify` → `/onboarding` | Phone-code sign-in, one step each: number, code, then display name and home spot. `?next=` is carried through all three, onboarding runs once, and the default landing is `/dashboard` | Signed-out |
| `/dashboard` | The member's own screen: every active line with its counts, busiest first, plus their check-in, a one-tap checkout and Sign out | Signed-in; a signed-out visitor is redirected to `/login` |
| `/board` | Coordination for the one pilot corridor: post a seat, reserve one, confirm a full ride, cancel an offer, release a seat | Signed-in; a signed-out visitor gets a sign-in prompt in place, not a redirect |
| `/api/*` | The write path — offers, reservations, recurring offers, OTP send/verify — plus `/api/health`. Every write goes through a SECURITY DEFINER function; no client holds a table grant | Called from this app's own forms — sign-in, post a seat, reserve a seat |

`/dashboard` and `/board` are two different screens and not two names for one: `/dashboard` reads the public aggregates and the viewer's presence row, and it writes nothing but a checkout and a sign-out; `/board` reads `offers` and `reservations` for the pilot corridor and is the only surface that drives the state machine.

## Working in this repository

Read [`AGENTS.md`](AGENTS.md) first. It is the contract every contributor and every agent works to: six independent gates, append-only migrations that nothing here applies, an append-only decision log, content preservation for the 400+ legacy routes, and a definition of done that requires a person to have seen the change working at the deployed URL.

```bash
npm ci
npm run test        # unit + schema harness; the four live-* suites skip without .env.preview.local
npm run lint
npm run typecheck
npm run build
npm run sql:check   # the SQL analyser + the seed generator's byte-for-byte check
npm run e2e         # Playwright, desktop + mobile Chromium
```

Run them as six commands, never one `&&` chain: a gate that stops the others from running hides what they would have said.

### Running it without credentials

There is no committed env template and no connection string in this repository. `npm run dev` and all six gates run on a fresh clone with no Supabase credentials at all: every read degrades to a stated `unavailable` — "counts pending", "we cannot see your check-in" — rather than throwing, so the directory, the archive and the rules render from committed data and the count surfaces say plainly that they have nothing to show.

To see the data path, point it at a **preview branch** — never the production project:

```bash
# .env.local, gitignored
NEXT_PUBLIC_SUPABASE_URL=https://<preview-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<the preview branch's anon key>
```

`NEXT_PUBLIC_TURNSTILE_SITE_KEY` is optional and public. Set, sign-in shows a Cloudflare Turnstile check; unset, it does not. It is read at build time, so a change needs a new build. The matching secret belongs only in the Supabase Auth dashboard.

`SUPABASE_SERVICE_ROLE_KEY` is read only by the durable OTP rate limiter and `/api/health`. It has no `NEXT_PUBLIC_` prefix and must never be given one.

The `live-*` suites read `.env.preview.local` instead of `.env.local`, which `supabase branches get <branch> --project-ref <parent-ref> -o env > .env.preview.local` writes. They skip with a printed `SKIPPED` line when it is absent, and they refuse the production ref by design; keep it that way. `REQUIRE_NO_SKIPS=1 npm run test` turns a skip back into a failure for a run that is meant to prove they executed.

## Where things live

| What | Where |
|---|---|
| Architecture and product plan | `Docs/consolidated-architecture.md` |
| Decisions, D-1 onward | `Docs/DECISIONS.md` |
| Feature intent | `Docs/intent/` — one file per feature in flight |
| Migrations and their posture | `supabase/migrations/`, starting with its `README.md` |
| Target-specific SQL that is not schema | `supabase/operations/` |
| Dated records (handoffs, ADRs) | `Docs/` — `<date>-<slug>.md`, written once and never edited |
| Runbooks | `Docs/runbooks/` |
| The legacy site's content | `src/data/legacy-site-content.json`, served by `src/lib/legacy-content.ts`. The home page reads `src/data/home-archive.json`, a small extract that `scripts/home-archive.mjs` generates from it |

## License

MIT.
