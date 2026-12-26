-- =============================================================================
-- 2026-12-26-schedule-retention-sweeps.sql
--
-- APPLIED: no
--
-- WARNING: from the first tick after this runs, member data past its retention
-- period is DELETED PERMANENTLY. Only a database backup brings it back. First run
-- the read-only count query on the pull request that added 0036, and read the
-- numbers.
--
-- Schedules the four sweeps of 0033 and the two of 0036 (issue #144). Requires
-- both on the target and pg_cron already installed (D-46); this file installs
-- nothing. It is one transaction that raises if either is missing: all six jobs,
-- or none.
--
-- WHY DAILY, AND WHY THESE MINUTES
-- -----------------------------------------------------------------------------
-- The shortest period is 30 days, so a daily run lets a row outlive its limit by
-- at most 24 hours. Hourly would buy back less than a day on a 30-day promise;
-- weekly would let a 30-day row live to day 37. The three 12-month sweeps could run
-- less often, but daily keeps each run small: audit_events gains a row for nearly
-- every action, and a monthly run would delete a month of them in one statement.
--
-- pg_cron reads these as UTC. 07:17 to 08:07 is 02:17 to 03:07 Eastern in winter
-- and 03:17 to 04:07 in summer: before the earliest listed morning line (05:00) all year.
-- The jobs are ten minutes apart so that they do not normally overlap. They do not
-- depend on each other, and one failing does not stop the rest.
--
-- DEPENDS ON #109. An incident or lost-and-found item is deleted only once it is
-- closed, and nothing closes an abandoned one until #109's expiry sweeps run.
--
-- TO STOP IT -- all six, or any one line alone. This cannot restore deleted rows.
--
--   select cron.unschedule('sweep_agent_trace_retention');
--   select cron.unschedule('sweep_incident_retention');
--   select cron.unschedule('sweep_lostfound_retention');
--   select cron.unschedule('sweep_ride_retention');
--   select cron.unschedule('sweep_recurring_offer_retention');
--   select cron.unschedule('sweep_audit_event_retention');
--
-- IDEMPOTENT. `cron.schedule` upserts by job name, so a second run retunes these
-- jobs rather than duplicating them. Names are unique per role, so run it as
-- `postgres`, the role that owns the D-46 jobs.
-- =============================================================================

begin;

do $guard$
begin
  if to_regprocedure('public.sweep_agent_trace_retention()') is null
     or to_regprocedure('public.sweep_incident_retention()') is null
     or to_regprocedure('public.sweep_lostfound_retention()') is null
     or to_regprocedure('public.sweep_ride_retention()') is null
  then
    raise exception 'nothing scheduled: apply migration 0033 to this database first';
  end if;

  if to_regprocedure('public.sweep_recurring_offer_retention()') is null
     or to_regprocedure('public.sweep_audit_event_retention()') is null
  then
    raise exception 'nothing scheduled: apply migration 0036 to this database first';
  end if;
end;
$guard$;

select cron.schedule(
  'sweep_agent_trace_retention',
  '17 7 * * *',
  $job$select public.sweep_agent_trace_retention();$job$
);

select cron.schedule(
  'sweep_incident_retention',
  '27 7 * * *',
  $job$select public.sweep_incident_retention();$job$
);

select cron.schedule(
  'sweep_lostfound_retention',
  '37 7 * * *',
  $job$select public.sweep_lostfound_retention();$job$
);

select cron.schedule(
  'sweep_ride_retention',
  '47 7 * * *',
  $job$select public.sweep_ride_retention();$job$
);

select cron.schedule(
  'sweep_recurring_offer_retention',
  '57 7 * * *',
  $job$select public.sweep_recurring_offer_retention();$job$
);

select cron.schedule(
  'sweep_audit_event_retention',
  '7 8 * * *',
  $job$select public.sweep_audit_event_retention();$job$
);

commit;
