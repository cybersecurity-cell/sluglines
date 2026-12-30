import { completeOnboarding } from '@/app/onboarding/actions'
import { ALERT, FIELD, FIELD_HINT, FIELD_LABEL, SUBMIT } from '@/components/FormParts'
import type { HomeSpotOption } from '@/lib/onboarding'

interface OnboardingFormProps {
  currentLocationId: string | null
  homeSpots: HomeSpotOption[]
  failed: boolean
  /** The safe return path carried from `/login`; the action honours it (issue #136). */
  next?: string
}

/**
 * The rev. 5.3 §8 M2 onboarding form: display name, plus an optional home
 * spot. Server-rendered — the only write is the `completeOnboarding` Server
 * Action, so this page ships no Supabase client to the browser (see
 * `onboarding/actions.ts`).
 *
 * The name starts empty: the only name a member can have here is the
 * placeholder `member-1a2b3c4d`, and keeping that would bring them back to this
 * page at every sign-in (D-143).
 *
 * The home-spot field is entirely absent, not merely empty, when
 * `homeSpots` is `[]` — grouped by corridor and direction, the same
 * structure the fast board reads. See `lib/onboarding.ts` for why an empty
 * list is an expected outcome today (`locations`, 0004, is unapplied) rather
 * than an error, and why the field is optional either way.
 */
export default function OnboardingForm({
  currentLocationId,
  homeSpots,
  failed,
  next,
}: OnboardingFormProps) {
  const groups = groupByCorridorDirection(homeSpots)

  return (
    <form action={completeOnboarding} className="space-y-6">
      {next && <input type="hidden" name="next" value={next} />}
      {failed && (
        <p role="alert" className={ALERT}>
          That did not save. Check the name below and try again.
        </p>
      )}

      <div>
        <label htmlFor="display_name" className={FIELD_LABEL}>
          Your name
        </label>
        <p id="display-name-hint" className={FIELD_HINT}>
          What other members see when you share a ride. Up to 40 characters.
        </p>
        <input
          id="display_name"
          name="display_name"
          type="text"
          required
          minLength={1}
          maxLength={40}
          autoComplete="nickname"
          aria-describedby="display-name-hint"
          className={`${FIELD} mt-3 h-14 text-xl`}
        />
      </div>

      {groups.length > 0 && (
        <div>
          <label htmlFor="location_id" className={FIELD_LABEL}>
            Your usual spot
          </label>
          <p id="location-hint" className={FIELD_HINT}>
            Optional. You can leave this for later.
          </p>
          <select
            id="location_id"
            name="location_id"
            defaultValue={currentLocationId ?? ''}
            aria-describedby="location-hint"
            className={`${FIELD} mt-3 h-14 text-xl`}
          >
            <option value="">Not now</option>
            {groups.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.spots.map((spot: HomeSpotOption) => (
                  <option key={spot.id} value={spot.id}>
                    {spot.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      )}

      <button type="submit" className={SUBMIT}>
        Finish
      </button>
    </form>
  )
}

function groupByCorridorDirection(homeSpots: HomeSpotOption[]) {
  const byLabel = new Map<string, HomeSpotOption[]>()

  for (const spot of homeSpots) {
    const label = `${spot.corridor} · ${spot.direction}`
    const existing = byLabel.get(label)
    if (existing) {
      existing.push(spot)
    } else {
      byLabel.set(label, [spot])
    }
  }

  return Array.from(byLabel.entries()).map(([label, spots]) => ({ label, spots }))
}
