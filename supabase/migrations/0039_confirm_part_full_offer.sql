-- =============================================================================
-- 0039_confirm_part_full_offer.sql
--
-- APPLIED: preview
-- TARGET:  Preview branch phase-3-4-staging (project ref xqonrogwwytkmqfinszp), applied
--          2027-01-01 (D-146). Not applied to production.
--
-- Decision D-145. A poster may confirm once at least one seat is taken. Until now
-- CONFIRMED was reachable only from RESERVED, so a driver with three seats and
-- two riders could not confirm.
--
-- One edge is added: PARTIALLY_RESERVED -> CONFIRMED. An offer nobody has
-- reserved still cannot be confirmed, because OPEN gains no edge.
--
-- offer_confirm() (0002) needs no change: it asks this function, then confirms
-- every ACTIVE seat. Neither do the others. A CONFIRMED offer already refuses
-- new reservations and is skipped by the waitlist, so confirming a part-full
-- offer closes its empty seats; a withdrawal (0031) reopens it.
--
-- Additive: every transition legal before is still legal. Apply it BEFORE the
-- page that shows the button, or that button is refused with 55000.
-- =============================================================================

create or replace function public.offer_transition_allowed(p_from text, p_to text)
returns boolean
language sql
immutable
set search_path = public, pg_temp
as $fn$
  select exists (
    select 1
      from (values
        ('DRAFT', 'OPEN'),
        ('OPEN', 'PARTIALLY_RESERVED'),
        ('OPEN', 'CANCELLED'),
        ('OPEN', 'EXPIRED'),
        ('PARTIALLY_RESERVED', 'RESERVED'),
        ('PARTIALLY_RESERVED', 'CONFIRMED'),
        ('PARTIALLY_RESERVED', 'RELEASED'),
        ('PARTIALLY_RESERVED', 'CANCELLED'),
        ('PARTIALLY_RESERVED', 'EXPIRED'),
        ('RESERVED', 'CONFIRMED'),
        ('RESERVED', 'RELEASED'),
        ('RESERVED', 'CANCELLED'),
        ('CONFIRMED', 'RELEASED'),
        ('CONFIRMED', 'ARRIVING'),
        ('CONFIRMED', 'CANCELLED'),
        ('ARRIVING', 'PICKED_UP'),
        ('ARRIVING', 'CANCELLED'),
        ('PICKED_UP', 'COMPLETED'),
        ('RELEASED', 'OPEN'),
        ('RELEASED', 'PARTIALLY_RESERVED')
      ) as edge (from_state, to_state)
     where edge.from_state = p_from
       and edge.to_state = p_to
  );
$fn$;

revoke all on function public.offer_transition_allowed(text, text) from public;
revoke all on function public.offer_transition_allowed(text, text) from anon, authenticated;
