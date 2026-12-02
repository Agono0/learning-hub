/**
 * Duplicate rows that should not exist (spec 22.9, REL-1003).
 *
 * The uniqueness the app relies on is checked in the data as well as in the schema: one accepted
 * answer per question, one certificate per learner per course, one active enrolment per learner per
 * course, one owner per guild (rule 1). Each check groups by the key and reports groups with more than
 * one row (rule 2). A duplicate certificate is an S2 and is listed first, because two certificates for
 * one completion is a claim problem (rule 3). A set a constraint already prevents is still checked,
 * because the check proves the constraint is really in place (rule 4), and the report states whether
 * the constraint exists next to the finding (rule 5). The report carries the earliest and latest row
 * time in each group, so the age of the problem is known (rule 8).
 */

export interface DuplicateSet {
  readonly key: string
  readonly columns: readonly string[]
  readonly constraint: string
  readonly alwaysS2: boolean
}

export const DUPLICATE_SETS: readonly DuplicateSet[] = [
  {
    key: 'accepted-answer-per-question',
    columns: ['question_id', 'accepted'],
    constraint: 'ux_accepted_answer',
    alwaysS2: false,
  },
  {
    key: 'certificate-per-learner-course',
    columns: ['learner_id', 'course_id'],
    constraint: 'ux_certificate_learner_course',
    alwaysS2: true,
  },
  {
    key: 'active-enrolment-per-learner-course',
    columns: ['learner_id', 'course_id'],
    constraint: 'ux_active_enrolment',
    alwaysS2: false,
  },
  { key: 'owner-per-guild', columns: ['guild_id'], constraint: 'ux_guild_owner', alwaysS2: false },
]

export interface DuplicateGroup {
  readonly key: string
  readonly groupValue: string
  readonly count: number
  readonly earliestAt: string
  readonly latestAt: string
}

export interface DuplicateFinding extends DuplicateGroup {
  readonly severity: 'S2' | 'ticket'
  /** Rule 5: whether the constraint that should prevent this exists on the live database. */
  readonly constraintPresent: boolean
}

export function duplicateFindings(
  groups: readonly DuplicateGroup[],
  input: {
    readonly constraintsPresent: readonly string[]
    readonly sets?: readonly DuplicateSet[]
  },
): readonly DuplicateFinding[] {
  const sets = input.sets ?? DUPLICATE_SETS
  const findings = groups.flatMap((group) => {
    const set = sets.find((entry) => entry.key === group.key)
    if (!set || group.count <= 1) return []
    return [
      {
        ...group,
        severity: set.alwaysS2 ? ('S2' as const) : ('ticket' as const),
        constraintPresent: input.constraintsPresent.includes(set.constraint),
      },
    ]
  })
  return [...findings].sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'S2' ? -1 : 1
    return b.count - a.count || a.groupValue.localeCompare(b.groupValue)
  })
}

/** Rule 7: a unique index in the schema with no check here is a gap, not a detail. */
export function uncheckedUniqueIndexes(
  uniqueIndexes: readonly string[],
  sets: readonly DuplicateSet[] = DUPLICATE_SETS,
): readonly string[] {
  const checked = new Set(sets.map((set) => set.constraint))
  return uniqueIndexes.filter((index) => !checked.has(index))
}
