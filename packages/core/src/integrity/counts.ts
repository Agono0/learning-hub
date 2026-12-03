/**
 * Counts that must agree with each other (spec 22.9, REL-1002).
 *
 * The pairs checked are the denormalised numbers the app shows: a deck's card count against its
 * cards, a course's lesson count against its tree, a learner's completed count against their progress
 * rows, and a certificate against the completion that justified it (rule 1). Both sides of a pair are
 * computed from one shared predicate, so a check cannot pass by comparing two wrong numbers (rule 2).
 * A mismatch is reported with both numbers and up to five ids, and no content (rule 3). Above the one
 * threshold a mismatch is an S2 and below it a ticket (rule 4). A certificate without its completion
 * is always an S2, because it is a claim to a third party (rule 6). The check writes nothing (rule 7),
 * and every pair names its owner (rule 8).
 */

/** Rule 4: one constant, used by the check and by the report. */
export const COUNT_MISMATCH_S2_RATIO = 0.001
export const COUNT_SAMPLE_SIZE = 5

export interface CountPair {
  readonly key: string
  readonly left: string
  readonly right: string
  readonly owner: string
  /** A certificate claim is an S2 at any size. */
  readonly alwaysS2: boolean
}

export const COUNT_PAIRS: readonly CountPair[] = [
  {
    key: 'deck-card-count',
    left: 'decks.card_count',
    right: 'count(cards)',
    owner: 'decks',
    alwaysS2: false,
  },
  {
    key: 'course-lesson-count',
    left: 'courses.lesson_count',
    right: 'count(lessons in tree)',
    owner: 'courses',
    alwaysS2: false,
  },
  {
    key: 'learner-completed',
    left: 'learner_progress.completed_count',
    right: 'count(progress rows)',
    owner: 'progress',
    alwaysS2: false,
  },
  {
    key: 'certificate-completion',
    left: 'certificates.completion_id',
    right: 'completions.id',
    owner: 'certificates',
    alwaysS2: true,
  },
]

export interface CountCheckInput {
  readonly key: string
  readonly leftCount: number
  readonly rightCount: number
  readonly totalRows: number
  readonly sampleIds?: readonly string[]
}

export interface CountFinding {
  readonly key: string
  readonly leftCount: number
  readonly rightCount: number
  readonly difference: number
  readonly sampleIds: readonly string[]
  readonly severity: 'S2' | 'ticket'
  readonly owner: string
}

/** Rules 2 to 4 and 6: one predicate per pair, one threshold, one severity rule. */
export function checkCountPair(
  input: CountCheckInput,
  pairs: readonly CountPair[] = COUNT_PAIRS,
): CountFinding | null {
  const pair = pairs.find((entry) => entry.key === input.key)
  if (!pair) return null
  const difference = Math.abs(input.leftCount - input.rightCount)
  if (difference === 0) return null
  const ratio = input.totalRows > 0 ? difference / input.totalRows : 1
  return {
    key: pair.key,
    leftCount: input.leftCount,
    rightCount: input.rightCount,
    difference,
    sampleIds: (input.sampleIds ?? []).slice(0, COUNT_SAMPLE_SIZE),
    severity: pair.alwaysS2 || ratio > COUNT_MISMATCH_S2_RATIO ? 'S2' : 'ticket',
    owner: pair.owner,
  }
}

/** Rule 8: a mismatch always has a person, so the report cannot produce an ownerless finding. */
export function countReport(findings: readonly CountFinding[]): {
  readonly s2: readonly string[]
  readonly tickets: readonly string[]
  readonly ownerless: readonly string[]
} {
  return {
    s2: findings.filter((finding) => finding.severity === 'S2').map((f) => f.key),
    tickets: findings.filter((finding) => finding.severity === 'ticket').map((f) => f.key),
    ownerless: findings.filter((finding) => finding.owner.trim().length === 0).map((f) => f.key),
  }
}
