/**
 * Exam profile lifecycle (spec 24/01 ARE-018 rule 2, ARE-019). Pure rules: the
 * repo counts the references, this file decides what they allow.
 *
 * - A profile is hard-deleted only when nothing points at it. Otherwise the
 *   only exit is archive (ARE-019 rule 1), and the reader sees Archive instead
 *   of Delete.
 * - A profile made from a past sitting reads that sitting's config snapshot
 *   (ARE-006), never the live profile, so the copy reproduces the same paper
 *   for the same seed (ARE-018 rule 2 and acceptance). That draft is built by
 *   `duplicate.ts` (`copyNames` + `draftFromSnapshot`), which is the one
 *   implementation of the copy rule; this module only decides deletion.
 * - The copy starts unshared and as a user profile (ARE-018 rule 3).
 */

/** Everything that points at a profile row, counted per kind. */
export interface ProfileReferenceCounts {
  /** Sittings opened on the profile (`exam_attempts.profile_id`). */
  attempts: number
  /** Offline packs cut from the profile (`exam_packs.profile_id`). */
  packs: number
  /** Exam dates that name the profile (`exam_dates.profile_id`), archived ones too. */
  examDates: number
  /** Authored questions on the profile; deleting would cascade them away. */
  questions: number
  /** Authored passages on the profile; deleting would cascade them away. */
  passages: number
}

export const PROFILE_REFERENCE_KEYS = [
  'attempts',
  'packs',
  'examDates',
  'questions',
  'passages',
] as const satisfies readonly (keyof ProfileReferenceCounts)[]

export type ProfileReferenceKey = (typeof PROFILE_REFERENCE_KEYS)[number]

export const NO_PROFILE_REFERENCES: ProfileReferenceCounts = {
  attempts: 0,
  packs: 0,
  examDates: 0,
  questions: 0,
  passages: 0,
}

/** Total number of rows that point at the profile. */
export function profileReferenceTotal(counts: ProfileReferenceCounts): number {
  return PROFILE_REFERENCE_KEYS.reduce((sum, key) => sum + Math.max(0, counts[key]), 0)
}

/** The kinds that keep a profile in place, with their counts, for the 409 body and the UI. */
export function profileReferenceBlockers(
  counts: ProfileReferenceCounts,
): { key: ProfileReferenceKey; count: number }[] {
  return PROFILE_REFERENCE_KEYS.filter((key) => counts[key] > 0).map((key) => ({
    key,
    count: counts[key],
  }))
}

/**
 * True when the profile may be hard-deleted: no reference of any kind. An
 * unused profile can be deleted outright; a used one can only be archived.
 */
export function canHardDelete(counts: ProfileReferenceCounts): boolean {
  return profileReferenceTotal(counts) === 0
}
