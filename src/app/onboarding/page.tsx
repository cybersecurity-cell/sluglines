import { redirect } from 'next/navigation'
import OnboardingForm from '@/components/OnboardingForm'
import SplitPage from '@/components/SplitPage'
import { isPlaceholderDisplayName, safeNextPath, signedInDestination } from '@/lib/domain/auth-return'
import { getActiveHomeSpotOptions, getAuthenticatedUserId, getMemberProfile } from '@/lib/onboarding'

/**
 * `/onboarding` — rev. 5.3 §8 M2, the last step of phone-OTP sign-in.
 *
 * Requires a session: `handle_new_member()` (0001) already created a
 * `members` row with a placeholder display name the moment `/verify`
 * completed the OTP, so this page's only job is collecting the two things
 * that trigger cannot know — a real display name and, optionally, a home
 * spot — never creating the row itself.
 *
 * rev. 5.3 §7.1 risk 9 ("friction regression: OTP wall in front of reading")
 * is why this is the only page in the identity flow that requires a session
 * to *view*: `/spots` and the fast board's aggregates stay public. This page
 * is reachable only after `/verify` has already produced one.
 *
 * ONCE, NOT EVERY TIME (issue #136)
 * ---------------------------------------------------------------------------
 * rev. 5.3 §10 (3) says onboarding runs once. `/verify` cannot know whether a
 * member is new, so it always lands here — and this page decides: a member
 * whose display name is no longer `handle_new_member()`'s placeholder has
 * been through this already and is sent straight on to `next` (the page they
 * were trying to reach) or the dashboard. A member whose profile cannot be
 * read is shown the form, not bounced — the form is harmless to repeat, and
 * "could not read" is not evidence of anything.
 */
export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Finish setting up - Sluglines',
  description: 'Set your display name and home spot to finish signing in.',
}

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams?: Promise<{ onboarding?: string; next?: string }>
}) {
  const userId = await getAuthenticatedUserId()
  if (userId === null) {
    redirect('/login')
  }

  const [profile, homeSpots, resolvedSearchParams] = await Promise.all([
    getMemberProfile(userId),
    getActiveHomeSpotOptions(),
    searchParams,
  ])
  const next = safeNextPath(resolvedSearchParams?.next)

  if (profile !== null && !isPlaceholderDisplayName(profile.displayName)) {
    redirect(signedInDestination(next))
  }

  return (
    <SplitPage
      title={`You are signed in. ${homeSpots.length > 0 ? 'Two quick things.' : 'One quick thing.'}`}
      text="This is the only time we ask."
      picture={{
        src: '/images/design/gainesville-pentagon-slugs-sign.jpg',
        alt: 'A blue Pentagon Slugs sign on a covered waiting area at a commuter lot in Gainesville',
        width: 1400,
        height: 1050,
      }}
      position="object-[50%_40%]"
    >
      <OnboardingForm
        currentLocationId={profile?.locationId ?? null}
        homeSpots={homeSpots}
        failed={resolvedSearchParams?.onboarding === 'failed'}
        next={next}
      />
    </SplitPage>
  )
}
