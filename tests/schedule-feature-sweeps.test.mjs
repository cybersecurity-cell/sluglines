// supabase/operations/2026-12-26-schedule-feature-sweeps.sql (issue #109).
//
// `cron.schedule` accepts any command text: a misspelt function or a wrong
// argument list is stored without complaint and fails later, at its first tick,
// where CI cannot see it. sql-lint does not scan supabase/operations/, so this
// file is the only check on it. It reads text; no database is involved.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const FILE = 'supabase/operations/2026-12-26-schedule-feature-sweeps.sql'

const SWEEPS = [
  'instantiate_recurring_offers',
  'expire_stale_incidents',
  'expire_stale_lostfound_items',
  'promote_waitlist_sweep',
  'record_completed_rides_sweep',
]

const stripComments = (sql) => sql.replace(/--.*$/gm, '')

// The argument list of each function's LAST definition in the sequence, which is
// the one a fully migrated database runs.
const migrationsDir = path.join(root, 'supabase/migrations')
const migrations = fs
  .readdirSync(migrationsDir)
  .filter((name) => name.endsWith('.sql'))
  .sort()
  .map((name) => stripComments(fs.readFileSync(path.join(migrationsDir, name), 'utf8')))
  .join('\n')

for (const name of SWEEPS) {
  const definitions = [
    ...migrations.matchAll(new RegExp(`create or replace function public\\.${name}\\(([^)]*)\\)`, 'gi')),
  ]
  assert.ok(definitions.length > 0, `${name} is not defined by any migration`)
  assert.equal(definitions.at(-1)[1].trim(), '', `${name} now takes arguments; its scheduled command must pass them`)
}

/** Everything wrong with a schedule file, as readable strings. Empty means correct. */
function problemsIn(sql) {
  const problems = []
  const code = stripComments(sql)
  const jobs = [
    ...code.matchAll(/cron\.schedule\(\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*\$job\$([\s\S]*?)\$job\$\s*\)\s*;/gi),
  ].map(([, name, schedule, command]) => ({ name, schedule, command: command.trim() }))

  const calls = (code.match(/cron\.schedule\s*\(/gi) ?? []).length
  if (calls !== jobs.length) problems.push(`${calls - jobs.length} cron.schedule call(s) are not in the expected form`)

  for (const sweep of SWEEPS) {
    const named = jobs.filter((job) => job.name === sweep)
    const calling = jobs.filter((job) => new RegExp(`\\b${sweep}\\b`).test(job.command))
    if (named.length !== 1) problems.push(`${sweep}: scheduled ${named.length} times by name`)
    if (calling.length !== 1) problems.push(`${sweep}: called by ${calling.length} jobs`)
    for (const job of named) {
      if (job.command !== `select public.${sweep}();`) problems.push(`${sweep}: wrong command "${job.command}"`)
    }

    // The undo is a comment on purpose: live, it would remove what was scheduled.
    const undo = sql.match(new RegExp(`^--\\s+select cron\\.unschedule\\('${sweep}'\\);\\s*$`, 'gm')) ?? []
    if (undo.length !== 1) problems.push(`${sweep}: ${undo.length} undo lines`)
  }

  for (const job of jobs) {
    if (!SWEEPS.includes(job.name)) problems.push(`${job.name}: not one of the five sweeps`)
    if (!/^(\S+ ){4}\S+$/.test(job.schedule)) problems.push(`${job.name}: "${job.schedule}" is not a five-field cron expression`)
  }

  if (/cron\.unschedule/i.test(code)) problems.push('an undo line is live SQL')

  // The three prerequisites are checked by the file itself, before it schedules.
  const beforeFirstJob = code.slice(0, code.search(/cron\.schedule\s*\(/i))
  if (!/recurring_offer\.instantiate_failed[\s\S]*?raise exception/i.test(beforeFirstJob)) {
    problems.push('no guard for migration 0030')
  }
  if (!/has_function_privilege\('anon', 'public\.get_leaderboard\(uuid\)', 'execute'\)[\s\S]*?raise exception/i.test(beforeFirstJob)) {
    problems.push('no guard for migration 0026')
  }
  if (!/record_completed_ride\(uuid\)[\s\S]*?v_offer\.updated_at[\s\S]*?raise exception/i.test(beforeFirstJob)) {
    problems.push('no guard for migration 0034')
  }
  if (!/^\s*begin;/i.test(code) || !/commit;\s*$/i.test(code)) problems.push('not a single transaction')

  return problems
}

assert.ok(fs.existsSync(path.join(root, FILE)), `${FILE} is missing: the five sweeps have no schedule`)
const sql = fs.readFileSync(path.join(root, FILE), 'utf8')

assert.deepEqual(problemsIn(sql), [], `${FILE} does not schedule the five sweeps correctly`)

// The guard matches a string that only 0030's body contains. If that string ever
// moves, the guard would refuse every database.
const lastSweepBody = migrations.slice(migrations.lastIndexOf('create or replace function public.instantiate_recurring_offers()'))
assert.match(lastSweepBody.split('$fn$')[1], /recurring_offer\.instantiate_failed/, 'the 0030 guard marker has moved')

const lastRecordBody = migrations.slice(migrations.lastIndexOf('create or replace function public.record_completed_ride('))
assert.match(lastRecordBody.split('$fn$')[1], /v_offer\.updated_at/, 'the 0034 guard marker has moved')

// Header: `no` until it runs, then a named target and date, as for a migration.
const state = /^-- APPLIED: (no|preview|production)$/m.exec(sql)?.[1]
assert.ok(state, `${FILE} needs an "APPLIED: no|preview|production" header line`)
if (state !== 'no') {
  assert.match(sql, /^-- TARGET:[\s\S]*?project ref [a-z]{20}[\s\S]*?\d{4}-\d{2}-\d{2}/m, 'an applied file names its target and date')
}

// The checks above must be able to fail. Each edit breaks the real file one way.
for (const sweep of SWEEPS) {
  const block = new RegExp(`select cron\\.schedule\\(\\s*'${sweep}'[\\s\\S]*?\\$job\\$\\s*\\);`).exec(sql)[0]
  const broken = {
    unscheduled: sql.replace(block, ''),
    'scheduled twice': sql.replace(block, `${block}\n${block}`),
    'scheduled twice under another name': sql.replace(block, `${block}\n${block.replace(`'${sweep}'`, "'other'")}`),
    'wrong job name': sql.replace(block, block.replace(`'${sweep}'`, `'${sweep}x'`)),
    'wrong function name': sql.replace(block, block.replace(`public.${sweep}()`, `public.${sweep}x()`)),
    'wrong signature': sql.replace(block, block.replace(`${sweep}()`, `${sweep}(10)`)),
    'commented out': sql.replace(block, block.replace(/^/gm, '-- ')),
    'no undo line': sql.replace(`select cron.unschedule('${sweep}');`, ''),
  }
  for (const [how, text] of Object.entries(broken)) {
    assert.notEqual(text, sql, `the "${how}" edit for ${sweep} changed nothing`)
    assert.ok(
      problemsIn(text).some((problem) => problem.startsWith(sweep)),
      `${sweep} ${how} was not detected`
    )
  }
}

console.log(`schedule-feature-sweeps: ${SWEEPS.length} sweeps scheduled once each, with undo lines and all three guards`)
