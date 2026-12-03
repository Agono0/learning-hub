/**
 * Duplicate rows that should not exist (spec 22.9 REL-1003).
 *
 * The app relies on a few uniqueness rules: one certificate per course, one enrolment per learner
 * per course, one leader per guild. The schema enforces some of them and not others, and a
 * constraint is only worth what the live database actually has, so this module checks the data as
 * well as the index. Two questions, both answered for every set:
 *
 * 1. Are there rows that break the rule? Each check groups by the key and reports the groups with
 *    more than one row, with the key, the count and the age of the group.
 * 2. Is the constraint that should make that impossible actually there? A duplicate next to a
 *    missing index is a schema problem, not a data problem, and the report says which it is.
 *
 * This is the pure half: the sets, their order and their severity. The reads live in
 * `packages/db/src/repos/duplicates.ts`.
 *
 * A duplicate certificate is listed first and carries S2, because a certificate is a claim to a
 * third party and two of them for one course is a claim problem before it is a data problem.
 */

/** The most groups one check reports, so a run stays a step rather than a sweep (REL-1004 rule 2). */
export const DUPLICATE_LIMIT = 200

export type DuplicateSetId =
  | 'certificate-per-course'
  | 'certificate-code'
  | 'enrolment-per-learner'
  | 'guild-leader'

/** How bad a duplicate is: S2 for a claim to a third party, a ticket for everything else. */
export type DuplicateSeverity = 'S2' | 'ticket'

export interface DuplicateSetDefinition {
  readonly id: DuplicateSetId
  /** The uniqueness rule, in the reader's words. */
  readonly rule: string
  /** What one finding's key names, for the person reading the report. */
  readonly keyLabel: string
  /** The unique index that should prevent it, or null when nothing enforces the rule. */
  readonly constraint: string | null
  readonly severity: DuplicateSeverity
  /** The table the group query reads. */
  readonly table: string
}

/**
 * The checked sets, in report order: a duplicate certificate first (rule 3), then the rest.
 *
 * Each `constraint` is the index name as it exists in the schema and, after migrations, in the
 * live database. `constraintPresent` in a finding says whether the live database has it.
 */
export const DUPLICATE_SETS: readonly DuplicateSetDefinition[] = [
  {
    id: 'certificate-per-course',
    rule: 'one certificate per course',
    keyLabel: 'course',
    constraint: 'certificates_course_idx',
    severity: 'S2',
    table: 'certificates',
  },
  {
    id: 'certificate-code',
    rule: 'one certificate per code',
    keyLabel: 'code',
    constraint: 'certificates_code_idx',
    severity: 'S2',
    table: 'certificates',
  },
  {
    id: 'enrolment-per-learner',
    rule: 'one enrolment per learner per course',
    keyLabel: 'course and learner',
    constraint: 'enrollments_course_user_idx',
    severity: 'ticket',
    table: 'enrollments',
  },
  {
    id: 'guild-leader',
    rule: 'one leader per guild',
    keyLabel: 'guild',
    constraint: null,
    severity: 'ticket',
    table: 'guild_members',
  },
]

/**
 * The sets REL-1003 names that this schema cannot check, with the reason, so a reader does not go
 * looking for a query that was never written.
 *
 * "One accepted answer per question" has no table here: a question lives inside a bank item's
 * exercise document and its answer is part of that document, so there is no row that could be
 * duplicated. If a per-question answer table arrives, it gets a check and leaves this list.
 */
export const UNCHECKED_DUPLICATE_SETS: readonly { readonly id: string; readonly reason: string }[] = [
  {
    id: 'accepted-answer-per-question',
    reason:
      'no table holds a per-question answer: an item keeps its answer inside its exercise document',
  },
]

export function duplicateSetDefinition(id: DuplicateSetId): DuplicateSetDefinition {
  const found = DUPLICATE_SETS.find((set) => set.id === id)
  if (!found) throw new Error(`unknown duplicate set: ${id}`)
  return found
}

/** One key with more than one row behind it. */
export interface DuplicateGroup {
  /** The key the rows share, as the reader names it: a course id, a course and learner, a guild id. */
  readonly key: string
  /** How many rows carry that key. Always at least two. */
  readonly count: number
  /** The earliest and latest row time in the group, so the age of the problem is known (rule 8). */
  readonly earliestAt: string | null
  readonly latestAt: string | null
}

export interface DuplicateFinding {
  readonly id: DuplicateSetId
  readonly severity: DuplicateSeverity
  readonly keyLabel: string
  /** The index that should prevent it, or null when the rule has no constraint at all. */
  readonly constraint: string | null
  /** Whether the live database actually has that index (rule 5). */
  readonly constraintPresent: boolean
  /** Groups with more than one row, up to {@link DUPLICATE_LIMIT}. */
  readonly groups: readonly DuplicateGroup[]
  /** Rows that should not be there: every row in a group beyond its first. */
  readonly duplicates: number
  /** True when the read hit the limit, so the count is a floor rather than a total. */
  readonly reachedLimit: boolean
}

export interface DuplicateReport {
  readonly findings: readonly DuplicateFinding[]
  /** Sets the spec names that this schema cannot check, with the reason. */
  readonly unchecked: readonly { readonly id: string; readonly reason: string }[]
}

export const EMPTY_DUPLICATE_REPORT: DuplicateReport = {
  findings: [],
  unchecked: UNCHECKED_DUPLICATE_SETS,
}

/** True when a finding is the S2 kind that must be read first. */
export function isIncident(finding: DuplicateFinding): boolean {
  return finding.severity === 'S2' && finding.groups.length > 0
}
