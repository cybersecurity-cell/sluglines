// Issue #202 — deleting an account must not be refused halfway.
//
// Read from the SQL text; no Postgres runs here. tests/live-rls.test.mjs deletes
// real accounts on the preview branch once 0035 is applied there.

import { strict as assert } from 'node:assert'
import path from 'node:path'
import { effectiveForeignKeys } from '../scripts/foreign-keys.mjs'
import { DEFAULT_MIGRATIONS_DIR, lintMigrations, loadMigrations } from '../scripts/sql-lint.mjs'

const migrations = loadMigrations(path.join(process.cwd(), DEFAULT_MIGRATIONS_DIR))
const uncomment = (sql) => sql.replace(/--.*$/gm, '')

// -----------------------------------------------------------------------------
// Every row a deleted member reaches has somewhere to go. This follows the
// cascade through every table, so a foreign key added later is checked too.
// -----------------------------------------------------------------------------
function refusals(keys) {
  const reached = new Set(['members'])
  const refused = []
  for (const table of reached) {
    for (const fk of keys.filter((key) => key.parent === table)) {
      if (fk.action === 'no action') refused.push(`${fk.table}.${fk.column} -> ${table}`)
      if (fk.action === 'cascade') reached.add(fk.table)
    }
  }
  return { reached, refused: refused.sort() }
}

const { reached, refused } = refusals(effectiveForeignKeys(migrations))
assert.deepEqual(refused, [], 'these foreign keys refuse an account deletion; give each an `on delete` action')
for (const table of ['offers', 'offer_transitions', 'reservations', 'no_show_reports', 'eta_updates', 'lostfound_messages', 'agent_tool_calls']) {
  assert.ok(reached.has(table), `the walk must reach ${table}, or it proves nothing about it`)
}

// The same walk over the sequence before 0035 finds the six it fixes.
assert.deepEqual(refusals(effectiveForeignKeys(migrations.filter((m) => m.ordinal < 35))).refused, [
  'ai_kill_switches.updated_by -> members',
  'eta_updates.member_id -> members',
  'incidents.resolved_by -> members',
  'no_show_reports.reported_by -> members',
  'no_show_reports.reservation_id -> reservations',
  'no_show_reports.rider_id -> members',
])

// A trigger can refuse as well. These are the only ones on a table the cascade
// reaches; tests/retention-sweeps.test.mjs checks what the two guards allow.
const deleteTriggers = migrations
  .flatMap((m) => [...uncomment(m.sql).matchAll(/create trigger (\w+)\s+before ([\w ]+?) on public\.(\w+)/gi)])
  .filter(([, , events, table]) => /delete/i.test(events) && reached.has(table))
  .map(([, name]) => name)
assert.deepEqual([...new Set(deleteTriggers)].sort(), ['members_release_seats', 'offer_transitions_no_mutate', 'offers_guard_delete'])

// -----------------------------------------------------------------------------
// The member's seat goes back, the way offer_release_seat() gives one back.
// -----------------------------------------------------------------------------
const bodyOf = (fn) =>
  migrations
    .flatMap((m) => [...uncomment(m.sql).matchAll(new RegExp(`create or replace function public\\.${fn}\\([\\s\\S]*?\\$fn\\$([\\s\\S]*?)\\$fn\\$`, 'g'))])
    .at(-1)[1]
    .replace(/\s+/g, ' ')

const release = bodyOf('release_member_seats')
const states = (body, pattern) => pattern.exec(body)[1].match(/[A-Z_]+/g).sort()
assert.deepEqual(
  states(release, /o\.state in \(([^)]*)\)/),
  states(bodyOf('offer_release_seat'), /'CONFIRMED' and v_state not in \(([^)]*)\)/),
  'a seat is released from exactly the offer states a rider could release it from'
)
assert.match(release, /'RELEASED', v_offer\.revision, old\.id, 'account_deleted', null, -v_reservation\.seats, 0/, 'the seats must come off the count')
assert.match(release, /then 'OPEN' else 'PARTIALLY_RESERVED' end/, 'and the offer must reopen')
assert.doesNotMatch(release, /set state = '|seats_taken =(?! v_reservation)/, 'offer state and seats change only through apply_offer_transition()')
assert.match(
  release,
  /when v_reservation\.state = 'CONFIRMED' then 'CANCELLED' else 'RELEASED' end/,
  'a confirmed seat is CANCELLED and a held one RELEASED, as offer_release_seat() records them'
)
assert.match(
  release,
  /if v_reservation\.state = 'CONFIRMED' then update public\.offers set manual_waitlist_promotion_only = true where id = v_offer\.id; end if;/,
  'a confirmed seat must not be handed to the waitlist automatically (0031)'
)
assert.match(release, /delete from public\.offer_idempotency_keys where actor_id = old\.id or offer_id in/, 'the keys have no foreign key to carry them')
assert.doesNotMatch(uncomment(migrations.find((m) => m.ordinal === 35).sql), /audit_events/, 'audit rows outlive the account (architecture §8 M7)')

for (const fn of ['release_member_seats', 'offers_guard_delete']) {
  const statements = migrations.flatMap((m) => m.statements).filter((s) => s.fn === `public.${fn}`)
  assert.ok(statements.find((s) => s.kind === 'create_function')?.securityDefiner, `${fn} must not depend on who deletes the account`)
  assert.equal(statements.some((s) => s.kind === 'grant_function'), false, `${fn} must be granted to nobody`)
}
assert.deepEqual(lintMigrations(migrations), [], 'the sequence must lint clean')

console.log('account-deletion: ok')
