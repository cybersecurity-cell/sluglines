# SECURITY FINDING — SECURITY DEFINER functions reachable by anon/authenticated on preview

> Published 2026-12-26 for issue #108. The text below is the finding as written on 2026-09-02, unchanged.
> What happened next: `0025` widened the fix from 10 functions to 18, seven of which were exposed on
> production. Those seven were closed there on 2026-09-03 (D-76), and the rest of `0025` was applied the
> same day (D-77). `sql-lint` rule R12 now checks for this at commit time.


Date: 2026-09-02. Found by applying migrations 0011–0024 to the preview branch `xqonrogwwytkmqfinszp`
and running the live suite (`tests/live-rate-limit.test.mjs` failed: "anon must be refused; the call
unexpectedly succeeded").

## The defect
Ten internal / service-only SECURITY DEFINER functions were left EXECUTABLE by `anon` and `authenticated`:

| function | intended caller | actual (preview) |
|---|---|---|
| rate_limit_hit | service_role ONLY | anon=Y auth=Y  ← live test caught this one |
| rate_limit_sweep | nobody (scheduler) | anon=Y auth=Y |
| offer_create_for_member | nobody (internal, called by instantiate) | anon=Y auth=Y |
| offer_reserve_seat_for_member | nobody (internal, called by promote) | anon=Y auth=Y |
| instantiate_recurring_offers | nobody (scheduler) | anon=Y auth=Y |
| promote_waitlist_sweep | nobody (scheduler) | anon=Y auth=Y |
| record_completed_ride | nobody (internal) | anon=Y auth=Y |
| record_completed_rides_sweep | nobody (scheduler) | anon=Y auth=Y |
| expire_stale_incidents | nobody (scheduler) | anon=Y auth=Y |
| expire_stale_lostfound_items | nobody (scheduler) | anon=Y auth=Y |

These are SECURITY DEFINER, so an anonymous PostgREST RPC (`/rest/v1/rpc/<fn>`) could invoke privileged
writes bypassing RLS. `offer_create_for_member`/`offer_reserve_seat_for_member` take an explicit actor
parameter — an anon caller could forge rides as ANY member. `rate_limit_hit` accepts client-controlled
`p_max`/`p_window_ms` — an attacker could defeat their own rate limit.

## Root cause
Every migration used `revoke all on function ... from public`. On Supabase, `anon` and `authenticated`
are NOT `PUBLIC` — they receive their OWN default `EXECUTE` grant on new functions created in the `public`
schema (Supabase configures default privileges for these roles). So `revoke ... from public` does NOT
remove the anon/authenticated grant. The functions intended for "nobody" or "service_role only" stayed
open to anon/authenticated.

## Why the gates missed it
- `scripts/sql-lint.mjs` R9 only asserts a `revoke ... from public` STATEMENT EXISTS — it checks statement
  shape, not the effective grant, and cannot model Supabase's default role privileges.
- `tests/live-rate-limit.test.mjs` DID catch it for `rate_limit_hit` (that's what live tests are for), but
  no live test asserts anon-refusal for the other nine internal functions.

## Fix (new migration 0025, forward-only — never edit applied 0011-0024)
`0025_lock_down_definer_functions.sql`: for each of the 10 functions, add explicit
`revoke all on function public.<fn>(<exact signature>) from anon, authenticated;`
(keep `service_role` on `rate_limit_hit`; the rest go to nobody). Then re-apply to preview and re-run the
live suite; add live-test coverage asserting anon-refusal for the internal functions so this can't regress.
Also consider hardening sql-lint R9/R10 to flag SECURITY DEFINER functions that don't explicitly revoke
from anon+authenticated (the shape check that would have caught this at commit time).

## Applied-state note
Migrations 0011-0024 are now APPLIED to preview (xqonrogwwytkmqfinszp) as of 2026-09-02. Their APPLIED:
headers still say `no` in the repo — update them, or (cleaner) record the preview apply in DECISIONS and
treat 0025 as part of the same authorized preview-apply session. Production is UNTOUCHED and must NOT
receive 0011-0024 until 0025 lands (else production gets the anon-exec hole).
