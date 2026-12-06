/**
 * The "tuned for" record the dashboard banner reads (spec 06/400): what a profile
 * preset changed, and what Undo must send back. Pure, so a unit test covers the
 * parse rules and the undo payload.
 */
import type { LearnerProfile } from '@learning-hub/core/learner-profile'
import { learnerProfileSchema } from '@learning-hub/core/learner-profile/schemas'
import type { ProfileKnobChange } from '@learning-hub/core/learner-profile'

export const PROFILE_APPLIED_KEY = 'lh-profile-applied'

export interface ProfileAppliedRecord {
  changes: ProfileKnobChange[]
  archetypeLabel: string
  previous: { sessionMinutes: number; desiredRetention: number }
  /**
   * The learner profile before the preset: the profile object, or null when there
   * was none. Absent on records written by older code, which means "leave the
   * profile alone" on Undo.
   */
  previousProfile?: LearnerProfile | null
}

/** Parse the stored text. Anything malformed counts as no record. */
export function parseAppliedRecord(raw: string | null): ProfileAppliedRecord | null {
  if (!raw) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (!parsed || typeof parsed !== 'object') return null
  const r = parsed as Partial<ProfileAppliedRecord>
  if (!Array.isArray(r.changes) || typeof r.archetypeLabel !== 'string') return null
  if (
    !r.previous ||
    typeof r.previous.sessionMinutes !== 'number' ||
    typeof r.previous.desiredRetention !== 'number'
  ) {
    return null
  }
  const record: ProfileAppliedRecord = {
    changes: r.changes,
    archetypeLabel: r.archetypeLabel,
    previous: r.previous,
  }
  if ('previousProfile' in r) {
    if (r.previousProfile === null) {
      record.previousProfile = null
    } else {
      const profile = learnerProfileSchema.safeParse(r.previousProfile)
      // A stored profile that no longer validates is dropped: Undo then leaves the profile alone.
      if (profile.success) record.previousProfile = profile.data
    }
  }
  return record
}

/** The body Undo PUTs to /api/settings. */
export function undoPayload(record: ProfileAppliedRecord): {
  sessionMinutes: number
  desiredRetention: number
  learnerProfile?: LearnerProfile | null
} {
  return {
    sessionMinutes: record.previous.sessionMinutes,
    desiredRetention: record.previous.desiredRetention,
    ...(record.previousProfile !== undefined ? { learnerProfile: record.previousProfile } : {}),
  }
}
