/**
 * Class overview for a teacher (spec 20.04 LMS-050).
 *
 * A teacher sees their cohort at a glance: how many have not started, are
 * behind, on pace or ahead, and which learners need attention. The bands are
 * progress against the cohort's own dates, never a comparison between
 * learners, so there is no ranking column, no sort by grade and no podium.
 * Attention is a short list of named learners each with a reason. A cohort
 * smaller than five hides the bands, because a band of one is a label on a
 * person. A learner who asked to be left out is counted as excluded, and the
 * count says how many. Nothing here is visible to a learner.
 *
 * Pure: the caller reads progress and passes it in.
 */

/** Below this many learners the bands would identify people, so they are hidden. */
export const SMALL_COHORT = 5

export type Band = 'not-started' | 'behind' | 'on-pace' | 'ahead'

export interface LearnerProgress {
  learnerId: string
  /** Lessons finished out of the cohort's total. */
  done: number
  total: number
  /** Lessons that should be done by the cohort's own date. */
  expected: number
  lastActiveAt: number
  /** Marks of the last two graded assessments, newest last. */
  recentMarks?: readonly number[]
  excluded?: boolean
}

export interface Attention {
  learnerId: string
  reason: 'nothing-submitted' | 'two-weeks-idle' | 'failing'
}

export interface Overview {
  /** Null when the cohort is too small to show bands. */
  bands: Record<Band, number> | null
  attention: Attention[]
  openAssignments: number
  excluded: number
  learners: number
  /** The sort offered to the teacher: name or last activity, never a grade. */
  sortableBy: ('name' | 'last-activity')[]
}

const TWO_WEEKS = 14 * 24 * 60 * 60 * 1000
/** A mark under half of the maximum, on the last two assessments, counts as failing. */
const FAILING = 0.5

export function band(learner: LearnerProgress): Band {
  if (learner.done === 0) return 'not-started'
  if (learner.done < learner.expected) return 'behind'
  if (learner.done === learner.expected) return 'on-pace'
  return 'ahead'
}

/** The reason a learner is on the attention list, or null when they are not. */
export function attentionReason(learner: LearnerProgress, now: number): Attention['reason'] | null {
  if (learner.excluded) return null
  if (learner.done === 0) return 'nothing-submitted'
  if (now - learner.lastActiveAt >= TWO_WEEKS) return 'two-weeks-idle'
  const marks = learner.recentMarks ?? []
  if (marks.length === 2 && marks.every((m) => m < FAILING)) return 'failing'
  return null
}

export function overview(input: {
  learners: readonly LearnerProgress[]
  openAssignments: number
  now: number
}): Overview {
  const included = input.learners.filter((l) => !l.excluded)
  const excluded = input.learners.length - included.length
  const attention: Attention[] = []
  for (const learner of included) {
    const reason = attentionReason(learner, input.now)
    if (reason) attention.push({ learnerId: learner.learnerId, reason })
  }
  let bands: Record<Band, number> | null = null
  if (included.length >= SMALL_COHORT) {
    bands = { 'not-started': 0, behind: 0, 'on-pace': 0, ahead: 0 }
    for (const learner of included) bands[band(learner)] += 1
  }
  return {
    bands,
    attention,
    openAssignments: input.openAssignments,
    excluded,
    learners: included.length,
    sortableBy: ['name', 'last-activity'],
  }
}

/** The overview has no score ordering; this is the only ordering it will build. */
export function sortLearners<T extends { name: string; lastActiveAt: number }>(
  learners: readonly T[],
  by: 'name' | 'last-activity',
): T[] {
  const copy = [...learners]
  if (by === 'name') return copy.sort((a, b) => a.name.localeCompare(b.name))
  return copy.sort((a, b) => b.lastActiveAt - a.lastActiveAt)
}
