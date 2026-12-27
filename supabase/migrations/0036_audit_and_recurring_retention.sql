-- =============================================================================
-- 0036_audit_and_recurring_retention.sql
--
-- APPLIED: preview
-- TARGET:  Preview branch phase-3-4-staging (project ref xqonrogwwytkmqfinszp), applied
--          2026-12-27 (D-123). Not applied to production.
--
-- Two more retention periods the owner decided for issue #144, as two sweeps in
-- the shape of 0033's. Once a scheduler calls them THEY DELETE DATA PERMANENTLY.
-- Creating them deletes nothing; the schedule is a separate operation
-- (supabase/operations/2026-12-26-schedule-retention-sweeps.sql).
--
-- WHAT GOES, AND WHICH TIMESTAMP ITS AGE IS MEASURED FROM
-- -----------------------------------------------------------------------------
--   sweep_audit_event_retention      12 months  audit_events.created_at
--   sweep_recurring_offer_retention  12 months  recurring_offer_templates.updated_at,
--                                               CANCELLED only
--
-- audit_events keeps its actor ids until the row goes; nothing is anonymised
-- earlier. This settles what 0033's header left open.
--
-- A template's updated_at is when it was cancelled. cancel_recurring_offer()
-- (0020) writes it with the state, and nothing writes the row afterwards: pausing
-- or resuming a cancelled template is refused, cancelling it again returns early,
-- and skipping a date writes recurring_offer_skips only. ACTIVE and PAUSED
-- templates are never deleted, whatever their age -- including an ACTIVE one whose
-- ends_on has passed, because nothing cancels it.
--
-- WHAT DELETING A TEMPLATE DOES TO ITS OFFERS
-- -----------------------------------------------------------------------------
-- Nothing but clear the link. offers.recurring_template_id is `on delete set null`
-- (0019), which leaves updated_at alone, so each offer keeps its own 12 months.
-- instantiate_recurring_offers() (0030) reads ACTIVE templates only, so a deleted
-- one cannot produce an offer again. recurring_offer_skips cascades (0019).
--
-- SECURITY POSTURE -- unchanged: no new table, policy or grant. Both sweeps are
-- revoked from public, anon and authenticated, and take no argument.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- audit_events_append_only -- one exception to 0001's guard: a row past its 12
-- months may be deleted. A younger row, and any update at any age, is still
-- refused. `create or replace` keeps 0001's trigger.
-- -----------------------------------------------------------------------------
create or replace function public.audit_events_append_only()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $fn$
begin
  if tg_op = 'DELETE'
     and old.created_at < now() - interval '12 months'
  then
    return old;
  end if;

  raise exception 'audit_events is append-only; % is not permitted', tg_op
    using errcode = '42501';
end;
$fn$;

revoke all on function public.audit_events_append_only() from public;
revoke all on function public.audit_events_append_only() from anon, authenticated;


-- -----------------------------------------------------------------------------
-- sweep_audit_event_retention -- returns the number of rows deleted.
-- -----------------------------------------------------------------------------
create or replace function public.sweep_audit_event_retention()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_deleted integer;
begin
  delete from public.audit_events
   where created_at < now() - interval '12 months';

  get diagnostics v_deleted = row_count;

  return v_deleted;
end;
$fn$;

revoke all on function public.sweep_audit_event_retention() from public;
revoke all on function public.sweep_audit_event_retention() from anon, authenticated;


-- -----------------------------------------------------------------------------
-- sweep_recurring_offer_retention -- returns the number of templates deleted.
-- -----------------------------------------------------------------------------
create or replace function public.sweep_recurring_offer_retention()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_deleted integer;
begin
  delete from public.recurring_offer_templates
   where state = 'CANCELLED'
     and updated_at < now() - interval '12 months';

  get diagnostics v_deleted = row_count;

  return v_deleted;
end;
$fn$;

revoke all on function public.sweep_recurring_offer_retention() from public;
revoke all on function public.sweep_recurring_offer_retention() from anon, authenticated;
