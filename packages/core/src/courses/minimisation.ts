/**
 * What a course never keeps about a learner (spec LMS-206). Pure rules and one guard: the list the
 * course page states, and the field names that must never appear on a completion record, a learner
 * record or anything a teacher reads.
 *
 * The list is short on purpose and stated on the course page, not behind a policy link. A lesson view
 * is a completion event, not a session recording: there is no time-on-page, no scroll depth, no
 * clickstream, no device or location data, and no stored prediction of a learner's ability.
 */

/**
 * The keys the list is stated with. A union rather than `string` on purpose (#5492): the section
 * that paints them names each one in a literal `t('...')` call, which is the only shape the surface
 * derivation can read, so a seventh promise fails to typecheck in the component until it is named
 * there as well - instead of reaching the page as a raw key because no manifest could carry it.
 */
export type MinimisationKey =
  | 'l9.keep.noTiming'
  | 'l9.keep.noClicks'
  | 'l9.keep.noDevice'
  | 'l9.keep.noPrediction'
  | 'l9.keep.noComparison'
  | 'l9.keep.teacherSees'

/** One line of the list, as the course page states it. */
export interface MinimisationLine {
  /** The message key; the catalog carries both languages as sentences, never a table. */
  key: MinimisationKey
}

/**
 * The list, in the order a learner reads it. Each line is a sentence in the catalog, so the section
 * mirrors in Arabic without a table.
 */
export const MINIMISATION_LINES: readonly MinimisationLine[] = [
  { key: 'l9.keep.noTiming' },
  { key: 'l9.keep.noClicks' },
  { key: 'l9.keep.noDevice' },
  { key: 'l9.keep.noPrediction' },
  { key: 'l9.keep.noComparison' },
  { key: 'l9.keep.teacherSees' },
] as const

/**
 * Field names that would record what the list promises not to. The check is by name on the record
 * shapes the app writes, so a new field that starts tracking a learner fails a test instead of
 * shipping quietly.
 */
export const TRACKING_FIELD_NAMES = [
  'timeOnPage',
  'time_on_page',
  'dwellMs',
  'dwell_ms',
  'readingTime',
  'reading_time',
  'scrollDepth',
  'scroll_depth',
  'clickstream',
  'clickStream',
  'clicks',
  'mouseMoves',
  'mouse_moves',
  'keystrokes',
  'fingerprint',
  'deviceFingerprint',
  'device_fingerprint',
  'ipAddress',
  'ip_address',
  'ipHistory',
  'ip_history',
  'location',
  'geolocation',
  'latitude',
  'longitude',
  'predictedAbility',
  'predicted_ability',
  'predictedGrade',
  'predicted_grade',
  'abilityPrediction',
  'peerComparison',
  'peer_comparison',
  'rankAmongPeers',
] as const

/** True when a record carries a field the list says the course does not keep. */
export function carriesTracking(value: Record<string, unknown>): boolean {
  return Object.keys(value).some((key) => (TRACKING_FIELD_NAMES as readonly string[]).includes(key))
}

/** The first tracking field found on a record, for a test or a diagnostic to name. */
export function trackingFieldOf(value: Record<string, unknown>): string | null {
  return (
    Object.keys(value).find((key) => (TRACKING_FIELD_NAMES as readonly string[]).includes(key)) ??
    null
  )
}

/** The list as plain sentences, for the server response and for a test that reads it whole. */
export function minimisationLines(): MinimisationLine[] {
  return [...MINIMISATION_LINES]
}
