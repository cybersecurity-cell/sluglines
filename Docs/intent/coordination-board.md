# Intent: the coordination board (`/board`)

One page where a driver posts a seat and a rider takes one, for the Horner Rd ↔ L'Enfant Plaza pilot corridor. rev. 5.3 §8 M3; PR #115 built the thin loop; D-82, D-87, D-90 shape it.

## Why

The WhatsApp groups already clear the market every morning. What breaks is state: an offer scrolls away, a stale one is trusted, a rider is left at the curb. The board holds the state the chat loses — who is offering, who has a seat, what changed — and nothing else. It is the source of truth; anything else (an assistant, a notification) accelerates it and can be removed without loss.

## Decisions

- **One corridor, named by slug, resolved per request.** The pair is `horner-rd` / `lenfant-plaza`; the ids come from the `locations` rows of the database serving the request (D-82). *Rejected:* committed uuids (they matched nothing; every post raised 23503), and a service-role lookup (bypasses the member's own read policy).
- **The database decides; the route reports.** Every write is a SECURITY DEFINER function with a revision check and an idempotency key (D-30). A route or a server action never re-derives authority. *Rejected:* client-side checks as enforcement.
- **Bounded offers.** ≤ 4 hours long, start ≤ 14 days out and ≥ 1 hour ago, ≤ 5 open per member (D-87). *Rejected:* a CHECK constraint (cannot see `now()` safely or count per member); bounding in the route only.
- **Undo belongs to the owner.** A poster cancels their offer; a rider releases their ACTIVE seat or withdraws their own CONFIRMED seat before ARRIVING. A confirmed withdrawal reopens through `RELEASED` and does not automatically promote anyone. The poster may deliberately trigger manual FIFO promotion of the oldest ACTIVE waitlist entry for that offer; an empty queue leaves the seat open. Both are server actions with keys derived from (offer, revision) so a double tap replays (D-90, D-98). *Rejected:* a fourteenth route (§8 M3 names thirteen); a rider cancelling the whole offer (D-83 closed that); automatic waitlist promotion on withdrawal.
- **A full ride stays with its own people.** It leaves the open list when the last seat is taken, and its poster and riders keep it in the yellow card until two hours after pickup ends. (D-144).
- **The poster decides when there are enough people.** They may confirm once one seat is taken. Confirming closes the ride: nobody else can join, and the empty seats are gone unless a rider withdraws (0039, D-145). *Rejected:* confirming only a full ride, which left a driver with three seats and two riders no way to say the ride is on; keeping a confirmed ride open to new riders.
- **Riders first.** Open offers at the top with a live region and a 30 s visibility-aware poll; the viewer's own rows in the yellow card above them; the post form last, or beside the list on a wide screen, with "leaving in N minutes" presets counted from the press (D-90, D-143). *Rejected:* Realtime now (a 62 kB browser client, D-46); a separate "my rides" page.

## Invariants

- No offer row is visible to `anon`; no member row is ever written except through a function that reads `auth.uid()`.
- `PT409` means one thing: the seat was just taken. `409` is never used for anything else.
- A refusal without a SQLSTATE is reported as an outage, never as a decision.
- Times are shown in `America/New_York`, and the "Updated" line above them names the zone.

## Done

A signed-in person on the deployed `/board` posts with a preset, sees the ride under "Your rides", confirms it, and its riders see that; cancels another; reserves someone else's seat, sees it under "Your seat", releases it; and watches the list refresh on its own. Evidence on #132, #137, #140. Needs #47 (a reachable deployment) and, for the live suites, #41.
