-- =============================================================================
-- 2026-12-26-schedule-feature-sweeps.sql
--
-- APPLIED: no
-- TARGET:  none yet. When this runs, name the project ref and the date here, in
--          this directory's README table, and in Docs/DECISIONS.md.
--
-- Schedules the five sweep functions that `0015`-`0023` created and that D-77
-- left unscheduled (issue #109). Nothing else calls them, so until this runs
-- they never fire. The pattern is 2026-08-22-schedule-sweeps.sql (D-46).
--
-- ORDER: APPLY MIGRATIONS 0026-0034 TO THE TARGET FIRST
-- -----------------------------------------------------------------------------
-- Production has them (D-121). On 0001-0025 alone, two of the five jobs are unsafe:
--
--   instantiate_recurring_offers  needs 0030.
--     The `0020` body has no exception handler, so one ACTIVE template with a
--     bad timezone aborts the run for every member, on every run (issue #139).
--     `0030` isolates each template and records the failure in audit_events.
--
--   record_completed_rides_sweep  needs 0026.
--     This job is the only thing that fills `completed_rides`. The `0023`
--     get_leaderboard() reads that table with no caller check, and anon can
--     execute it until `0026` (D-79). Today it returns nothing because the table
--     is empty. Scheduling this job without `0026` would start publishing
--     member ids, masked names and ride counts per lot to anyone holding the
--     public key.
--
--   record_completed_rides_sweep  also needs 0034.
--     Before it, every ride is dated when this job recorded it, so the first run
--     would date all earlier rides today, and no later run corrects them (#191).
--
-- The other three do not need 0026-0034:
--
--   promote_waitlist_sweep  `0031` re-creates it to skip offers a confirmed rider
--     withdrew from (D-98), in the same file that first allows such a
--     withdrawal. Before `0031` there is nothing to skip. The job calls it by
--     name, so it picks up the new body without being rescheduled.
--   expire_stale_incidents, expire_stale_lostfound_items  no later migration
--     touches them or their tables.
--
-- `0028` also adds idx_offers_state_window_end, whose leading `state` column
-- serves the two jobs that filter offers by state. That is speed, not safety.
--
-- The guard below checks all three requirements and raises before anything is
-- scheduled. The file is one transaction: all five jobs, or none.
--
-- CADENCES
-- -----------------------------------------------------------------------------
-- None of the five functions takes an argument, limits its batch, or sets a time
-- limit. pg_cron does not overlap runs of the same job; a late run waits.
--
--   promote_waitlist_sweep         every minute
--     Slower: a freed seat stays empty while the rider at the front of the queue
--     is not told, inside a pickup window that may be 15 minutes long. Each run
--     promotes at most ONE rider per offer, so three freed seats take three runs.
--     Faster: not worth it; one minute is the floor D-46 already uses. Cost: a
--     join over open offers and active waitlist rows, usually empty.
--
--   expire_stale_incidents         every 5 minutes
--     Slower: `incidents_board` readers (src/lib/ai/tools.ts, the 0024 dashboard)
--     filter on state, not on expires_at, so a cleared accident is reported as
--     current until this runs. The shortest TTL is 2 hours (`0015`), so 5
--     minutes is at most about 4% over. Faster: buys nothing on an hours-long
--     TTL, and each run scans the table (no index leads with state).
--
--   record_completed_rides_sweep   every 5 minutes
--     Slower: a finished ride is missing from the member's history and the
--     dashboard until this runs. Its date is right either way (`0034`). Faster: each run
--     checks every COMPLETED offer ever made against `completed_rides`, so the
--     cost grows with history rather than with new work.
--
--   instantiate_recurring_offers   every 15 minutes
--     Slower: a day's offers are created just after local midnight, so the
--     cadence only matters for a template created or resumed the same day, or
--     after an outage. Once a window has closed that day is skipped for good, so
--     an hourly job could miss a short morning window entirely. Faster: each run
--     locks every ACTIVE template, blocking a member's pause or cancel, and after
--     `0030` a broken template writes one audit row per run: 96 a day at this
--     cadence, 1,440 at every minute.
--
--   expire_stale_lostfound_items   hourly, at minute 17
--     Slower: an old post stays listed and claimable, since create_lostfound_claim
--     checks state, not expires_at. On a 30-day TTL (`0016`) an hour is about
--     0.1%. Faster: nobody could notice. Minute 17 keeps it off the top of the
--     hour, when every other job also fires.
--
-- SAFE TO RUN TWICE. `cron.schedule(name, schedule, command)` replaces the job of
-- that name. The name is unique PER ROLE, so run this as `postgres`, the role
-- that owns the two D-46 jobs; another role would create a second set.
--
-- ALSO APPLY 0037 AND 0038 FIRST, and run 2026-12-27-schedule-job-history-purge.sql.
-- Nothing breaks without them, so the guard below does not insist. Without 0037 one
-- rider can block an offer's waitlist (#196). Without 0038 /api/health cannot see
-- these jobs (#194). Without the purge, run history grows by 3,864 rows a day (#195).
-- =============================================================================

begin;

create extension if not exists pg_cron;

do $guard$
begin
  -- 0030: the per-template handler is what writes this audit action.
  if not exists (
    select 1
      from pg_catalog.pg_proc
     where oid = to_regprocedure('public.instantiate_recurring_offers()')
       and prosrc like '%recurring_offer.instantiate_failed%'
  ) then
    raise exception 'nothing scheduled: apply migration 0030 to this database first (issue #139)';
  end if;

  -- 0026: anon must not be able to read what record_completed_rides_sweep fills.
  if has_function_privilege('anon', 'public.get_leaderboard(uuid)', 'execute') then
    raise exception 'nothing scheduled: apply migration 0026 to this database first (D-79)';
  end if;

  -- 0034: a ride must carry the time it finished, not the time this job ran.
  if not exists (
    select 1
      from pg_catalog.pg_proc
     where oid = to_regprocedure('public.record_completed_ride(uuid)')
       and prosrc like '%v_offer.updated_at%'
  ) then
    raise exception 'nothing scheduled: apply migration 0034 to this database first (issue #191)';
  end if;
end;
$guard$;

select cron.schedule(
  'promote_waitlist_sweep',
  '* * * * *',
  $job$select public.promote_waitlist_sweep();$job$
);

select cron.schedule(
  'expire_stale_incidents',
  '*/5 * * * *',
  $job$select public.expire_stale_incidents();$job$
);

select cron.schedule(
  'record_completed_rides_sweep',
  '*/5 * * * *',
  $job$select public.record_completed_rides_sweep();$job$
);

select cron.schedule(
  'instantiate_recurring_offers',
  '*/15 * * * *',
  $job$select public.instantiate_recurring_offers();$job$
);

select cron.schedule(
  'expire_stale_lostfound_items',
  '17 * * * *',
  $job$select public.expire_stale_lostfound_items();$job$
);

commit;

-- =============================================================================
-- CHECK (read-only). Expect five rows, all active, username `postgres`. After 65
-- minutes every last_status should be `succeeded`.
--
--   select j.jobname, j.schedule, j.command, j.active, j.username,
--          d.start_time as last_run_at, d.status as last_status, d.return_message
--     from cron.job j
--     left join lateral (
--       select r.start_time, r.status, r.return_message
--         from cron.job_run_details r
--        where r.jobid = j.jobid
--        order by r.start_time desc
--        limit 1
--     ) d on true
--    where j.jobname in (
--      'promote_waitlist_sweep', 'expire_stale_incidents',
--      'record_completed_rides_sweep', 'instantiate_recurring_offers',
--      'expire_stale_lostfound_items')
--    order by j.jobname;
--
-- `succeeded` means the function returned, not that every row was handled: three
-- of the five catch per-row errors and carry on. This shows what they skipped.
-- Expect zero for both. Rides that finished in the last few minutes may show
-- briefly.
--
--   select
--     (select count(*) from public.audit_events
--       where action = 'recurring_offer.instantiate_failed') as templates_failed,
--     (select count(*) from public.offers o
--       where o.state = 'COMPLETED'
--         and not exists (select 1 from public.completed_rides cr
--                          where cr.offer_id = o.id))       as rides_not_recorded;
--
-- UNDO. Run as the same role. Each line stops one job; each raises an error if
-- that job does not exist. Rows the jobs already changed stay changed.
--
--   select cron.unschedule('promote_waitlist_sweep');
--   select cron.unschedule('expire_stale_incidents');
--   select cron.unschedule('record_completed_rides_sweep');
--   select cron.unschedule('instantiate_recurring_offers');
--   select cron.unschedule('expire_stale_lostfound_items');
-- =============================================================================
