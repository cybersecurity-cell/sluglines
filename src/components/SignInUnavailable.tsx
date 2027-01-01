/**
 * A7's third sign-in state: rendered by `/login` and `/verify` *instead of*
 * `LoginForm`/`VerifyForm` when `isPhoneAuthEnabled()` (`phone-auth-
 * availability.ts`) reports phone sign-in as off, so a visitor never sees an
 * interactive form for a feature that cannot work, nor has to submit it first
 * to find out. No `'use client'`: this is static copy, no state, no fetch of
 * its own — the page server component already did the one check that decides
 * whether this renders at all.
 */
export default function SignInUnavailable() {
  return (
    <div role="status" className="rounded-lg border border-stone-300 bg-[#F2F5F2] p-4 text-lg leading-snug text-[#17202A]">
      <p className="font-bold">Sign-in is coming soon.</p>
      <p className="mt-1">It will open the ride board and check-in. Until then, everything else on Sluglines is free to use without an account.</p>
    </div>
  )
}
