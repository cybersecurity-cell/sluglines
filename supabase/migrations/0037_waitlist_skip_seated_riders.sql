-- =============================================================================
-- 0037_waitlist_skip_seated_riders.sql
--
-- APPLIED: preview
-- TARGET:  Preview branch phase-3-4-staging (project ref xqonrogwwytkmqfinszp), applied
--          2026-12-27 (D-127). Not applied to production.
--
-- Issue #196. A rider can join an offer's waitlist and then take a seat on it
-- directly, which leaves their entry ACTIVE. promote_from_waitlist() (0022) picks
-- the oldest ACTIVE entry, so it kept trying to seat that rider a second time,
-- hit reservations_one_live_seat_per_rider (0002), and never reached anyone
-- behind them. promote_waitlist_sweep() (0031) dropped the error.
--
--   promote_from_waitlist   first cancels every ACTIVE entry whose rider already
--     holds a live seat on the offer, then promotes the oldest one left. If that
--     rider later gives up the seat, they join the queue again at the back.
--   promote_waitlist_sweep  records a failed offer in audit_events, as 0030 does
--     for recurring offers. It runs every minute, so it records each offer at
--     most once an hour.
--
-- Both keep their signatures and stay revoked from every client role.
-- =============================================================================


create or replace function public.promote_from_waitlist(p_offer_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_offer public.offers%rowtype;
  v_entry public.offer_waitlist%rowtype;
begin
  select * into v_offer from public.offers where id = p_offer_id for update;

  if not found or v_offer.state not in ('OPEN', 'PARTIALLY_RESERVED') then
    return false;
  end if;

  -- Every reservation change locks the offer first, so nobody can take or give
  -- up a seat between this statement and the promotion below.
  for v_entry in
    update public.offer_waitlist w
       set state = 'CANCELLED', revision = w.revision + 1, updated_at = now()
     where w.offer_id = p_offer_id
       and w.state = 'ACTIVE'
       and exists (
         select 1
           from public.reservations r
          where r.offer_id = w.offer_id
            and r.rider_id = w.rider_id
            and r.state in ('ACTIVE', 'CONFIRMED')
       )
    returning w.*
  loop
    perform public.record_audit_event(v_entry.rider_id, 'waitlist.already_seated', 'offer', p_offer_id,
      jsonb_build_object('waitlist_id', v_entry.id));
  end loop;

  select * into v_entry
    from public.offer_waitlist
   where offer_id = p_offer_id and state = 'ACTIVE'
   order by created_at asc
   limit 1
     for update skip locked;

  if not found then
    return false;
  end if;

  perform public.offer_reserve_seat_for_member(
    v_entry.rider_id, p_offer_id, 'waitlist-promotion:' || v_entry.id, 1
  );

  update public.offer_waitlist
     set state = 'PROMOTED', revision = revision + 1, updated_at = now()
   where id = v_entry.id;

  perform public.record_audit_event(v_entry.rider_id, 'waitlist.promoted', 'offer', p_offer_id,
    jsonb_build_object('waitlist_id', v_entry.id));

  return true;
end;
$fn$;

revoke all on function public.promote_from_waitlist(uuid) from public;
revoke all on function public.promote_from_waitlist(uuid) from anon, authenticated;


create or replace function public.promote_waitlist_sweep()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_offer    record;
  v_count    integer := 0;
  v_promoted boolean;
begin
  for v_offer in
    select distinct o.id
      from public.offers o
      join public.offer_waitlist w on w.offer_id = o.id and w.state = 'ACTIVE'
     where o.state in ('OPEN', 'PARTIALLY_RESERVED')
       and not o.manual_waitlist_promotion_only
     order by o.id
  loop
    begin
      v_promoted := public.promote_from_waitlist(v_offer.id);
      if v_promoted then
        v_count := v_count + 1;
      end if;
    exception when others then
      if not exists (
        select 1
          from public.audit_events
         where entity_type = 'offer'
           and entity_id = v_offer.id
           and action = 'waitlist.promote_failed'
           and created_at > now() - interval '1 hour'
      ) then
        perform public.record_audit_event(null, 'waitlist.promote_failed', 'offer', v_offer.id,
          jsonb_build_object('sqlstate', SQLSTATE, 'message', SQLERRM));
      end if;
    end;
  end loop;

  return v_count;
end;
$fn$;

revoke all on function public.promote_waitlist_sweep() from public;
revoke all on function public.promote_waitlist_sweep() from anon, authenticated;
