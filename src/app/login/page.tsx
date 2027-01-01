import Link from 'next/link'
import { FORM_LINK } from '@/components/FormParts'
import LoginForm from '@/components/LoginForm'
import SignInUnavailable from '@/components/SignInUnavailable'
import SplitPage, { SLUG_LINE_PICTURE } from '@/components/SplitPage'
import { isPhoneAuthEnabled } from '@/lib/api/phone-auth-availability.ts'
import { safeNextPath } from '@/lib/domain/auth-return.ts'
import { PRIVACY_PUBLISHED } from '@/lib/privacy-policy'

/**
 * `/login` — rev. 5.3 §8 M2. Phone entry only; the code goes to `/verify`.
 *
 * rev. 5.3 §7.1 risk 9 keeps this page out of the read path entirely: nothing
 * before this route requires a session, and nothing links here except an
 * explicit "sign in" affordance. `/spots` and the fast board's public counts
 * need no account.
 *
 * A7: the phone-auth-off check runs here, server-side, before either form or
 * unavailable state renders — not inside `LoginForm` itself, which would mean
 * a client-side round trip and a flash of the interactive form before it
 * resolves.
 *
 * `?next=` (issue #136): the page a signed-out visitor was sent here from —
 * `/board`, a spot page — is carried through `/verify` and `/onboarding` and
 * honoured at the end, so a rider who wanted the board lands on the board.
 * Sanitised here by `safeNextPath` (same-origin path only) and again at every
 * redirect that consumes it.
 */
export const metadata = {
  title: 'Sign in - Sluglines',
  description: 'Sign in with your phone number.',
}

export default async function LoginPage({ searchParams }: { searchParams?: Promise<{ next?: string }> }) {
  const [available, resolvedSearchParams] = await Promise.all([isPhoneAuthEnabled(), searchParams])
  const next = safeNextPath(resolvedSearchParams?.next)

  return (
    <SplitPage
      title="Sign in with your phone"
      text="There is no password to remember."
      picture={SLUG_LINE_PICTURE}
      position="object-[50%_60%]"
    >
      {available ? <LoginForm next={next} /> : <SignInUnavailable />}
      <div className="mt-6 space-y-3 border-t border-stone-300 pt-5 text-lg text-slate-700">
        <p>
          <strong className="text-[#17202A]">Your number stays private.</strong> Other sluggers see only the name you
          choose.
          {PRIVACY_PUBLISHED && (
            <>
              {' '}
              <Link href="/privacy" className={FORM_LINK}>
                How we handle your data
              </Link>
            </>
          )}
        </p>
        <p>
          Just looking?{' '}
          <Link href="/spots" className={FORM_LINK}>
            Pickup spots
          </Link>{' '}
          are open to everyone.
        </p>
      </div>
    </SplitPage>
  )
}
