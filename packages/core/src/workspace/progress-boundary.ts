/**
 * Where administration stops and a member's learning begins (spec 15.104, LPM-001 and LPM-002).
 *
 * An admin answers "how many decks does this workspace hold" and "who has not accepted their invite". They do
 * not answer "is this member keeping up": a study record in an admin's hands is a performance review the
 * member never agreed to. This module holds the line as data, so a surface can be checked against it, and it
 * holds the one shape an aggregate may take.
 */

/** The fields an admin row may carry about a member. Everything else is refused by construction. */
export const ADMIN_MEMBER_FIELDS = [
  'id',
  'displayName',
  'email',
  'role',
  'joinedAtMs',
  'state',
] as const

/** Learning data an admin surface must never return (LPM-001 rule 1). A test asserts each is absent. */
export const FORBIDDEN_LEARNING_FIELDS = [
  'reviews',
  'reviewCount',
  'streak',
  'streakDays',
  'retention',
  'accuracy',
  'cardsReviewed',
  'studyMinutes',
  'lastReviewedAt',
  'deckContents',
] as const

export type AdminMemberField = (typeof ADMIN_MEMBER_FIELDS)[number]

/** The smallest group an aggregate may describe, stated wherever one appears (LPM-002 rule 1). */
export const MIN_AGGREGATE_SIZE = 5

export const TOO_FEW_LABEL = 'Too few to report.'

/**
 * Project a member row for an admin surface. Only whitelisted fields survive, so a new field on the source
 * object cannot leak into an admin response by accident.
 */
export function projectAdminMemberRow(
  member: Record<string, unknown>,
): Partial<Record<AdminMemberField, unknown>> {
  const out: Partial<Record<AdminMemberField, unknown>> = {}
  for (const field of ADMIN_MEMBER_FIELDS) {
    if (field in member) out[field] = member[field]
  }
  return out
}

/** True when a payload carries any learning field, used by the surface test (LPM-001 rule 6). */
export function leaksLearningData(payload: Record<string, unknown>): string[] {
  return FORBIDDEN_LEARNING_FIELDS.filter((f) => f in payload)
}

export type AggregateResult =
  | { ok: true; value: number; groupSize: number; thresholdStated: string }
  | { ok: false; label: string; groupSize: number; thresholdStated: string }

/**
 * One aggregate, computed only above the threshold. A group under it shows the label and no number, because a
 * two-person average names its people by arithmetic (LPM-002 rule 2).
 */
export function aggregate(values: readonly number[]): AggregateResult {
  const thresholdStated = `Shown only for groups of ${MIN_AGGREGATE_SIZE} or more.`
  if (values.length < MIN_AGGREGATE_SIZE) {
    return { ok: false, label: TOO_FEW_LABEL, groupSize: values.length, thresholdStated }
  }
  const sum = values.reduce((a, b) => a + b, 0)
  return {
    ok: true,
    value: Math.round((sum / values.length) * 100) / 100,
    groupSize: values.length,
    thresholdStated,
  }
}

/**
 * A filter that would narrow a group below the threshold reports "too few" rather than the smaller number:
 * successive honest queries are one dishonest one worn thin (LPM-002 rule 3).
 */
export function narrowAggregate(previous: AggregateResult, nextGroupSize: number): AggregateResult {
  if (nextGroupSize < MIN_AGGREGATE_SIZE) {
    return {
      ok: false,
      label: TOO_FEW_LABEL,
      groupSize: nextGroupSize,
      thresholdStated: previous.thresholdStated,
    }
  }
  if (!previous.ok) {
    return {
      ok: false,
      label: TOO_FEW_LABEL,
      groupSize: nextGroupSize,
      thresholdStated: previous.thresholdStated,
    }
  }
  return previous
}

/**
 * The constructive answer for a school or company that wants oversight (LPM-001 rule 4): what the product
 * offers instead of the dashboard it refuses to build.
 */
export const OVERSIGHT_ANSWER =
  'Members can export their own progress and share it with you. The workspace surfaces show counts, never a member’s study record.'
