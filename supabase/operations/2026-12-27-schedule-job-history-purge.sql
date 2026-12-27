-- =============================================================================
-- 2026-12-27-schedule-job-history-purge.sql
--
-- APPLIED: no
-- TARGET:  none yet. When this runs, name the project ref and the date here, in
--          this directory's README table, and in Docs/DECISIONS.md.
--
-- Issue #195. pg_cron keeps one row per run in cron.job_run_details forever. Two
-- sweeps write 1,728 a day; with the five in #109 it is 3,864. /api/health reads
-- that table and has already timed out on it.
--
-- Deletes run history older than 14 days, every day at 06:47 UTC, before the
-- retention sweeps start at 07:17. It is a log of job runs and holds no member
-- data. 14 days is long enough to look into a failure noticed a week late.
--
-- RUN THIS BEFORE 2026-12-26-schedule-feature-sweeps.sql. It needs pg_cron, which
-- D-46 installed, and no migration. Run it as `postgres`, the role that owns the
-- D-46 jobs. Safe to run twice: cron.schedule replaces the job of that name.
--
-- The first run deletes everything older than 14 days at once. To see how much:
--
--   select count(*) as all_rows,
--          count(*) filter (where start_time < now() - interval '14 days') as to_delete
--     from cron.job_run_details;
--
-- TO STOP IT. This cannot restore deleted history.
--
--   select cron.unschedule('purge_job_run_history');
-- =============================================================================

select cron.schedule(
  'purge_job_run_history',
  '47 6 * * *',
  $job$delete from cron.job_run_details where start_time < now() - interval '14 days';$job$
);
