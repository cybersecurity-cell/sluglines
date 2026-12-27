// Regression test for issue #212 — the clock-dependent live rate-limit suite.
//
// tests/live-rate-limit.test.mjs can only run where preview credentials exist, so
// the bug it carried was invisible to every checkout without them and showed up
// as a ~3%-of-runs CI failure instead (PR 197's run, 05:30:58.9 UTC). The window
// arithmetic it now depends on is plain integer maths, though, and that part can
// be proven here — on every run, with no database — which is the whole point of
// pulling it into tests/rate-limit-window.mjs.
//
// What is NOT claimed here: that `rate_limit_hit()` enforces anything. The SQL
// side is sql-migration-harness.test.mjs's job statically and the live suite's
// job against a real branch. This file only proves the base time those hits are
// pinned to cannot drift across a window boundary.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { sameWindow, windowStartMs } from './rate-limit-window.mjs'

const WINDOW_MS = 60_000

// The offsets live-rate-limit.test.mjs spends inside one window. Kept in step
// with OFFSETS_MS there; the static check at the bottom is what notices if the
// two drift apart.
const OFFSETS_MS = [0, 1_000, 2_000, 3_000]

// -----------------------------------------------------------------------------
// The formula is 0012's: floor to a multiple of the window, never past `now`.
// -----------------------------------------------------------------------------
{
  assert.equal(windowStartMs(0, WINDOW_MS), 0)
  assert.equal(windowStartMs(59_999, WINDOW_MS), 0)
  assert.equal(windowStartMs(60_000, WINDOW_MS), 60_000)
  assert.equal(windowStartMs(60_001, WINDOW_MS), 60_000)

  // A window other than a minute — the function serves D-8's four caps, which
  // are not all the same length.
  assert.equal(windowStartMs(86_400_123, 86_400_000), 86_400_000)

  for (const nowMs of [1, 999, 58_900, 1_767_000_000_000, 1_767_000_059_999]) {
    const start = windowStartMs(nowMs, WINDOW_MS)
    assert.equal(start % WINDOW_MS, 0, `window start must be a multiple of the window (nowMs=${nowMs})`)
    assert.ok(start <= nowMs, `window start must not be in the future (nowMs=${nowMs})`)
    assert.ok(nowMs - start < WINDOW_MS, `window start must be within one window of now (nowMs=${nowMs})`)
  }

  console.log('  ok  windowStartMs floors to the epoch-aligned window, matching 0012')
}

// -----------------------------------------------------------------------------
// The bug itself, at the exact instant it was seen in CI: with the raw clock as
// the base, the third hit escapes into the next window. This is the assertion
// that would have caught #212.
// -----------------------------------------------------------------------------
{
  const observedFailure = Date.parse('2026-12-26T05:30:58.900Z')

  assert.ok(
    !sameWindow(observedFailure, observedFailure + 2_000, WINDOW_MS),
    'precondition: an unaligned base at second 58.9 must straddle the boundary — that was the bug'
  )

  const base = windowStartMs(observedFailure, WINDOW_MS)
  for (const offset of OFFSETS_MS) {
    assert.ok(
      sameWindow(base, base + offset, WINDOW_MS),
      `aligning the base must keep offset ${offset}ms in one window, even starting from second 58.9`
    )
  }

  console.log('  ok  the 05:30:58.9 UTC failure from PR 197 cannot recur once the base is aligned')
}

// -----------------------------------------------------------------------------
// Not just that instant: every millisecond offset into a window must produce a
// base whose offsets stay put. Swept at 1ms around both boundaries and at 1s
// across the whole window, which covers second 58 and 59 densely — the window
// the issue identifies as the failing one.
// -----------------------------------------------------------------------------
{
  const epochMinute = Date.parse('2026-12-26T05:30:00.000Z')
  const probes = []

  for (let ms = 0; ms < 2_000; ms += 1) probes.push(epochMinute + ms)
  for (let ms = WINDOW_MS - 2_000; ms < WINDOW_MS; ms += 1) probes.push(epochMinute + ms)
  for (let s = 0; s < 60; s += 1) probes.push(epochMinute + s * 1_000 + 500)

  let straddledRaw = 0
  for (const probe of probes) {
    const base = windowStartMs(probe, WINDOW_MS)
    for (const offset of OFFSETS_MS) {
      assert.ok(
        sameWindow(base, base + offset, WINDOW_MS),
        `offset ${offset}ms left the window for a base derived from ${new Date(probe).toISOString()}`
      )
    }
    if (!sameWindow(probe, probe + Math.max(...OFFSETS_MS), WINDOW_MS)) straddledRaw += 1
  }

  // Sanity on the sweep: it has to actually contain cases the old code got
  // wrong, or it proves nothing. The last 3s of the minute are in the probe set.
  assert.ok(straddledRaw > 0, 'the sweep must include instants where an unaligned base would have straddled')

  console.log(`  ok  ${probes.length} probes across the window all hold; ${straddledRaw} would have straddled unaligned`)
}

// -----------------------------------------------------------------------------
// The window length is validated rather than trusted: a zero or fractional
// window would make the floor meaningless, and silently returning NaN would turn
// a wiring mistake into an unexplainable live failure.
// -----------------------------------------------------------------------------
{
  for (const bad of [0, -60_000, 1.5, Number.NaN]) {
    assert.throws(() => windowStartMs(1_000, bad), RangeError, `windowMs=${bad} must be rejected`)
  }
  for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, 'now']) {
    assert.throws(() => windowStartMs(bad, WINDOW_MS), TypeError, `nowMs=${bad} must be rejected`)
  }

  console.log('  ok  invalid windows and clock readings are rejected, not floored into nonsense')
}

// -----------------------------------------------------------------------------
// The helper above only matters if the live suite actually uses it. A suite that
// skips without credentials cannot be run here to check that, so the wiring is
// asserted statically — the same instrument public-route-files.test.mjs and
// workflow-pinning.test.mjs use for claims that cannot be executed in-process.
// -----------------------------------------------------------------------------
{
  const liveSuite = path.join(process.cwd(), 'tests', 'live-rate-limit.test.mjs')
  const source = fs.readFileSync(liveSuite, 'utf8')

  assert.match(
    source,
    /from '\.\/rate-limit-window\.mjs'/,
    'live-rate-limit.test.mjs must derive its base time from the shared window helper'
  )
  assert.match(
    source,
    /const now = windowStartMs\(Date\.now\(\), WINDOW_MS\)/,
    'live-rate-limit.test.mjs must anchor its base to a window start, not a raw Date.now()'
  )
  assert.doesNotMatch(
    source,
    /p_now: new Date\(Date\.now\(\)/,
    'no hit may be timed off the raw clock — that is #212'
  )

  // Every offset the live suite spends must be one this file swept above, so the
  // two cannot drift into a state where the proven property is not the used one.
  const declared = /const OFFSETS_MS = \{([^}]*)\}/.exec(source)
  assert.ok(declared, 'live-rate-limit.test.mjs must declare its offsets as a named OFFSETS_MS map')
  const liveOffsets = [...declared[1].matchAll(/:\s*([\d_]+)/g)].map((m) => Number(m[1].replace(/_/g, '')))
  assert.ok(liveOffsets.length > 0, 'OFFSETS_MS must declare at least one offset')
  for (const offset of liveOffsets) {
    assert.ok(
      OFFSETS_MS.includes(offset),
      `live-rate-limit.test.mjs spends offset ${offset}ms, which this regression test does not cover`
    )
  }

  console.log(`  ok  live-rate-limit.test.mjs is wired to the aligned base (offsets ${liveOffsets.join(', ')}ms)`)
}

console.log('rate-limit-window-alignment: ok')
