-- =============================================================================
-- 0033_retention_sweeps.sql
--
-- APPLIED: production
-- TARGET:  Supabase project sluglines (project ref bwpguotjzczmieeepczf), applied 2026-12-26
--          by the owner (batch 0026-0035, D-121). Preview branch phase-3-4-staging
--          (xqonrogwwytkmqfinszp) applied 2026-12-26 (D-120).
--
-- The retention periods the owner decided for issue #144, as four sweeps. Once a
-- scheduler calls them THEY DELETE MEMBER DATA PERMANENTLY. Creating them deletes
-- nothing: nothing in this file calls them, and the schedule is a separate
-- operation (supabase/operations/2026-12-26-schedule-retention-sweeps.sql).
--
-- WHAT GOES, AND WHICH TIMESTAMP ITS AGE IS MEASURED FROM
-- -----------------------------------------------------------------------------
--   sweep_agent_trace_retention   30 days    agent_traces.created_at
--   sweep_incident_retention      90 days    when the incident closed
--   sweep_lostfound_retention     90 days    when the item closed
--   sweep_ride_retention          12 months  offers.updated_at, the last hop
--
-- "Closed" is expires_at for an EXPIRED row and updated_at for every other
-- terminal state. expires_at, because updated_at on an EXPIRED row is when the
-- expiry sweep noticed; a sweep that starts late (#109) must not restart the
-- clock on everything it catches up on. Nothing writes either table's updated_at
-- after a terminal state.
--
-- offers uses updated_at for EXPIRED too. apply_offer_transition() (0003) writes
-- it and the ledger row in one transaction, so no ledger row is ever younger than
-- its offer's updated_at -- which the ledger guard below depends on.
--
-- A child row's own age is never consulted: it goes with its parent, including a
-- recent message on a long-closed lost-and-found item.
--
-- LIVE RECORDS ARE NEVER DELETED, HOWEVER OLD
-- -----------------------------------------------------------------------------
-- Each predicate names the terminal states, so a state added later is kept until
-- someone lists it here. The cost: a record nothing ever closes is kept forever.
-- That is a DRAFT, RESERVED, CONFIRMED, ARRIVING or PICKED_UP offer its members
-- abandoned, a CLAIMED item never reunited, and -- until #109 schedules the two
-- expiry sweeps -- every unresolved incident and lost-and-found item.
--
-- WHY THE WHOLE OFFER GOES, NOT ITS completed_rides ROWS ALONE
-- -----------------------------------------------------------------------------
-- record_completed_rides_sweep() (0023) records every COMPLETED offer that has no
-- completed_rides row. Deleting those rows and keeping the offer would make it
-- write them back, dated today. For the same reason their completed_at, which is
-- when that sweep ran (#191), is not used as the ride's age.
--
-- NOT HERE: audit_events
-- -----------------------------------------------------------------------------
-- The policy keeps it 12 months with identities removed, then deletes it. Its
-- trigger (0001) refuses every update and delete, and the policy does not say when
-- identity is removed from a member who still has an account. That is an owner
-- decision, reported on the pull request. This file does not touch the table.
--
-- SECURITY POSTURE -- unchanged: no new table, policy or grant. Every sweep is
-- revoked from public, anon and authenticated, and takes no argument, so no caller
-- can shorten a period.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- offer_transitions_append_only -- one exception to 0002's guard.
--
-- offer_transitions.offer_id is `on delete cascade`, but 0002's trigger refuses
-- the cascaded delete, so an offer with any history cannot be deleted at all.
--
-- A ledger row may now be deleted only when BOTH hold: it is past the 12-month
-- ride limit, and its offer is already gone. The second is true only inside the
-- cascade, where the parent row has been deleted first. A direct delete is still
-- refused at any age, and an update is still refused always.
--
-- Signature and trigger are unchanged; `create or replace` keeps 0002's trigger.
-- -----------------------------------------------------------------------------
create or replace function public.offer_transitions_append_only()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $fn$
begin
  if tg_op = 'DELETE'
     and old.created_at < now() - interval '12 months'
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


-- -----------------------------------------------------------------------------
-- sweep_agent_trace_retention -- AI messages. agent_tool_calls cascades (0011).
-- Returns the number of traces deleted.
-- -----------------------------------------------------------------------------
create or replace function public.sweep_agent_trace_retention()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_deleted integer;
begin
  delete from public.agent_traces
   where created_at < now() - interval '30 days';

  get diagnostics v_deleted = row_count;

  return v_deleted;
end;
$fn$;

revoke all on function public.sweep_agent_trace_retention() from public;
revoke all on function public.sweep_agent_trace_retention() from anon, authenticated;


-- -----------------------------------------------------------------------------
-- sweep_incident_retention -- incident_confirmations cascades (0014).
-- Returns the number of incidents deleted.
-- -----------------------------------------------------------------------------
create or replace function public.sweep_incident_retention()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_deleted integer;
begin
  delete from public.incidents
   where state in ('RESOLVED', 'CANCELLED', 'EXPIRED')
     and case when state = 'EXPIRED' then expires_at else updated_at end < now() - interval '90 days';

  get diagnostics v_deleted = row_count;

  return v_deleted;
end;
$fn$;

revoke all on function public.sweep_incident_retention() from public;
revoke all on function public.sweep_incident_retention() from anon, authenticated;


-- -----------------------------------------------------------------------------
-- sweep_lostfound_retention -- lostfound_claims cascades, and lostfound_messages
-- cascades from the claims (0016). Returns the number of items deleted.
-- -----------------------------------------------------------------------------
create or replace function public.sweep_lostfound_retention()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_deleted integer;
begin
  delete from public.lostfound_items
   where state in ('REUNITED', 'CANCELLED', 'EXPIRED')
     and case when state = 'EXPIRED' then expires_at else updated_at end < now() - interval '90 days';

  get diagnostics v_deleted = row_count;

  return v_deleted;
end;
$fn$;

revoke all on function public.sweep_lostfound_retention() from public;
revoke all on function public.sweep_lostfound_retention() from anon, authenticated;


-- -----------------------------------------------------------------------------
-- sweep_ride_retention -- the offer and everything that hangs off it.
--
-- Two tables are deleted by name because the cascade does not cover them:
--
--   offer_idempotency_keys  names a member and an offer but has no foreign key.
--   no_show_reports         also references reservations, with no delete action.
--                           Going first means nothing rests on cascade order.
--
-- reservations, offer_pickup_details, offer_transitions, offer_waitlist,
-- eta_updates and completed_rides cascade from offers.
--
-- Returns the number of offers deleted.
-- -----------------------------------------------------------------------------
create or replace function public.sweep_ride_retention()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_offer_ids uuid[];
  v_deleted   integer;
begin
  select array_agg(due.id)
    into v_offer_ids
    from (
      select id
        from public.offers
       where state in ('COMPLETED', 'CANCELLED', 'EXPIRED')
         and updated_at < now() - interval '12 months'
         for update
    ) as due;

  delete from public.no_show_reports
   where offer_id = any (v_offer_ids);

  delete from public.offer_idempotency_keys
   where offer_id = any (v_offer_ids);

  delete from public.offers
   where id = any (v_offer_ids);

  get diagnostics v_deleted = row_count;

  return v_deleted;
end;
$fn$;

revoke all on function public.sweep_ride_retention() from public;
revoke all on function public.sweep_ride_retention() from anon, authenticated;
