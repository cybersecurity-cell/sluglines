import Link from 'next/link'
import type { ReactNode } from 'react'
import CheckOutButton from '@/components/CheckOutButton'
import { ALERT } from '@/components/FormParts'
import { WHITE_OUTLINE_BUTTON, YELLOW_BUTTON } from '@/components/PageParts'
import { clearPresence } from '@/app/dashboard/actions'
import type { FastBoardTotals, MemberPresence } from '@/lib/domain/fast-board'
import { presenceDirectionLabel } from '@/lib/domain/fast-board'

interface CheckInStatusPanelProps {
  presence: MemberPresence
  /** Set when the previous checkout attempt failed — see `dashboard/actions.ts`. */
  checkoutFailed?: boolean
  /** Today's counts, only when somebody took them. A page without counts shows none. */
  totals?: FastBoardTotals
}

/**
 * The dashboard's green header: am I checked in, where, for how much longer — and
 * the one button that ends it.
 *
 * Server-rendered. The button is a `<form action={clearPresence}>`, so the only
 * JavaScript this page ships for it is `CheckOutButton`'s pending state; the
 * Supabase client stays on the server. See `dashboard/actions.ts` for what that
 * was worth in bytes.
 *
 * THE FOUR STATES ARE FOUR STATES
 * ---------------------------------------------------------------------------
 * `signed-out` and `unavailable` deliberately do not say "you are not checked
 * in". Neither one measured that: one means we cannot see this member's rows at
 * all, the other means the read failed. A commuter who reads a fabricated "you
 * are clear" and walks away is acting on a claim this component invented, and
 * the whole value of the panel is that it is the screen they trust before
 * leaving a curb.
 */
export default function CheckInStatusPanel({ presence, checkoutFailed, totals }: CheckInStatusPanelProps) {
  const checkedIn = presence.state === 'checked-in'
  const { title, text } = summary(presence)

  return (
    <section aria-labelledby="check-in-status-heading" className="bg-[#0B5A3C] text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 md:py-14 lg:flex-row lg:items-center lg:gap-16">
        <div className="lg:flex-1">
          <h1 id="check-in-status-heading" className="h-display text-4xl md:text-6xl">
            {title}
          </h1>
          <p className="mt-4 max-w-lg text-lg md:text-xl">{text}</p>

          {checkoutFailed && checkedIn && (
            <p role="alert" className={`${ALERT} mt-5 max-w-lg`}>
              Check-out did not go through. You are still checked in. Try again.
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {checkedIn && (
              <form action={clearPresence}>
                <CheckOutButton className={YELLOW_BUTTON} />
              </form>
            )}
            {presence.state === 'none' && (
              <Link href="/spots" className={YELLOW_BUTTON}>
                Find your spot
              </Link>
            )}
            {presence.state === 'signed-out' ? (
              <Link href="/login?next=/dashboard" className={YELLOW_BUTTON}>
                Sign in
              </Link>
            ) : (
              <Link href="/board" className={WHITE_OUTLINE_BUTTON}>
                Open the ride board
              </Link>
            )}
          </div>
        </div>

        {totals && (
          <dl className="grid grid-cols-3 gap-2.5 md:gap-4 lg:flex-1">
            <Total label="Riders waiting" value={totals.waiting} />
            <Total label="Driver offers" value={totals.driverOffers} />
            <Total label="Busy spots" value={totals.spotsWithActivity} />
          </dl>
        )}
      </div>
    </section>
  )
}

function Total({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse justify-end rounded-xl border-[3px] border-white px-1 pb-3 pt-4 text-center md:pb-4 md:pt-6">
      <dt className="text-base leading-tight md:text-lg">{label}</dt>
      <dd className="h-display text-4xl leading-none tabular-nums md:text-6xl">{value}</dd>
    </div>
  )
}

function summary(presence: MemberPresence): { title: ReactNode; text: string } {
  if (presence.state === 'signed-out') {
    return { title: 'You are signed out', text: 'You are signed out, so your check-in is not visible here.' }
  }

  if (presence.state === 'unavailable') {
    return {
      title: 'Your dashboard',
      text: 'Your check-in could not be read just now, so this page is not saying whether you are checked in. Reload in a moment.',
    }
  }

  if (presence.state === 'none') {
    return {
      title: 'You are not checked in',
      text: 'At the line? Open your pickup spot and check in. Drivers see the count, not who you are.',
    }
  }

  const direction = presenceDirectionLabel(presence.direction)
  const minutes = presence.minutesRemaining
  const spot = presence.routeSlug ? (
    <Link href={`/spots/${presence.routeSlug}`} className="underline decoration-2 underline-offset-8 hover:decoration-4">
      {presence.spotName}
    </Link>
  ) : (
    presence.spotName
  )

  return {
    title: presence.spotName ? <>You are checked in at {spot}</> : 'You are checked in',
    text: [
      direction && `${direction} line.`,
      typeof minutes === 'number' &&
        `Your check-in ends in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}, unless you check in again.`,
      !presence.spotName && 'The name of your spot could not be read. Checking out still works.',
    ]
      .filter(Boolean)
      .join(' '),
  }
}
