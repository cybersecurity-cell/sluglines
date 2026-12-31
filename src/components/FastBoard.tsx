import clsx from 'clsx'
import Link from 'next/link'
import type { FastBoard as FastBoardData, FastBoardRow } from '@/lib/domain/fast-board'
import type { SpotDirection } from '@/lib/domain/locations'
import { COUNTS_FRESHNESS_NOTE } from '@/lib/domain/public-counts'

/**
 * The dashboard's lines (rev. 5.3 §8 M3, redesigned in D-143): the ones with
 * somebody on them in a table, busiest first, and the rest in a list by name.
 *
 * Server-rendered on purpose. The person this page is for looks at it for a few
 * seconds on a phone, on a commuter lot's signal, and the counts are already in
 * the HTML. `force-dynamic` keeps them fresh without a second request. "Fresh on
 * load" and "updating while you watch" are different promises, and this page
 * makes only the first; `/board` is the one that polls.
 *
 * With no counts there is no table. A column of dashes, or of zeros nobody
 * measured, says less than the plain list of lines does.
 *
 * No link here is prefetched: each would be another request, for forty pages.
 *
 * Accessibility (§10): each count is a number under a text column header, each
 * direction is a word beside its dot, and the member's own row carries a text
 * badge, so nothing rests on colour (WCAG 1.4.1).
 */
export default function FastBoard({ board }: { board: FastBoardData }) {
  const isLive = board.availability === 'live'
  const busy = isLive ? board.rows.filter((row) => row.activity > 0 || row.isCheckedIn) : []
  const rest = board.rows.filter((row) => !busy.includes(row))

  return (
    <section aria-labelledby="fast-board-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5">
        <h2 id="fast-board-heading" className="h-display text-3xl md:text-5xl">
          {isLive ? 'Every line right now' : 'Every line'}
        </h2>
        {isLive && <p className="text-lg text-slate-700">Busiest first. {COUNTS_FRESHNESS_NOTE}</p>}
      </div>

      {!isLive && (
        <p className="mt-4 max-w-3xl text-lg">
          The live counts are not switched on yet, so this page lists the lines without numbers. A zero here will always
          mean that somebody counted.
        </p>
      )}
      {isLive && board.totals.spotsWithActivity === 0 && (
        <p className="mt-4 max-w-3xl text-lg">
          Quiet right now. No line has a rider or a driver counted. Morning peak is 5:30–9:30.
        </p>
      )}

      {busy.length > 0 && <BusyLines rows={busy} />}

      <div className="mt-6 rounded-xl border border-stone-300 bg-white px-4 py-2 md:px-6 md:py-6">
        <details className="md:hidden">
          <summary className="min-h-[44px] cursor-pointer py-3 leading-snug">
            <RestTitle count={rest.length} isLive={isLive} />
          </summary>
          <LineList rows={rest} />
        </details>
        <div className="hidden md:block">
          <p className="mb-5">
            <RestTitle count={rest.length} isLive={isLive} />
          </p>
          <LineList rows={rest} />
        </div>
      </div>

      <p className="mt-6 text-lg text-slate-700">Counts never show who is at a spot.</p>
    </section>
  )
}

function BusyLines({ rows }: { rows: FastBoardRow[] }) {
  const head = 'h-display px-3 pb-3 pt-3.5 text-base md:px-6 md:pt-4 md:text-lg'
  const count = 'h-display py-3 pr-3 text-right text-2xl tabular-nums md:px-6'

  return (
    <div className="mt-5 overflow-hidden rounded-xl border border-stone-300 bg-white md:mt-7">
      <table className="w-full text-left">
        <caption className="sr-only">Lines with riders waiting or drivers offering, busiest first</caption>
        <thead className="bg-[#17202A] text-white">
          <tr>
            <th scope="col" className={head}>Spot</th>
            <th scope="col" className={clsx(head, 'hidden md:table-cell')}>Route</th>
            <th scope="col" className={clsx(head, 'hidden md:table-cell')}>Line</th>
            <th scope="col" className={clsx(head, 'text-right')}>
              Riders<span className="sr-only md:not-sr-only"> waiting</span>
            </th>
            <th scope="col" className={clsx(head, 'text-right')}>
              Driver<span className="md:hidden">s</span><span className="sr-only md:not-sr-only"> offers</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.slug} className={clsx('border-t border-stone-300', row.isCheckedIn && 'bg-[#FDF6D3]')}>
              <th scope="row" className="px-3 py-3 font-normal md:px-6">
                <Link
                  href={`/spots/${row.routeSlug}`}
                  prefetch={false}
                  className="inline-flex min-h-[28px] items-center text-xl font-bold leading-snug hover:text-[#0B5A3C] hover:underline"
                >
                  {row.name}
                </Link>
                {row.isCheckedIn && (
                  <span className="mr-2 inline-block rounded-md bg-[#F7D417] px-2 py-0.5 text-base font-bold md:ml-2.5">
                    You are here
                  </span>
                )}
                <span className="hidden text-base text-slate-700 md:block">{row.county}</span>
                <span className="block md:hidden">
                  <Direction direction={row.direction} />
                </span>
              </th>
              <td className="hidden px-6 py-3 text-lg md:table-cell">{row.corridor}</td>
              <td className="hidden px-6 py-3 md:table-cell">
                <Direction direction={row.direction} />
              </td>
              <td className={clsx(count, row.waiting === 0 && 'text-slate-600')}>{row.waiting}</td>
              <td className={clsx(count, row.driverOffers === 0 && 'text-slate-600')}>{row.driverOffers}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** The morning's red and the afternoon's blue, always beside the word. */
function Direction({ direction }: { direction: SpotDirection }) {
  return (
    <span className="whitespace-nowrap text-base text-slate-700">
      <span
        aria-hidden
        className={clsx(
          'mr-2 inline-block h-[11px] w-[11px] rounded-full',
          direction === 'Morning' ? 'bg-[#B8303B]' : 'bg-[#2C5282]'
        )}
      />
      {direction}
    </span>
  )
}

function RestTitle({ count, isLive }: { count: number; isLive: boolean }) {
  return (
    <>
      <span className="h-display text-xl md:text-2xl">
        {count} {isLive ? 'quiet ' : ''}
        {count === 1 ? 'line' : 'lines'}
      </span>
      {isLive && <span className="text-lg text-slate-700"> No riders or drivers counted.</span>}
    </>
  )
}

function LineList({ rows }: { rows: FastBoardRow[] }) {
  return (
    <div className="grid gap-x-10 gap-y-4 pb-3 md:grid-cols-2 md:pb-0">
      {(['Morning', 'Afternoon'] as const).map((direction) => (
        <div key={direction}>
          <h3>
            <Direction direction={direction} />
          </h3>
          <ul className="mt-2 gap-x-8 lg:columns-2">
            {rows
              .filter((row) => row.direction === direction)
              .sort((left, right) => left.name.localeCompare(right.name))
              .map((row) => (
                <li key={row.slug} className="break-inside-avoid border-t border-stone-300">
                  <Link
                    href={`/spots/${row.routeSlug}`}
                    prefetch={false}
                    className="flex min-h-[44px] items-center py-2 text-lg leading-snug hover:text-[#0B5A3C] hover:underline"
                  >
                    {row.name}
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
