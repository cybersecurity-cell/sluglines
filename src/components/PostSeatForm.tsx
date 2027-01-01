'use client'

import { useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { Minus, Plus } from 'lucide-react'
import { ALERT, FIELD, FIELD_LABEL, NOTICE, SUBMIT } from '@/components/FormParts'
import { CORRIDOR_DIRECTIONS, corridorLocationsForDirection } from '@/lib/domain/corridor'
import type { CorridorDirection } from '@/lib/domain/corridor'

/**
 * The post-a-seat form — PR 5 slice 4, wired to `POST /api/offers`
 * (`lib/api/offer-create-route.ts`).
 *
 * A CLIENT COMPONENT, UNLIKE `OnboardingForm`/`CheckInStatusPanel`
 * ---------------------------------------------------------------------------
 * Every other member-write surface in this app is a `<form action={...}>`
 * Server Action, specifically to avoid shipping a Supabase client to the
 * browser (see `dashboard/actions.ts`'s own measured argument for that). This
 * form breaks that pattern because `/api/offers` needs two things a plain
 * form submit cannot give it: a client-generated idempotency key that survives
 * a *user-initiated* retry unchanged (a fresh key on retry would create a
 * second offer instead of replaying the first), and the parsed JSON error body
 * to tell a validation failure from "try again" — the same `kind`/`retryable`
 * contract `reservation-create-route.ts` documents. No Supabase client ships
 * here either way: this component only ever talks to this app's own route.
 *
 * THE 6 AM FORM (issue #140)
 * ---------------------------------------------------------------------------
 * Two raw `datetime-local` pickers with no defaults were the hardest control
 * on the site, one-handed in a car. The window is now chosen as "leaving in
 * N minutes" with a fixed pickup window (`WINDOW_MINUTES`), the pickers are
 * pre-filled from that and kept only to adjust, behind "Change the times"
 * (D-143), the end must follow the start
 * (checked here before the round trip; the SQL checks it again), and the
 * seats default to three — a car. Times are the browser's local clock, which
 * for the one corridor this board serves is Eastern.
 */
export const LEAVING_IN_PRESETS_MINUTES = [10, 20, 30, 45] as const
/** How long a pickup window stays open once it starts. */
export const WINDOW_MINUTES = 30
const DEFAULT_LEAVING_IN_MINUTES = 20
const DEFAULT_SEATS = 3
const MIN_SEATS = 1
const MAX_SEATS = 6

const STEP =
  'inline-flex h-[52px] w-[52px] items-center justify-center rounded-lg border-2 border-[#0B5A3C] bg-white text-[#0B5A3C] hover:bg-[#EAF2ED] aria-disabled:cursor-not-allowed aria-disabled:opacity-50'

const noSubscription = () => () => {}

/** Exactly what is posted, kept whole so that a retry repeats it. */
interface Attempt {
  poster_role: 'driver' | 'rider'
  direction: CorridorDirection
  window_start: string
  window_end: string
  seats_total: number
  idempotency_key: string
}

/** `datetime-local` wants a local wall-clock string with no zone. */
function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function windowFromNow(minutesFromNow: number): { start: string; end: string } {
  const start = new Date(Date.now() + minutesFromNow * 60_000)
  start.setSeconds(0, 0)
  const end = new Date(start.getTime() + WINDOW_MINUTES * 60_000)
  return { start: toLocalInputValue(start), end: toLocalInputValue(end) }
}

export default function PostSeatForm() {
  const router = useRouter()
  const [initialWindow] = useState(() => windowFromNow(DEFAULT_LEAVING_IN_MINUTES))

  const [posterRole, setPosterRole] = useState<'driver' | 'rider'>('driver')
  const [direction, setDirection] = useState<CorridorDirection>(CORRIDOR_DIRECTIONS[0])
  const [windowStart, setWindowStart] = useState(initialWindow.start)
  const [windowEnd, setWindowEnd] = useState(initialWindow.end)
  const [leavingIn, setLeavingIn] = useState<number | null>(DEFAULT_LEAVING_IN_MINUTES)
  const [seatsTotal, setSeatsTotal] = useState(DEFAULT_SEATS)
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<{ message: string; retryable: boolean } | null>(null)
  const [posted, setPosted] = useState(false)
  // The server's clock is not the reader's, so the pickup line waits for the browser.
  const inBrowser = useSyncExternalStore(noSubscription, () => true, () => false)

  async function submit(next: Attempt) {
    setAttempt(next)
    setPending(true)
    setError(null)

    try {
      const response = await fetch('/api/offers', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(next),
      })

      const body = await response.json().catch(() => null)

      if (!response.ok) {
        const message = body?.error?.message ?? 'That did not go through.'
        setError({ message, retryable: Boolean(body?.error?.retryable) })
        return
      }

      setPosted(true)
      setAttempt(null)
      router.refresh()
    } catch {
      setError({ message: 'The network dropped the request.', retryable: true })
    } finally {
      setPending(false)
    }
  }

  function choosePreset(minutes: number) {
    const next = windowFromNow(minutes)
    setLeavingIn(minutes)
    setWindowStart(next.start)
    setWindowEnd(next.end)
  }

  const windowInvalid =
    windowStart.length > 0 && windowEnd.length > 0 && new Date(windowEnd).getTime() <= new Date(windowStart).getTime()

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // "Leaving in 20 min" counts from the press, not from when the page opened.
    let window = { start: windowStart, end: windowEnd }
    if (leavingIn !== null) {
      window = windowFromNow(leavingIn)
      setWindowStart(window.start)
      setWindowEnd(window.end)
    }
    // `noValidate`: the browser cannot point at a field inside the closed
    // "Change the times", so it would refuse the press and say nothing.
    const refusal = windowProblem(window)
    if (refusal) {
      setError({ message: refusal, retryable: false })
      return
    }
    void submit({
      poster_role: posterRole,
      direction,
      window_start: new Date(window.start).toISOString(),
      window_end: new Date(window.end).toISOString(),
      seats_total: seatsTotal,
      // A fresh key for each new attempt. A retry sends the whole attempt again.
      idempotency_key: crypto.randomUUID(),
    })
  }

  function handleRetry() {
    if (attempt) void submit(attempt)
  }

  if (posted) {
    // `buildCorridorBoard` puts every `isMine` offer in the card at the top of
    // the page, on a phone and on a desktop (#203). `router.refresh()` above is
    // what puts it there before this line is read.
    return (
      <p role="status" className={NOTICE}>
        Posted. Your ride is at the top of this page, under Your rides.
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <Choices
        id="poster-role"
        legend="I am"
        columns="grid-cols-2"
        options={[
          { value: 'driver', label: 'Driving' },
          { value: 'rider', label: 'Riding' },
        ]}
        chosen={posterRole}
        onChoose={setPosterRole}
      />

      <Choices
        id="direction"
        legend="Going to"
        columns="grid-cols-2"
        options={CORRIDOR_DIRECTIONS.map((value) => ({
          value,
          label: corridorLocationsForDirection(value).destination.name,
        }))}
        chosen={direction}
        onChoose={setDirection}
      />

      <div>
        <Choices
          id="leaving-in"
          legend="Leaving in"
          columns="grid-cols-4"
          options={LEAVING_IN_PRESETS_MINUTES.map((minutes) => ({ value: minutes, label: `${minutes} min` }))}
          chosen={leavingIn}
          onChoose={choosePreset}
        />
        <p className="mt-3 min-h-[27px] text-lg text-slate-700" aria-live="polite">
          {inBrowser && !windowProblem({ start: windowStart, end: windowEnd }) && pickupLabel(windowStart, windowEnd)}
        </p>
        <details className="mt-1">
          <summary className="min-h-[44px] cursor-pointer py-2.5 text-lg font-bold text-[#0B5A3C] hover:text-[#084530]">
            Change the times
          </summary>
          <div className="mt-2 space-y-4">
            <div>
              <label htmlFor="window_start" className="block text-lg text-slate-700">
                From
              </label>
              <input
                id="window_start"
                type="datetime-local"
                required
                min={toLocalInputValue(new Date())}
                value={windowStart}
                onChange={(event) => {
                  setLeavingIn(null)
                  setWindowStart(event.target.value)
                }}
                className={`${FIELD} mt-1 h-[52px] text-lg`}
              />
            </div>
            <div>
              <label htmlFor="window_end" className="block text-lg text-slate-700">
                Until
              </label>
              <input
                id="window_end"
                type="datetime-local"
                required
                min={windowStart || undefined}
                aria-invalid={windowInvalid || undefined}
                aria-describedby={windowInvalid ? 'window_end_error' : undefined}
                value={windowEnd}
                onChange={(event) => {
                  setLeavingIn(null)
                  setWindowEnd(event.target.value)
                }}
                className={`${FIELD} mt-1 h-[52px] text-lg`}
              />
              {windowInvalid && (
                <p id="window_end_error" className="mt-1 text-lg font-semibold text-red-900">
                  {ENDS_TOO_SOON}
                </p>
              )}
            </div>
          </div>
        </details>
      </div>

      <div role="group" aria-labelledby="seats-label" className="flex flex-wrap items-center justify-between gap-3">
        <span id="seats-label" className={FIELD_LABEL}>
          Seats
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="One seat fewer"
            aria-disabled={seatsTotal === MIN_SEATS}
            onClick={() => setSeatsTotal((seats) => Math.max(MIN_SEATS, seats - 1))}
            className={STEP}
          >
            <Minus aria-hidden className="h-6 w-6" strokeWidth={3} />
          </button>
          <output aria-live="polite" className="h-display min-w-8 pt-1 text-center text-3xl">
            {seatsTotal}
          </output>
          <button
            type="button"
            aria-label="One seat more"
            aria-disabled={seatsTotal === MAX_SEATS}
            onClick={() => setSeatsTotal((seats) => Math.min(MAX_SEATS, seats + 1))}
            className={STEP}
          >
            <Plus aria-hidden className="h-6 w-6" strokeWidth={3} />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className={ALERT}>
          {error.message}
          {/* 44px, not the height of the line it sits in (#203). It replays the
              same attempt, key included, so a retry cannot create a second ride. */}
          {error.retryable && (
            <button
              type="button"
              onClick={handleRetry}
              disabled={pending}
              className="ml-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-3 font-bold underline underline-offset-2"
            >
              Retry
            </button>
          )}
        </p>
      )}

      <button type="submit" disabled={pending || windowInvalid} className={SUBMIT}>
        {pending ? 'Posting…' : 'Post my ride'}
      </button>
    </form>
  )
}

const ENDS_TOO_SOON = 'The pickup has to end after it starts.'

/** What is wrong with a window, or `null`. A minute of grace: the picker has no seconds. */
function windowProblem({ start, end }: { start: string; end: string }): string | null {
  if (!start || !end) return 'Choose when the pickup starts and ends.'
  if (new Date(start).getTime() < Date.now() - 60_000) return 'That pickup time has already passed.'
  if (new Date(end).getTime() <= new Date(start).getTime()) return ENDS_TOO_SOON
  return null
}

/** "Pickup from 6:51 AM to 7:21 AM", with the day when it is not today. */
function pickupLabel(start: string, end: string): string {
  const from = new Date(start)
  const clock = (value: Date) => value.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const day =
    from.toDateString() === new Date().toDateString()
      ? ''
      : `${from.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}, `
  return `Pickup ${day}from ${clock(from)} to ${clock(new Date(end))}`
}

/** One row of buttons with one of them pressed. */
function Choices<Value extends string | number>({
  id,
  legend,
  columns,
  options,
  chosen,
  onChoose,
}: {
  id: string
  legend: string
  columns: string
  options: readonly { readonly value: Value; readonly label: string }[]
  chosen: Value | null
  onChoose: (value: Value) => void
}) {
  return (
    <div role="group" aria-labelledby={id}>
      <span id={id} className={FIELD_LABEL}>
        {legend}
      </span>
      <div className={`mt-2 grid gap-2 ${columns}`}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChoose(option.value)}
            aria-pressed={chosen === option.value}
            className={`h-display min-h-[52px] rounded-lg border-2 border-[#0B5A3C] px-1 pt-1 text-[17px] transition-colors ${
              chosen === option.value ? 'bg-[#0B5A3C] text-white' : 'bg-white text-[#0B5A3C] hover:bg-[#EAF2ED]'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
