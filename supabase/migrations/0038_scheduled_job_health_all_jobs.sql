-- =============================================================================
-- 0038_scheduled_job_health_all_jobs.sql
--
-- APPLIED: preview
-- TARGET:  Preview branch phase-3-4-staging (project ref xqonrogwwytkmqfinszp), applied
--          2026-12-27 (D-127). Not applied to production.
--
-- Issues #194 and #195. get_scheduled_job_health() (0008) had three limits:
--
--   It named two jobs, so /api/health could not see the five feature sweeps
--     (#109), the six retention sweeps (#144) or the history purge (#195). It now
--     names all fourteen. src/lib/domain/scheduled-jobs.ts holds how late each
--     may be; tests/scheduled-jobs.test.mjs fails if the two lists differ.
--   It sorted a job's whole history by start_time, which has no index, on every
--     health request. runid is the primary key and only grows, so reading it
--     backwards stops at the job's latest run. A job with no finished run still
--     reads everything, which is why the purge matters too.
--   It returned a run still in progress, which reads as a failure. It now returns
--     the latest finished run.
--
-- Same signature, same grants, same reason anon may call it (0008): job names,
-- schedules, times and statuses, no member data.
-- =============================================================================


create or replace function public.get_scheduled_job_health()
returns table (
  job_name    text,
  schedule    text,
  active      boolean,
  last_run_at timestamptz,
  last_status text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $fn$
begin
  -- Preview branches have no pg_cron. Zero rows, not an error (0008).
  if to_regclass('cron.job') is null then
    return;
  end if;

  -- Dynamic, so it is parsed only where `cron.job` exists.
  return query execute $q$
    select
      j.jobname::text,
      j.schedule::text,
      j.active,
      d.last_run_at,
      d.last_status
    from cron.job j
    left join lateral (
      select r.start_time as last_run_at,
             r.status::text as last_status
        from cron.job_run_details r
       where r.jobid = j.jobid
         and r.status in ('succeeded', 'failed')
       order by r.runid desc
       limit 1
    ) d on true
    where j.jobname in (
      'sweep_expired_presence',
      'offer_expire_sweep',
      'promote_waitlist_sweep',
      'expire_stale_incidents',
      'record_completed_rides_sweep',
      'instantiate_recurring_offers',
      'expire_stale_lostfound_items',
      'purge_job_run_history',
      'sweep_agent_trace_retention',
      'sweep_incident_retention',
      'sweep_lostfound_retention',
      'sweep_ride_retention',
      'sweep_recurring_offer_retention',
      'sweep_audit_event_retention'
    )
    order by j.jobname
  $q$;
end;
$fn$;

revoke all on function public.get_scheduled_job_health() from public;
grant execute on function public.get_scheduled_job_health() to anon, authenticated;
