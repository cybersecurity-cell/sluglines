// Window arithmetic for the durable rate limiter's tests — issue #212.
//
// NOT A SUITE. The `.mjs` name without `.test` is deliberate: scripts/run-tests.mjs
// globs `*.test.mjs`, so a helper named this way is imported by suites and never
// executed as one. It is flat in tests/ rather than in a subdirectory because
// baseline-n.test.mjs requires tests/ to hold no directory but `e2e/` — the runner
// does not recurse, and a nested suite would silently never run.
//
// WHY THIS EXISTS AT ALL
// ---------------------------------------------------------------------------
// `rate_limit_hit()` (0012_durable_rate_limit.sql) computes a hit's window as
//
//   floor(epoch_ms / p_window_ms) * p_window_ms
//
// — fixed windows aligned to the epoch, not a sliding window anchored on the
// first hit. Issue #212 is what happens when a test forgets that: three hits at
// `now`, `now + 1s` and `now + 2s` straddle the minute boundary whenever the run
// starts at second 58 or later, the third hit lands in a fresh window with an
// unspent budget, and the suite reports a limiter failure on a limiter that
// behaved exactly as specified. About 2 seconds in every 60, so ~3% of runs.
//
// A test that wants to reason about a cap therefore has to pick its base time,
// not accept whatever the clock says. Mirroring the SQL's formula here — once,
// where it can be asserted against — is what makes that choice checkable rather
// than a comment someone has to notice.

/**
 * Start of the fixed window containing `nowMs`, in epoch milliseconds.
 *
 * Deliberately the same arithmetic as 0012's `v_window_start_ms`. Used as a test's
 * base time, it guarantees a known amount of room before the next boundary: the
 * whole window, rather than whatever happens to be left of the current minute.
 */
export function windowStartMs(nowMs, windowMs) {
  if (!Number.isFinite(nowMs)) throw new TypeError(`nowMs must be finite, got ${nowMs}`)
  if (!Number.isInteger(windowMs) || windowMs <= 0) {
    throw new RangeError(`windowMs must be a positive integer, got ${windowMs}`)
  }
  return Math.floor(nowMs / windowMs) * windowMs
}

/** Whether two instants fall in the same fixed window — i.e. share one budget. */
export function sameWindow(aMs, bMs, windowMs) {
  return windowStartMs(aMs, windowMs) === windowStartMs(bMs, windowMs)
}
