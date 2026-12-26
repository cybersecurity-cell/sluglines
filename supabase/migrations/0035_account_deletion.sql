-- =============================================================================
-- 0035_account_deletion.sql
--
-- APPLIED: production
-- TARGET:  Supabase project sluglines (project ref bwpguotjzczmieeepczf), applied 2026-12-26
--          by the owner (batch 0026-0035, D-121). Preview branch phase-3-4-staging
--          (xqonrogwwytkmqfinszp) applied 2026-12-26 (D-120).
--
-- Issue #202. Deleting an account deletes auth.users, which cascades to members
-- (0001). From there it failed for anyone who had posted an offer, because the
-- ledger trigger refused the cascaded delete, and for anyone named in one of five
-- foreign keys with no delete action. For a rider it succeeded but left their
-- seat counted as taken, so nobody else could book it.
--
-- WHAT A DELETED MEMBER LEAVES BEHIND
-- -----------------------------------------------------------------------------
--   their offers                 go, with every row that hangs off them. This is
--                                what 0002's `on delete cascade` always said.
--   their live seat              is released, through the state machine.
--   their seat once ARRIVING     stays counted: there is no edge back from there,
--                                and the ride is minutes from ending.
--   ETA notes, no-show reports   go with whichever member they name.
--   an incident they resolved    stays, with resolved_by blank. Likewise an AI
--                                switch they set. Neither is about them.
--   offer_idempotency_keys       go. The table has no foreign key, so no cascade
--                                reaches it, and the retention sweep (0033) finds
--                                keys through offers that no longer exist.
--   audit_events                 stay, naming an id that resolves to nothing
--                                (architecture sec.8 M7). Untouched here.
--
-- A rider on a deleted poster's offer loses the ride without being told. Nothing
-- in this schema can tell them; the cascade already decided it.
--
-- SECURITY POSTURE -- unchanged: no new table, policy or grant.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- The five foreign keys, plus no_show_reports.reservation_id. That one has to
-- cascade too: a rider's reservations go before their reports do, and with no
-- action it refuses the delete at that point.
-- -----------------------------------------------------------------------------
alter table public.eta_updates drop constraint eta_updates_member_id_fkey;
alter table public.eta_updates add constraint eta_updates_member_id_fkey
  foreign key (member_id) references public.members (id) on delete cascade;

alter table public.no_show_reports drop constraint no_show_reports_rider_id_fkey;
alter table public.no_show_reports add constraint no_show_reports_rider_id_fkey
  foreign key (rider_id) references public.members (id) on delete cascade;

alter table public.no_show_reports drop constraint no_show_reports_reported_by_fkey;
alter table public.no_show_reports add constraint no_show_reports_reported_by_fkey
  foreign key (reported_by) references public.members (id) on delete cascade;

alter table public.no_show_reports drop constraint no_show_reports_reservation_id_fkey;
alter table public.no_show_reports add constraint no_show_reports_reservation_id_fkey
  foreign key (reservation_id) references public.reservations (id) on delete cascade;

alter table public.incidents drop constraint incidents_resolved_by_fkey;
alter table public.incidents add constraint incidents_resolved_by_fkey
  foreign key (resolved_by) references public.members (id) on delete set null;

alter table public.ai_kill_switches drop constraint ai_kill_switches_updated_by_fkey;
alter table public.ai_kill_switches add constraint ai_kill_switches_updated_by_fkey
  foreign key (updated_by) references public.members (id) on delete set null;


-- -----------------------------------------------------------------------------
-- The ledger guard, split in two.
--
-- 0033 let a ledger row go only when its offer was gone and the row was over 12
-- months old. The age was really a rule about the offer, and by the time the
-- ledger trigger runs the offer cannot be asked whose it was. So the rule moves to
-- offers, where it can: an offer may be deleted only when its poster's account is
-- gone, or it closed more than 12 months ago. The ledger row then follows its
-- offer. A direct ledger delete, and any ledger update, is still always refused.
-- -----------------------------------------------------------------------------
create or replace function public.offer_transitions_append_only()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $fn$
begin
  if tg_op = 'DELETE'
     and not exists (select 1 from public.offers o where o.id = old.offer_id)
  then
    return old;
  end if;

  raise exception 'offer_transitions is append-only; % is not permitted', tg_op
    using errcode = '42501';
end;
$fn$;

revoke all on function public.offer_transitions_append_only() from public;
revoke all on function public.offer_transitions_append_only() from anon, authenticated;


create or replace function public.offers_guard_delete()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  -- auth.users, not members: removing only the members row is not an account
  -- deletion, and must not become a way to erase a recent ledger.
  if not exists (select 1 from auth.users u where u.id = old.poster_id) then
    return old;
  end if;

  if old.state in ('COMPLETED', 'CANCELLED', 'EXPIRED')
     and old.updated_at < now() - interval '12 months'
  then
    return old;
  end if;

  raise exception 'offer % may not be deleted while its poster has an account and it is under 12 months old', old.id
    using errcode = '42501';
end;
$fn$;

revoke all on function public.offers_guard_delete() from public;
revoke all on function public.offers_guard_delete() from anon, authenticated;

drop trigger if exists offers_guard_delete on public.offers;
create trigger offers_guard_delete
  before delete on public.offers
  for each row execute function public.offers_guard_delete();


-- -----------------------------------------------------------------------------
-- release_member_seats -- runs before a member is deleted, while their
-- reservations still exist.
--
-- The two hops, the reservation states and the manual-promotion marker are
-- offer_release_seat()'s (0031). It cannot be called: it acts for auth.uid(), and
-- here the caller is whoever is deleting the account.
--
-- An error here refuses the deletion, rather than leaving a seat nobody holds.
-- -----------------------------------------------------------------------------
create or replace function public.release_member_seats()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_offer       record;
  v_reservation record;
  v_revision    integer;
begin
  -- Offers are locked before reservations, the order every other writer uses.
  --
  -- Two members who share a ride and delete at the same moment can still deadlock:
  -- each deletion already holds its own members row, and the second hop below
  -- rechecks poster_id against the other's. Postgres cancels one (40P01) with
  -- nothing changed, so whatever calls the deletion must retry it.
  for v_offer in
    select o.id, o.revision, o.seats_taken
      from public.offers o
     where o.state in ('PARTIALLY_RESERVED', 'RESERVED', 'CONFIRMED')
       and exists (
         select 1 from public.reservations r
          where r.offer_id = o.id
            and r.rider_id = old.id
            and r.state in ('ACTIVE', 'CONFIRMED')
       )
     order by o.id
       for update of o
  loop
    select id, state, seats
      into v_reservation
      from public.reservations
     where offer_id = v_offer.id
       and rider_id = old.id
       and state in ('ACTIVE', 'CONFIRMED')
       for update;

    -- Released by the rider while this waited for the offer's lock.
    continue when not found;

    update public.reservations
       set state      = case when v_reservation.state = 'CONFIRMED' then 'CANCELLED' else 'RELEASED' end,
           revision   = revision + 1,
           updated_at = now()
     where id = v_reservation.id;

    if v_reservation.state = 'CONFIRMED' then
      update public.offers
         set manual_waitlist_promotion_only = true
       where id = v_offer.id;
    end if;

    v_revision := public.apply_offer_transition(
      v_offer.id, 'RELEASED', v_offer.revision, old.id,
      'account_deleted', null, -v_reservation.seats, 0
    );

    perform public.apply_offer_transition(
      v_offer.id,
      case when v_offer.seats_taken = v_reservation.seats then 'OPEN' else 'PARTIALLY_RESERVED' end,
      v_revision, old.id,
      'account_deleted', null, 0, 1
    );
  end loop;

  delete from public.offer_idempotency_keys
   where actor_id = old.id
      or offer_id in (select id from public.offers where poster_id = old.id);

  return old;
end;
$fn$;

revoke all on function public.release_member_seats() from public;
revoke all on function public.release_member_seats() from anon, authenticated;

drop trigger if exists members_release_seats on public.members;
create trigger members_release_seats
  before delete on public.members
  for each row execute function public.release_member_seats();
