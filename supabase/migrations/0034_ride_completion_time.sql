-- =============================================================================
-- 0034_ride_completion_time.sql
--
-- APPLIED: production
-- TARGET:  Supabase project sluglines (project ref bwpguotjzczmieeepczf), applied 2026-12-26
--          by the owner (batch 0026-0035, D-121). Preview branch phase-3-4-staging
--          (xqonrogwwytkmqfinszp) applied 2026-12-26 (D-120).
--
-- Issue #191. completed_rides.completed_at defaults to now() (0023) and
-- record_completed_ride() never set it, so it held the time the sweep ran, not
-- the time the ride finished. The sweep's first run would have dated every
-- earlier ride that day.
--
-- offers.updated_at is the finish time. apply_offer_transition() (0003) writes it
-- on every hop, COMPLETED has no outgoing edge, and nothing else writes it.
--
-- APPLY BEFORE supabase/operations/2026-12-26-schedule-feature-sweeps.sql. The
-- insert is `on conflict do nothing`, so a row recorded under 0023 keeps its wrong
-- date. That file refuses to schedule anything until this one is applied.
--
-- The rest of the body is 0023's, unchanged, and so is the signature.
-- =============================================================================

create or replace function public.record_completed_ride(p_offer_id uuid)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_offer              public.offers%rowtype;
  v_bus_fare_cents     integer;
  v_toll_savings_cents integer;
  v_rider              record;
  v_recorded           integer := 0;
begin
  select * into v_offer from public.offers where id = p_offer_id;

  if not found then
    raise exception 'offer % not found', p_offer_id using errcode = 'P0002';
  end if;

  if v_offer.state <> 'COMPLETED' then
    raise exception 'offer % is % and has no completed ride to record', p_offer_id, v_offer.state
      using errcode = '55000';
  end if;

  select value_cents into v_bus_fare_cents
    from public.app_settings where key = 'bus_fare_estimate_cents';
  select value_cents into v_toll_savings_cents
    from public.app_settings where key = 'toll_savings_estimate_cents';

  insert into public.completed_rides (offer_id, member_id, role, location_id, saved_cents, completed_at)
  values (p_offer_id, v_offer.poster_id, 'driver', v_offer.origin_location_id, coalesce(v_toll_savings_cents, 0), v_offer.updated_at)
  on conflict (offer_id, member_id) do nothing;

  if found then
    v_recorded := v_recorded + 1;
  end if;

  for v_rider in
    select rider_id from public.reservations
     where offer_id = p_offer_id and state = 'CONFIRMED'
  loop
    insert into public.completed_rides (offer_id, member_id, role, location_id, saved_cents, completed_at)
    values (p_offer_id, v_rider.rider_id, 'rider', v_offer.origin_location_id, coalesce(v_bus_fare_cents, 0), v_offer.updated_at)
    on conflict (offer_id, member_id) do nothing;

    if found then
      v_recorded := v_recorded + 1;
    end if;
  end loop;

  return v_recorded;
end;
$fn$;

revoke all on function public.record_completed_ride(uuid) from public;
revoke all on function public.record_completed_ride(uuid) from anon, authenticated;
