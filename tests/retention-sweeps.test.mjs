// Issue #144 — the retention sweeps in 0033 and 0036.
//
// WHAT THIS PROVES, AND WHAT IT DOES NOT. No Postgres runs here. The predicates and
// the delete order are read out of the migrations' own text, the delete guards out
// of their last definitions (0035, 0036), the foreign keys out of the whole migration sequence, and both are applied to rows
// held in memory. So a changed period, a dropped state or a missed foreign key
// fails here. A misreading of Postgres shared by the SQL and this model does not:
// that takes a rehearsal on the preview branch.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { effectiveForeignKeys } from '../scripts/foreign-keys.mjs'
import { DEFAULT_MIGRATIONS_DIR, lintMigrations, loadMigrations } from '../scripts/sql-lint.mjs'

const root = process.cwd()
const migrations = loadMigrations(path.join(root, DEFAULT_MIGRATIONS_DIR))
const SWEEP_FILES = {
  '0033_retention_sweeps.sql': ['sweep_agent_trace_retention', 'sweep_incident_retention', 'sweep_lostfound_retention', 'sweep_ride_retention'],
  '0036_audit_and_recurring_retention.sql': ['sweep_audit_event_retention', 'sweep_recurring_offer_retention'],
}
const SWEEPS = Object.values(SWEEP_FILES).flat()

const uncomment = (sql) => sql.replace(/--.*$/gm, '')
// The last definition in the sequence is the one a database runs.
const effectiveBody = (fn) => {
  const bodies = migrations.flatMap((m) => [
    ...uncomment(m.sql).matchAll(new RegExp(`create or replace function public\\.${fn}\\(\\)[\\s\\S]*?\\$fn\\$([\\s\\S]*?)\\$fn\\$`, 'g')),
  ])
  assert.ok(bodies.length > 0, `a migration must define ${fn}()`)
  return bodies.at(-1)[1].replace(/\s+/g, ' ')
}

// -----------------------------------------------------------------------------
// Who can call them
// -----------------------------------------------------------------------------
for (const [file, sweeps] of Object.entries(SWEEP_FILES)) {
  const migration = migrations.find((m) => m.file === file)
  assert.ok(migration, `${file} must exist`)

  for (const fn of sweeps) {
    const name = `public.${fn}`
    const created = migration.statements.find((s) => s.kind === 'create_function' && s.fn === name)
    assert.ok(created?.securityDefiner && created.pinsSearchPath, `${fn} must be SECURITY DEFINER with a pinned search_path`)
    assert.ok(created.flat.startsWith(`create or replace function ${name}() `), `${fn} must take no argument`)

    const revoked = migration.statements.filter((s) => s.kind === 'revoke_function' && s.fn === name).flatMap((s) => s.roles)
    assert.deepEqual([...new Set(revoked)].sort(), ['anon', 'authenticated', 'public'], `${fn} must be revoked from every client role`)
    assert.equal(
      migrations.some((m) => m.statements.some((s) => s.kind === 'grant_function' && s.fn === name)),
      false,
      `${fn} must never be granted to anyone`
    )
  }

  const code = uncomment(migration.sql)
  assert.deepEqual(lintMigrations(migrations).filter((v) => v.file === file && v.rule !== 'R2'), [], `${file} must lint clean`)
  assert.doesNotMatch(code, /cron\./i, `${file} must not schedule anything`)
  assert.doesNotMatch(code, /disable trigger|session_replication_role|drop trigger|truncate/i, `${file} must not switch a guard off`)
}

// -----------------------------------------------------------------------------
// A small reader for the SQL these sweeps are written in. Anything it does not
// recognise throws, so an edit it cannot follow fails instead of passing unread.
// -----------------------------------------------------------------------------
const NOW = new Date('2027-06-15T07:17:00Z')
const ago = (count, unit) => {
  const date = new Date(NOW)
  if (unit === 'months') date.setUTCMonth(date.getUTCMonth() - count)
  else date.setUTCDate(date.getUTCDate() - count)
  return date
}

function compare(sql) {
  const age = /^(.+) < now\(\) - interval '(\d+) (days|months)'$/.exec(sql)
  if (age) {
    const limit = ago(Number(age[2]), age[3])
    const closed = /^case when state = '(\w+)' then (\w+) else (\w+) end$/.exec(age[1])
    if (closed) return (row) => (row.state === closed[1] ? row[closed[2]] : row[closed[3]]) < limit
    const column = /^(?:old\.)?(\w+)$/.exec(age[1])
    if (column) return (row) => row[column[1]] < limit
  }
  const states = /^state in \(((?:'\w+'(?:, )?)+)\)$/.exec(sql)
  if (states) {
    const list = states[1].match(/\w+/g)
    return (row) => list.includes(row.state)
  }
  const state = /^state = '(\w+)'$/.exec(sql)
  if (state) return (row) => row.state === state[1]
  throw new Error(`unreadable predicate: ${sql}`)
}
const predicate = (sql) => {
  const parts = sql.trim().split(' and ').map(compare)
  return (row) => parts.every((part) => part(row))
}

// 0004's constraints point at locations, which no sweep deletes.
const foreignKeys = effectiveForeignKeys(migrations)
const childrenOf = (parent) => foreignKeys.filter((fk) => fk.parent === parent).map((fk) => `${fk.table}.${fk.column} ${fk.action}`).sort()

// The rows a sweep's parents carry, pinned: a new child table has to be looked at.
assert.deepEqual(childrenOf('agent_traces'), ['agent_tool_calls.trace_id cascade'])
assert.deepEqual(childrenOf('incidents'), ['incident_confirmations.incident_id cascade'])
assert.deepEqual(childrenOf('lostfound_items'), ['lostfound_claims.item_id cascade'])
assert.deepEqual(childrenOf('lostfound_claims'), ['lostfound_messages.claim_id cascade'])
assert.deepEqual(childrenOf('reservations'), ['no_show_reports.reservation_id cascade'])
assert.deepEqual(childrenOf('audit_events'), [])
assert.deepEqual(childrenOf('recurring_offer_templates'), ['offers.recurring_template_id set null', 'recurring_offer_skips.template_id cascade'])
assert.deepEqual(childrenOf('offers'), [
  'completed_rides.offer_id cascade',
  'eta_updates.offer_id cascade',
  'no_show_reports.offer_id cascade',
  'offer_pickup_details.offer_id cascade',
  'offer_transitions.offer_id cascade',
  'offer_waitlist.offer_id cascade',
  'reservations.offer_id cascade',
])

// The three guards. A ledger row may only follow its offer; an offer may go once
// its poster has, or 12 months after it closed; an audit row may go on age alone.
assert.match(
  effectiveBody('offer_transitions_append_only'),
  /^ begin if tg_op = 'DELETE' and not exists \(select 1 from public\.offers o where o\.id = old\.offer_id\) then return old; end if; raise exception .+ end; $/,
  'a ledger row may only follow its offer, and an update must always be refused'
)
const offerGuard =
  /^ begin if not exists \(select 1 from auth\.users u where u\.id = old\.poster_id\) then return old; end if; if old\.(.+?) and old\.(.+?) then return old; end if; raise exception .+ end; $/.exec(
    effectiveBody('offers_guard_delete')
  )
assert.ok(offerGuard, 'the offer guard must have its two exceptions and otherwise raise')
const offerIsDue = predicate(`${offerGuard[1]} and ${offerGuard[2]}`)
const auditGuard = /^ begin if tg_op = 'DELETE' and old\.(.+?) then return old; end if; raise exception .+ using errcode = '42501'; end; $/.exec(
  effectiveBody('audit_events_append_only')
)
assert.ok(auditGuard, 'the audit guard must have one exception, for a delete, and otherwise raise 42501')
const auditRowIsDue = predicate(auditGuard[1])

function deleteRows(db, table, matches) {
  const doomed = (db[table] ?? []).filter(matches)
  if (table === 'offer_transitions') {
    for (const row of doomed) {
      if (db.offers.some((o) => o.id === row.offer_id)) throw new Error('offer_transitions is append-only')
    }
  }
  if (table === 'offers') {
    for (const row of doomed) if (!offerIsDue(row)) throw new Error('offer may not be deleted')
  }
  if (table === 'audit_events') {
    for (const row of doomed) if (!auditRowIsDue(row)) throw new Error('audit_events is append-only')
  }
  db[table] = (db[table] ?? []).filter((row) => !doomed.includes(row))
  for (const fk of foreignKeys.filter((key) => key.parent === table && key.action === 'cascade')) {
    deleteRows(db, fk.table, (row) => doomed.some((parent) => parent.id === row[fk.column]))
  }
  for (const fk of foreignKeys.filter((key) => key.parent === table && key.action === 'set null')) {
    for (const row of db[fk.table] ?? []) if (doomed.some((parent) => parent.id === row[fk.column])) row[fk.column] = null
  }
  return doomed.length
}

function assertNoOrphans(db) {
  for (const fk of foreignKeys.filter((key) => db[key.table] && db[key.parent])) {
    for (const row of db[fk.table]) {
      if (row[fk.column] == null) continue
      assert.ok(db[fk.parent].some((parent) => parent.id === row[fk.column]), `${fk.table}.${fk.column} points at a deleted ${fk.parent} row`)
    }
  }
}

function runSweep(fn, db) {
  const body = effectiveBody(fn)
  const due = /select array_agg\(due\.id\) into v_offer_ids from \( select id from public\.(\w+) where (.+?) for update \) as due;/.exec(body)
  const ids = due ? db[due[1]].filter(predicate(due[2])).map((row) => row.id) : []
  const deletes = [...body.matchAll(/delete from public\.(\w+) where (.+?);/g)]
  assert.equal(deletes.length, body.match(/delete from/g)?.length, `${fn}: every delete must be read`)

  let count
  for (const [, table, where] of deletes) {
    const byId = /^(\w+) = any \(v_offer_ids\)$/.exec(where)
    count = deleteRows(db, table, byId ? (row) => ids.includes(row[byId[1]]) : predicate(where))
    assertNoOrphans(db)
  }
  return count
}

const idsIn = (db, table) => db[table].map((row) => row.id).sort()
const SECOND = 1000
const older = (limit) => new Date(limit.getTime() - SECOND)
const younger = (limit) => new Date(limit.getTime() + SECOND)
const LONG_AGO = ago(60, 'months')

// -----------------------------------------------------------------------------
// AI messages: 30 days from created_at
// -----------------------------------------------------------------------------
{
  const limit = ago(30, 'days')
  const db = {
    agent_traces: [
      { id: 'old', created_at: older(limit) },
      { id: 'at-limit', created_at: limit },
      { id: 'young', created_at: younger(limit) },
    ],
    agent_tool_calls: [
      { id: 'call-old', trace_id: 'old' },
      { id: 'call-young', trace_id: 'young' },
    ],
  }
  assert.equal(runSweep('sweep_agent_trace_retention', db), 1)
  assert.deepEqual(idsIn(db, 'agent_traces'), ['at-limit', 'young'])
  assert.deepEqual(idsIn(db, 'agent_tool_calls'), ['call-young'])
}

// -----------------------------------------------------------------------------
// Incidents and lost-and-found: 90 days from closing. Live states never go.
// -----------------------------------------------------------------------------
const enumStates = (type) => {
  const list = migrations.map((m) => new RegExp(`create type public\\.${type} as enum \\(([^)]*)\\)`).exec(m.sql)?.[1]).find(Boolean)
  return list.match(/\w+/g)
}

for (const { fn, table, type, live, children } of [
  {
    fn: 'sweep_incident_retention',
    table: 'incidents',
    type: 'incident_state',
    live: ['UNCONFIRMED', 'CONFIRMED'],
    children: (id) => ({ incident_confirmations: [{ id: `c-${id}`, incident_id: id }] }),
  },
  {
    fn: 'sweep_lostfound_retention',
    table: 'lostfound_items',
    type: 'lostfound_item_state',
    live: ['REPORTED', 'MATCHED', 'CLAIMED'],
    children: (id) => ({
      lostfound_claims: [{ id: `c-${id}`, item_id: id }],
      // Sent today: a child's own age does not keep it.
      lostfound_messages: [{ id: `m-${id}`, claim_id: `c-${id}`, created_at: NOW }],
    }),
  },
]) {
  const limit = ago(90, 'days')
  const db = { [table]: [] }
  const add = (row) => {
    db[table].push(row)
    for (const [name, rows] of Object.entries(children(row.id))) db[name] = [...(db[name] ?? []), ...rows]
  }

  const closed = enumStates(type).filter((state) => !live.includes(state))
  assert.equal(closed.length, 3, `${type}: a new state must be classified as live or closed`)

  const kept = []
  for (const state of closed) {
    // An EXPIRED row ages from expires_at, however late the expiry sweep ran.
    const aged = (at) => (state === 'EXPIRED' ? { expires_at: at, updated_at: NOW } : { expires_at: NOW, updated_at: at })
    add({ id: `${state}-old`, state, created_at: LONG_AGO, ...aged(older(limit)) })
    add({ id: `${state}-young`, state, created_at: LONG_AGO, ...aged(younger(limit)) })
    kept.push(`${state}-young`)
  }
  for (const state of live) {
    add({ id: `${state}-live`, state, created_at: LONG_AGO, updated_at: LONG_AGO, expires_at: LONG_AGO })
    kept.push(`${state}-live`)
  }

  assert.equal(runSweep(fn, db), closed.length, `${fn} must delete exactly the closed rows past 90 days`)
  assert.deepEqual(idsIn(db, table), kept.sort())
  for (const name of Object.keys(children('x'))) {
    assert.equal(db[name].length, kept.length, `${name} must go with its ${table} row and no other`)
  }
}

// -----------------------------------------------------------------------------
// Rides: 12 months from the offer's last hop. Live states never go.
// -----------------------------------------------------------------------------
const OFFER_CHILDREN = ['completed_rides', 'eta_updates', 'no_show_reports', 'offer_idempotency_keys', 'offer_pickup_details', 'offer_transitions', 'offer_waitlist', 'reservations']

function rideDb(offers) {
  const db = { offers }
  for (const table of OFFER_CHILDREN) {
    db[table] = offers.map((offer) => ({
      id: `${table}-${offer.id}`,
      offer_id: offer.id,
      created_at: offer.updated_at,
      ...(table === 'no_show_reports' ? { reservation_id: `reservations-${offer.id}` } : {}),
    }))
  }
  return db
}

{
  const limit = ago(12, 'months')
  const offersTable = migrations.find((m) => m.ordinal === 2).sql
  const states = /state\s+text not null default 'DRAFT' check \(state in \(([^)]*)\)/.exec(offersTable)[1].match(/\w+/g)
  const closed = ['COMPLETED', 'CANCELLED', 'EXPIRED']
  const live = states.filter((state) => !closed.includes(state))
  assert.equal(live.length, 8, 'a new offer state must be classified as live or closed')

  const db = rideDb([
    ...closed.flatMap((state) => [
      { id: `${state}-old`, state, updated_at: older(limit) },
      { id: `${state}-young`, state, updated_at: younger(limit) },
    ]),
    ...live.map((state) => ({ id: `${state}-live`, state, updated_at: LONG_AGO })),
  ])
  const kept = [...closed.map((state) => `${state}-young`), ...live.map((state) => `${state}-live`)].sort()

  assert.equal(runSweep('sweep_ride_retention', db), closed.length)
  assert.deepEqual(idsIn(db, 'offers'), kept)
  for (const table of OFFER_CHILDREN) {
    assert.deepEqual(db[table].map((row) => row.offer_id).sort(), kept, `${table} must go with its offer and no other`)
  }
}

// The guards still refuse a direct delete of an old ledger row, and of an offer
// that is young or still live.
{
  const db = rideDb([{ id: 'o', state: 'COMPLETED', updated_at: LONG_AGO }])
  assert.throws(() => deleteRows(db, 'offer_transitions', () => true), /append-only/, 'a direct ledger delete must be refused at any age')

  const recent = rideDb([{ id: 'o', state: 'COMPLETED', updated_at: younger(ago(12, 'months')) }])
  assert.throws(() => deleteRows(recent, 'offers', () => true), /may not be deleted/, 'an offer inside 12 months must be refused')

  const live = rideDb([{ id: 'o', state: 'CONFIRMED', updated_at: LONG_AGO }])
  assert.throws(() => deleteRows(live, 'offers', () => true), /may not be deleted/, 'a live offer must be refused at any age')
}

// -----------------------------------------------------------------------------
// Audit events: 12 months from created_at, and the guard refuses anything younger
// -----------------------------------------------------------------------------
{
  const limit = ago(12, 'months')
  const db = {
    audit_events: [
      { id: 'old', actor_id: 'member', created_at: older(limit) },
      { id: 'at-limit', actor_id: 'member', created_at: limit },
      { id: 'young', actor_id: 'member', created_at: younger(limit) },
    ],
  }
  assert.equal(runSweep('sweep_audit_event_retention', db), 1)
  assert.deepEqual(idsIn(db, 'audit_events'), ['at-limit', 'young'])
  assert.throws(() => deleteRows(db, 'audit_events', () => true), /append-only/, 'a row inside 12 months must be refused')
}

// -----------------------------------------------------------------------------
// Recurring rides: 12 months from cancelling. The offers they made stay.
// -----------------------------------------------------------------------------
{
  const limit = ago(12, 'months')
  assert.deepEqual(enumStates('recurring_offer_state').sort(), ['ACTIVE', 'CANCELLED', 'PAUSED'], 'a new state must be classified as live or closed')

  const db = {
    recurring_offer_templates: [
      { id: 'cancelled-old', state: 'CANCELLED', updated_at: older(limit) },
      { id: 'cancelled-young', state: 'CANCELLED', updated_at: younger(limit) },
      { id: 'active-old', state: 'ACTIVE', updated_at: LONG_AGO },
      { id: 'paused-old', state: 'PAUSED', updated_at: LONG_AGO },
    ],
    offers: [
      { id: 'offer-of-deleted', state: 'COMPLETED', updated_at: younger(limit), recurring_template_id: 'cancelled-old' },
      { id: 'offer-of-kept', state: 'COMPLETED', updated_at: younger(limit), recurring_template_id: 'cancelled-young' },
    ],
    recurring_offer_skips: [
      { id: 'skip-of-deleted', template_id: 'cancelled-old' },
      { id: 'skip-of-kept', template_id: 'active-old' },
    ],
  }
  assert.equal(runSweep('sweep_recurring_offer_retention', db), 1)
  assert.deepEqual(idsIn(db, 'recurring_offer_templates'), ['active-old', 'cancelled-young', 'paused-old'])
  assert.deepEqual(db.offers.map((offer) => offer.recurring_template_id), [null, 'cancelled-young'], 'an offer must outlive its template')
  assert.deepEqual(idsIn(db, 'recurring_offer_skips'), ['skip-of-kept'])

  // updated_at is the cancellation only while no function writes a cancelled
  // template. A new writer has to be checked against 0036's header.
  const writers = migrations.flatMap((m) =>
    uncomment(m.sql)
      .split(/create or replace function public\./)
      .slice(1)
      .filter((fn) => /update public\.recurring_offer_templates/i.test(fn))
      .map((fn) => /^\w+/.exec(fn)[0])
  )
  assert.deepEqual([...new Set(writers)].sort(), ['cancel_recurring_offer', 'pause_recurring_offer', 'resume_recurring_offer'])
  for (const fn of ['pause', 'resume']) {
    const source = migrations.find((m) => m.ordinal === 20).sql.split(`function public.${fn}_recurring_offer(`)[1]
    assert.match(source.slice(0, source.indexOf('update public.')), /if v_tpl\.state = 'CANCELLED' then\s+raise exception/, `${fn} must refuse a cancelled template`)
  }
  assert.match(effectiveBody('instantiate_recurring_offers'), /from public\.recurring_offer_templates where state = 'ACTIVE'/)
}

// -----------------------------------------------------------------------------
// The schedule is an operation, and schedules exactly these six
// -----------------------------------------------------------------------------
const operation = fs.readFileSync(path.join(root, 'supabase/operations/2026-12-26-schedule-retention-sweeps.sql'), 'utf8')
const jobs = [...uncomment(operation).matchAll(/cron\.schedule\(\s*'(\w+)',\s*'([^']+)',\s*\$job\$select public\.(\w+)\(\);\$job\$\s*\)/g)]
assert.deepEqual(jobs.map((job) => job[3]).sort(), [...SWEEPS].sort(), 'the operation must schedule every sweep and nothing else')
for (const [, name, cadence, fn] of jobs) {
  assert.equal(name, fn, 'a job is named after the function it runs')
  assert.match(cadence, /^\d+ \d+ \* \* \*$/, `${name} must run once a day`)
  assert.ok(operation.includes(`cron.unschedule('${name}')`), `the operation must say how to stop ${name}`)
}

const beforeFirstJob = uncomment(operation).split('cron.schedule(')[0]
for (const [file, sweeps] of Object.entries(SWEEP_FILES)) {
  const guard = beforeFirstJob.split(`apply migration ${file.slice(0, 4)}`)[0].split(' if ').at(-1)
  for (const fn of sweeps) assert.ok(guard.includes(`to_regprocedure('public.${fn}()') is null`), `the operation must refuse to run without ${fn}`)
}

console.log('retention-sweeps: ok')
