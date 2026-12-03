/**
 * Exam profile lifecycle (spec 24/01 ARE-018 rule 2, ARE-019). Pure rules: the
 * repo counts the references, this file decides what they allow.
 *
 * - A profile is hard-deleted only when nothing points at it. Otherwise the
 *   only exit is archive (ARE-019 rule 1), and the reader sees Archive instead
 *   of Delete.
 * - A profile made from a past sitting reads that sitting's config snapshot
 *   (ARE-006), never the live profile, so the copy reproduces the same paper
 *   for the same seed (ARE-018 rule 2 and acceptance).
 * - The copy starts unshared and as a user profile (ARE-018 rule 3).
 */
import type { ExamLanguage, ExamProfileConfig, ExamProfileDraft } from './types'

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

/** Max length of a profile name, in characters, after a from-attempt prefix. */
export const PROFILE_NAME_MAX = 120

/**
 * Bilingual name for a profile made from a sitting (ARE-018). The English and
 * Arabic names are separate fields, so each gets its own prefix; the Arabic
 * prefix is one noun phrase, so no plural form is needed.
 */
export function fromAttemptNames(
  source: { nameEn: string; nameAr: string },
  attemptId: number,
): { nameEn: string; nameAr: string } {
  return {
    nameEn: `From attempt ${attemptId}: ${source.nameEn}`.slice(0, PROFILE_NAME_MAX),
    nameAr: `من المحاولة ${attemptId}: ${source.nameAr}`.slice(0, PROFILE_NAME_MAX),
  }
}

/** What a from-attempt draft is built from: the sitting, and the profile's labels. */
export interface AttemptSourceForDraft {
  /** The sitting id, used in the name and the source note. */
  attemptId: number
  /** The profile version the sitting was assembled from (ARE-006). */
  profileVersion: number
  /** The config the sitting stored when it was opened. Never the live profile. */
  configSnapshot: ExamProfileConfig
  /** The profile's labels today; only names and region come from here, never the assembly. */
  profileNameEn: string
  profileNameAr: string
  regionTag: string
  language: ExamLanguage
}

/**
 * The draft for a profile made from a sitting (ARE-018 rule 2). The config is a
 * deep copy of the sitting's snapshot, so the copy assembles the same paper as
 * the sitting did for the same seed, and editing the copy never reaches the
 * source. The result is a user profile with no preset id and nothing shared.
 */
export function draftFromAttempt(source: AttemptSourceForDraft): ExamProfileDraft {
  const names = fromAttemptNames(
    { nameEn: source.profileNameEn, nameAr: source.profileNameAr },
    source.attemptId,
  )
  return {
    nameEn: names.nameEn,
    nameAr: names.nameAr,
    regionTag: source.regionTag,
    language: source.language,
    sourceNote: `From sitting ${source.attemptId}, profile version ${source.profileVersion}.`,
    config: structuredClone(source.configSnapshot),
  }
}
