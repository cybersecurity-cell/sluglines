import Link from 'next/link'
import type { ReactNode } from 'react'
import BoardActionButton from '@/components/BoardActionButton'
import { ALERT, FORM_LINK, NOTICE } from '@/components/FormParts'
import LiveUpdated from '@/components/LiveUpdated'
import { YELLOW_BUTTON } from '@/components/PageParts'
import PostSeatForm from '@/components/PostSeatForm'
import ReserveSeatButton from '@/components/ReserveSeatButton'
import { cancelOwnOffer, confirmOwnRide, promoteWaitlist, releaseOwnSeat, withdrawConfirmedSeat } from '@/app/board/actions'
import { isPhoneAuthEnabled } from '@/lib/api/phone-auth-availability.ts'
import { getCorridorBoardOffers } from '@/lib/corridor-board.ts'
import { readViewerReservations } from '@/lib/board-reservations.ts'
import { BOARD_TIME_ZONE, buildCorridorBoard, offerWindow } from '@/lib/domain/board.ts'
import type { CorridorBoardOffer } from '@/lib/domain/board.ts'
import { CORRIDOR_DIRECTIONS, corridorLocationsForDirection } from '@/lib/domain/corridor.ts'
import type { CorridorDirection } from '@/lib/domain/corridor.ts'

/**
 * `/board` — PR 5 "thin coordination loop", one corridor pair.
 *
 * rev. 5.3 §8 M3 names `/board` and §10's nav table lists the Board zone as
 * "not visible (auth surface)" signed-out — unlike `/spots`, whose aggregates
 * stay public. This page's signed-out branch renders 200 with no offer data
 * and a sign-in link, rather than a redirect: a redirect changes the address
 * bar mid-navigation for no benefit here, and this project already renders an
 * explicit "signed out" state in place elsewhere (`CheckInStatusPanel`) rather
 * than bouncing away. Either choice satisfies "not visible"; this is the one
 * this PR made, noted here and in the PR body per the brief's own request to
 * state it.
 *
 * `getCorridorBoardOffers()` never queries `offers` for a signed-out caller —
 * the table has no `anon` grant at all (`0002`), so there is nothing to try.
 *
 * Server-rendered, same reasoning as `/dashboard`: the offers are in the HTML,
 * and a degraded read reports `unavailable` rather than a fabricated empty
 * board.
 *
 * THE ORDER OF THE PAGE (issue #140)
 * ---------------------------------------------------------------------------
 * Riders are the majority user and they come here to find a seat, so the open
 * offers come first, with a live region and a bounded poll, one card for each
 * direction; the viewer's own offers and seats sit above them in the yellow
 * card, each with its undo (cancel an offer, release a seat —
 * `app/board/actions.ts`); the post form, the driver's control, is last. It
 * stands beside the list on a wide screen, and the header's button and the
 * empty state both lead to it (D-143).
 * `?done=` / `?error=` carry an action's outcome back through the redirect.
 *
 * LIGHT SHELL, AND EASTERN TIME (issue #134)
 * ---------------------------------------------------------------------------
 * Every branch below renders inside `BoardShell`, the same §10 wrapper `/login`
 * once used (`bg-white text-[#17202A]`). The page once set near-black text with no
 * ground of its own and axe measured the H1 at 1.04:1 on the old dark `:root`
 * shell; `:root` now holds the §10 light tokens too, so nothing dark is left
 * underneath. `/board` is an axe-gated route (`tests/e2e/accessibility.spec.ts`)
 * and its palette is pinned by `tests/authenticated-surface-tokens.test.mjs`.
 *
 * `offerWindow` formats in `America/New_York`, explicitly. Vercel's runtime
 * clock is UTC, and `toLocaleString` with no `timeZone` prints the server's
 * zone — a 15:50 ET pickup rendered as 19:50 for the only riders this board
 * serves. The zone is pinned, not read from the viewer: this is a server
 * component, and every spot on the corridor is in one zone.
 */
export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Ride board - Sluglines',
  description: "Where drivers and riders will find each other, starting with Horner Rd and L'Enfant Plaza.",
}

const DONE_COPY: Record<string, string> = {
  confirmed: 'Your ride is confirmed. Everyone with a seat sees that on this page.',
  cancelled: 'Your ride is cancelled. Anyone holding a seat on it has been released.',
  released: 'Your seat is released. The driver sees one more seat open.',
  withdrawn: 'Your confirmed seat is withdrawn. The driver sees one more seat open.',
  waitlist_checked: 'The next waiting rider was offered the open seat if anyone was waiting.',
}

const ERROR_COPY: Record<string, string> = {
  conflict: 'This ride changed while you were deciding. The board below is current, so try again from it.',
  illegal_state: 'That is no longer possible on this ride. The board below is current.',
  forbidden: 'You are not allowed to do that on this ride.',
  not_found: 'That ride no longer exists.',
  invalid_argument: 'That did not go through. Reload and try again.',
  unavailable: 'The board could not be reached. Nothing changed. Try again in a moment.',
}

/** The light shell every branch renders in: the green header, then the page's own ground. */
function BoardShell({ title, text, action, children }: { title: string; text: string; action?: ReactNode; children?: ReactNode }) {
  return (
    <div className="bg-white text-[#17202A]">
      <section className="bg-[#0B5A3C] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-8 md:py-12">
          <div>
            <h1 className="h-display text-4xl md:text-6xl">{title}</h1>
            <p className="mt-3 max-w-3xl text-lg md:text-xl">{text}</p>
          </div>
          {action}
        </div>
      </section>
      {children}
    </div>
  )
}

/** The old site's colours: red for the morning's way in, blue for the way home. */
const LANE_COLOUR: Record<CorridorDirection, string> = {
  'horner-to-lenfant': 'bg-[#B8303B]',
  'lenfant-to-horner': 'bg-[#2C5282]',
}

function seatCount(seats: number, word: string): string {
  return `${seats} ${seats === 1 ? 'seat' : 'seats'} ${word}`
}

/** One ride: its time, what it holds, and what can be done about it. */
function RideRow({
  offer,
  title,
  detail,
  note,
  children,
}: {
  offer: CorridorBoardOffer
  title: string
  detail: string
  note?: string
  children?: ReactNode
}) {
  const window = offerWindow(offer.windowStart, offer.windowEnd)
  return (
    <li className="flex flex-col gap-3 border-t border-stone-300 px-4 py-4 first:border-t-0 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5 md:px-6 md:py-5">
      <p id={`ride-${offer.id}`} className="h-display shrink-0 text-3xl sm:min-w-[210px]">
        {window.time}
        {window.half && <span className="text-lg"> {window.half}</span>}
      </p>
      <div className="min-w-0 flex-1 sm:basis-44">
        <p className="text-xl font-bold leading-snug">{title}</p>
        <p className="text-lg leading-snug text-slate-700">{[window.date, detail].filter(Boolean).join('. ')}</p>
        {note && <p className="mt-2 text-lg leading-snug">{note}</p>}
      </div>
      {children}
    </li>
  )
}

/** The revision the member saw goes with every undo, so a stale button is refused. */
function OfferFields({ offer }: { offer: CorridorBoardOffer }) {
  return (
    <>
      <input type="hidden" name="offer_id" value={offer.id} />
      <input type="hidden" name="expected_revision" value={offer.revision} />
    </>
  )
}

/** What the poster needs to know, or do, about their own ride. */
function posterNote(offer: CorridorBoardOffer): string {
  switch (offer.state) {
    case 'OPEN':
      return 'Nobody has reserved a seat yet.'
    case 'PARTIALLY_RESERVED':
      return 'You can confirm once every seat is taken. If your plans change, cancel so your riders can find another ride.'
    case 'RESERVED':
      return 'Every seat is taken. Confirm, so the others know the ride is on.'
    case 'CONFIRMED':
      return 'You confirmed this ride. Everyone with a seat sees that here.'
    default:
      return 'This ride is under way.'
  }
}

/** The same for a member holding a seat on somebody else's ride. */
function seatNote(offer: CorridorBoardOffer): string {
  if (offer.mySeat?.state === 'CONFIRMED') {
    return `The ${offer.posterRole} confirmed. Be at the line when pickup starts.`
  }
  return offer.state === 'RESERVED'
    ? `Every seat is taken. Waiting for the ${offer.posterRole} to confirm.`
    : `The ${offer.posterRole} can confirm once every seat is taken.`
}

function OwnRide({ offer }: { offer: CorridorBoardOffer }) {
  const route = offer.directionLabel.replace(' -> ', ' to ')
  const taken = offer.seatsTotal - offer.seatsRemaining

  if (offer.isMine) {
    return (
      <RideRow
        offer={offer}
        title={
          offer.state === 'CONFIRMED' ? 'Your ride, confirmed' : `Your ride, ${taken} of ${seatCount(offer.seatsTotal, 'taken')}`
        }
        detail={route}
        note={posterNote(offer)}
      >
        <div className="flex flex-wrap gap-2">
          {offer.state === 'RESERVED' && (
            <form action={confirmOwnRide}>
              <OfferFields offer={offer} />
              <BoardActionButton label="Confirm ride" pendingLabel="Confirming…" tone="primary" />
            </form>
          )}
          <form action={cancelOwnOffer}>
            <OfferFields offer={offer} />
            <BoardActionButton label="Cancel ride" pendingLabel="Cancelling…" tone="danger" />
          </form>
          {(offer.state === 'OPEN' || offer.state === 'PARTIALLY_RESERVED') && (
            <form action={promoteWaitlist}>
              <OfferFields offer={offer} />
              <BoardActionButton label="Offer next waiting rider" pendingLabel="Offering…" />
            </form>
          )}
        </div>
      </RideRow>
    )
  }

  const confirmed = offer.mySeat?.state === 'CONFIRMED'
  return (
    <RideRow
      offer={offer}
      title={seatCount(offer.mySeat?.seats ?? 1, confirmed ? 'confirmed' : 'reserved')}
      detail={route}
      note={seatNote(offer)}
    >
      {offer.mySeat?.state === 'ACTIVE' ? (
        <form action={releaseOwnSeat}>
          <OfferFields offer={offer} />
          <BoardActionButton label="Release seat" pendingLabel="Releasing…" />
        </form>
      ) : offer.mySeat?.state === 'CONFIRMED' ? (
        // The database refuses this once the driver is on the way.
        offer.state !== 'ARRIVING' && (
          <form action={withdrawConfirmedSeat}>
            <OfferFields offer={offer} />
            <BoardActionButton label="Withdraw confirmed seat" pendingLabel="Withdrawing…" tone="danger" />
          </form>
        )
      ) : null}
    </RideRow>
  )
}

function Lane({ direction, offers }: { direction: CorridorDirection; offers: readonly CorridorBoardOffer[] }) {
  const { origin, destination } = corridorLocationsForDirection(direction)
  return (
    <div className="overflow-hidden rounded-xl border border-stone-300 bg-white">
      <h3 className={`h-display px-4 pb-3 pt-4 text-2xl text-white md:px-6 ${LANE_COLOUR[direction]}`}>
        To {destination.name} <span className="font-sans text-lg font-normal">from {origin.name}</span>
      </h3>
      {offers.length === 0 ? (
        <p className="px-4 py-4 text-lg text-slate-700 md:px-6">No open rides this way yet.</p>
      ) : (
        <ul>
          {offers.map((offer) => (
            <RideRow
              key={offer.id}
              offer={offer}
              title={seatCount(offer.seatsRemaining, 'open')}
              detail={`Posted by a ${offer.posterRole}`}
            >
              <ReserveSeatButton
                offerId={offer.id}
                expectedRevision={offer.revision}
                disabled={offer.isMine}
                describedBy={`ride-${offer.id}`}
              />
            </RideRow>
          ))}
        </ul>
      )}
    </div>
  )
}

export default async function BoardPage({ searchParams }: { searchParams?: Promise<{ done?: string; error?: string }> }) {
  const [read, resolvedSearchParams] = await Promise.all([getCorridorBoardOffers(), searchParams])

  if (read.state === 'signed-out') {
    // Nobody can sign in while phone sign-in is off, so the page does not ask (D-147).
    if (!(await isPhoneAuthEnabled())) {
      return (
        <BoardShell
          title="The ride board is coming soon"
          text="Drivers will post open seats here and riders will reserve them, starting with Horner Rd and L'Enfant Plaza. Pickup spots are open to everyone now."
          action={
            <Link href="/spots" className={YELLOW_BUTTON}>
              Find a pickup spot
            </Link>
          }
        />
      )
    }

    return (
      <BoardShell
        title="Sign in to see the ride board"
        text="Rides are shown to members only. Pickup spots are open to everyone."
        action={
          <Link href="/login?next=/board" className={YELLOW_BUTTON}>
            Sign in
          </Link>
        }
      />
    )
  }

  if (read.state === 'unavailable') {
    return (
      <BoardShell
        title="Ride board unavailable"
        text="The board could not be read just now. Reload in a moment. Nothing you posted or reserved was lost."
      />
    )
  }

  // The viewer's own live seats on these offers, for the yellow card. A failed
  // read here degrades to no seats known, never to an unavailable board.
  const reservations = await readViewerReservations(
    read.viewerId,
    read.rows.map((row) => row.id)
  )
  const board = buildCorridorBoard(read.rows, { viewerId: read.viewerId, corridor: read.corridor, reservations })
  // Formatted here, server-side, in the board's zone: the same clock every
  // pickup window uses, and nothing for the client to re-derive.
  const renderedLabel = new Date().toLocaleTimeString('en-US', {
    timeZone: BOARD_TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  })
  const done = resolvedSearchParams?.done ? DONE_COPY[resolvedSearchParams.done] : undefined
  const failed = resolvedSearchParams?.error ? (ERROR_COPY[resolvedSearchParams.error] ?? ERROR_COPY.unavailable) : undefined
  const oneSeat = board.yours.length === 1 && !board.yours[0].isMine

  return (
    <BoardShell
      title="Ride board"
      text="Horner Rd and L'Enfant Plaza, both ways. It is the only route on the board so far."
      action={
        <a href="#post-seat-form" className={YELLOW_BUTTON}>
          Post a ride
        </a>
      }
    >
      <div className="bg-[#F2F5F2]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:py-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-10">
          <div className="space-y-8 md:space-y-10">
            {done && (
              <p role="status" className={NOTICE}>
                {done}
              </p>
            )}
            {failed && (
              <p role="alert" className={ALERT}>
                {failed}
              </p>
            )}

            {board.yours.length > 0 && (
              <section
                aria-labelledby="yours-heading"
                className="overflow-hidden rounded-xl border-[3px] border-[#F7D417] bg-white"
              >
                <h2 id="yours-heading" className="h-display bg-[#F7D417] px-4 pb-2.5 pt-3.5 text-2xl md:px-6 md:text-3xl">
                  {oneSeat ? 'Your seat' : 'Your rides'}
                </h2>
                <ul>
                  {board.yours.map((offer) => (
                    <OwnRide key={offer.id} offer={offer} />
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="open-offers-heading">
              <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
                <h2 id="open-offers-heading" className="h-display text-3xl md:text-4xl">
                  Open rides
                </h2>
                <LiveUpdated renderedLabel={renderedLabel} />
              </div>

              <div className="mt-5 space-y-5" aria-live="polite">
                {board.others.length === 0 ? (
                  <div className="rounded-xl border border-stone-300 bg-white px-4 py-6 md:px-6">
                    <p className="text-xl font-bold">{board.empty ? 'No open rides yet.' : 'No other open rides yet.'}</p>
                    <p className="mt-2 text-lg text-slate-700">
                      <Link href="/spots" className={FORM_LINK}>
                        Check in at your spot
                      </Link>{' '}
                      so drivers can see that a rider is waiting, or{' '}
                      <a href="#post-seat-form" className={FORM_LINK}>
                        post a ride
                      </a>
                      .
                    </p>
                  </div>
                ) : (
                  CORRIDOR_DIRECTIONS.map((direction) => (
                    <Lane
                      key={direction}
                      direction={direction}
                      offers={board.others.filter((offer) => offer.direction === direction)}
                    />
                  ))
                )}
              </div>
            </section>
          </div>

          <section
            aria-labelledby="post-seat-heading"
            id="post-seat-form"
            className="scroll-mt-24 rounded-xl border border-stone-300 bg-white px-4 py-6 md:px-7 md:py-7"
          >
            <h2 id="post-seat-heading" className="h-display text-3xl md:text-4xl">
              Post a ride
            </h2>
            <div className="mt-6">
              <PostSeatForm />
            </div>
          </section>
        </div>
      </div>
    </BoardShell>
  )
}
