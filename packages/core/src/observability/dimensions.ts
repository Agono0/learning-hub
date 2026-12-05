/**
 * A bounded number of distinct values in a count (spec 22.21, REL-2306).
 *
 * A count may be grouped only by a field whose values are a closed set, and the set states how many
 * values it can hold. A record then grows with days and features, not with people (rule 6): no
 * per-person, per-room or per-card dimension exists, and a feature that needs a per-entity number
 * reads the entity's own rows instead (rule 3).
 *
 * The two cases that came up and were refused are named here, so a later reader does not add them
 * back as an obvious gap (rule 7).
 */

export interface ClosedDimension {
  readonly key: string
  readonly values: readonly string[]
}

/** Every group-by field a count may use, with the closed set it ranges over. */
export const CLOSED_DIMENSIONS: readonly ClosedDimension[] = [
  {
    key: 'reason',
    values: ['quiet-hours', 'cap-reached', 'duplicate', 'no-channel', 'user-paused', 'nothing-due'],
  },
  { key: 'channel', values: ['push', 'email', 'in-app', 'none'] },
  { key: 'platform', values: ['web', 'ios', 'android', 'desktop', 'worker'] },
  { key: 'decision', values: ['delivered', 'suppressed', 'deferred', 'failed'] },
  { key: 'category', values: ['review', 'streak', 'league', 'system'] },
]

/** Field names that are refused as dimensions because their value set grows with people or rooms. */
export const OPEN_DIMENSIONS = [
  'user',
  'user_id',
  'learner',
  'alias',
  'room',
  'room_code',
  'group',
  'group_id',
  'card',
  'card_id',
  'deck_id',
  'course_id',
] as const

/** The two refusals this file names, so they are not re-proposed as gaps (rule 7). */
export const REFUSED_DIMENSION_CASES = [
  {
    asked: 'activity per room',
    why: 'a room code is an open set: one value per room, and rooms are created by people',
    instead: 'read the room’s own rows when someone opens the room',
  },
  {
    asked: 'streaks per learner',
    why: 'a learner id is an open set and a per-person trail is refused by REL-2308',
    instead: 'read the learner’s own streak row',
  },
] as const

export function dimensionIssue(
  field: string,
  dimensions: readonly ClosedDimension[] = CLOSED_DIMENSIONS,
): string | null {
  const lower = field.toLowerCase()
  if ((OPEN_DIMENSIONS as readonly string[]).includes(lower)) {
    return `${field} is an open dimension: its values grow with people or rooms`
  }
  const closed = dimensions.find((dimension) => dimension.key === lower)
  if (!closed) return `${field} is not a stated dimension, so its value set is unknown`
  if (closed.values.length === 0) return `${field} states no values`
  return null
}

/** Rule 5: every dimension in use is closed and small; the first refusal is returned. */
export function groupByIssues(
  fields: readonly string[],
  dimensions: readonly ClosedDimension[] = CLOSED_DIMENSIONS,
): readonly string[] {
  return fields
    .map((field) => dimensionIssue(field, dimensions))
    .filter((issue): issue is string => issue !== null)
}

/** Rule 4: a new dimension states the maximum number of distinct values it can hold. */
export function dimensionCardinalityIssue(
  dimension: ClosedDimension,
  declaredMaximum?: number,
): string | null {
  if (declaredMaximum === undefined) return `${dimension.key} states no maximum`
  if (dimension.values.length > declaredMaximum) {
    return `${dimension.key} holds ${dimension.values.length} values but declares ${declaredMaximum}`
  }
  return null
}
