'use client'

import { useFormStatus } from 'react-dom'

/**
 * The submit button for `/board`'s cancel and release forms
 * (`app/board/actions.ts`) and the dashboard's Sign out — `CheckOutButton`'s pattern: `useFormStatus` gives
 * the tap feedback on a lot cell signal, and everything else is server-side.
 * No confirmation step, for the same reason checkout has none: both actions
 * are the member undoing their own claim, and the failure they prevent — a
 * seat or an offer standing when its owner has gone — costs someone else a
 * detour.
 */
export default function BoardActionButton({
  label,
  pendingLabel,
  tone = 'secondary',
}: {
  label: string
  pendingLabel: string
  tone?: 'primary' | 'secondary' | 'danger'
}) {
  const { pending } = useFormStatus()
  const toneClass =
    tone === 'primary'
      ? 'border-[#0B5A3C] bg-[#0B5A3C] text-white hover:bg-[#084530]'
      : tone === 'danger'
        ? 'border-[#B8303B] bg-white text-[#B8303B] hover:bg-red-50'
        : 'border-[#0B5A3C] bg-white text-[#0B5A3C] hover:bg-[#EAF2ED]'

  return (
    <button
      type="submit"
      disabled={pending}
      className={`h-display inline-flex min-h-[48px] items-center justify-center rounded-lg border-2 px-5 pt-1 text-lg transition-colors disabled:opacity-60 ${toneClass}`}
    >
      {pending ? pendingLabel : label}
    </button>
  )
}
