/**
 * Course to course prerequisites (spec LMS-208, LMS-209). Pure logic: no I/O, no clock.
 * A prerequisite is a required course id plus a condition, `completed` or `passed`.
 * Cycle checks, learner state per prerequisite, the pre-save impact count and the
 * delete guard live here so the editor and the enrolment gate read one source.
 */

export const PREREQUISITE_CONDITIONS = ['completed', 'passed'] as const
export type PrerequisiteCondition = (typeof PREREQUISITE_CONDITIONS)[number]

export interface CoursePrerequisite {
  courseId: string
  requiresCourseId: string
  condition: PrerequisiteCondition
}

export type PrerequisiteError =
  | { code: 'bad_condition'; condition: string }
  | { code: 'self'; courseId: string }
  | { code: 'cycle'; path: string[] }
  | { code: 'duplicate'; courseId: string; requiresCourseId: string }

export function isPrerequisiteCondition(value: string): value is PrerequisiteCondition {
  return (PREREQUISITE_CONDITIONS as readonly string[]).includes(value)
}

/** Finds a path from `from` to `to` following required-course edges, or null. */
function findPath(edges: CoursePrerequisite[], from: string, to: string): string[] | null {
  const next = new Map<string, string[]>()
  for (const e of edges) {
    const list = next.get(e.courseId) ?? []
    list.push(e.requiresCourseId)
    next.set(e.courseId, list)
  }
  const seen = new Set<string>()
  const walk = (node: string, trail: string[]): string[] | null => {
    if (node === to) return [...trail, node]
    if (seen.has(node)) return null
    seen.add(node)
    for (const n of next.get(node) ?? []) {
      const hit = walk(n, [...trail, node])
      if (hit) return hit
    }
    return null
  }
  return walk(from, [])
}

/**
 * Validates adding one prerequisite to an existing set. A cycle error carries the path so the
 * editor can show it: adding A requires B when B already reaches A gives [A, B, ..., A].
 */
export function validateNewPrerequisite(
  existing: CoursePrerequisite[],
  candidate: { courseId: string; requiresCourseId: string; condition: string },
): PrerequisiteError | null {
  if (!isPrerequisiteCondition(candidate.condition)) {
    return { code: 'bad_condition', condition: candidate.condition }
  }
  if (candidate.courseId === candidate.requiresCourseId) {
    return { code: 'self', courseId: candidate.courseId }
  }
  if (
    existing.some(
      (e) => e.courseId === candidate.courseId && e.requiresCourseId === candidate.requiresCourseId,
    )
  ) {
    return {
      code: 'duplicate',
      courseId: candidate.courseId,
      requiresCourseId: candidate.requiresCourseId,
    }
  }
  const back = findPath(existing, candidate.requiresCourseId, candidate.courseId)
  if (back) return { code: 'cycle', path: [candidate.courseId, ...back] }
  return null
}

/** One learner's stored record for a course. Read from completion records, not a cached flag. */
export interface LearnerCourseRecord {
  completed: boolean
  passed: boolean
  /** True when a retirement skip record (LMS-178) covers this course for the learner. */
  skipped?: boolean
}

export type PrerequisiteState = 'met' | 'missing' | 'skipped_retired' | 'unavailable'

export interface PrerequisiteStatus {
  requiresCourseId: string
  condition: PrerequisiteCondition
  state: PrerequisiteState
}

export interface CourseFacts {
  retired: boolean
  /** False when the learner cannot enrol in the required course. */
  enrollable: boolean
}

/** Learner state per prerequisite of one course, so the page can say what is missing. */
export function prerequisiteStatuses(
  courseId: string,
  prerequisites: CoursePrerequisite[],
  records: Record<string, LearnerCourseRecord | undefined>,
  facts: Record<string, CourseFacts | undefined>,
): PrerequisiteStatus[] {
  return prerequisites
    .filter((p) => p.courseId === courseId)
    .map((p) => {
      const rec = records[p.requiresCourseId]
      const fact = facts[p.requiresCourseId]
      const met = rec ? (p.condition === 'passed' ? rec.passed : rec.completed) : false
      let state: PrerequisiteState
      if (met) state = 'met'
      else if (fact?.retired && rec?.skipped) state = 'skipped_retired'
      else if (fact && !fact.retired && !fact.enrollable) state = 'unavailable'
      else state = 'missing'
      return { requiresCourseId: p.requiresCourseId, condition: p.condition, state }
    })
}

export type OpenDecision =
  | { open: true }
  | { open: false; missing: { requiresCourseId: string; condition: PrerequisiteCondition }[] }

/** A course opens when every prerequisite is met or covered by a retirement skip. */
export function canOpenCourse(statuses: PrerequisiteStatus[]): OpenDecision {
  const missing = statuses
    .filter((s) => s.state !== 'met' && s.state !== 'skipped_retired')
    .map((s) => ({ requiresCourseId: s.requiresCourseId, condition: s.condition }))
  return missing.length === 0 ? { open: true } : { open: false, missing }
}

/** Refusal text that names each missing course, never a generic lock. */
export function refusalMessage(
  missing: { requiresCourseId: string; condition: PrerequisiteCondition }[],
  titleOf: (courseId: string) => string,
): string {
  return missing
    .map((m) =>
      m.condition === 'passed'
        ? `Pass "${titleOf(m.requiresCourseId)}" first.`
        : `Complete "${titleOf(m.requiresCourseId)}" first.`,
    )
    .join(' ')
}

export interface EnrolledLearner {
  userId: string
  record: LearnerCourseRecord | undefined
}

export interface ConditionChangeImpact {
  /** Learners who met the old condition and fail the new one. They keep access as exceptions. */
  keepAsException: string[]
  /** Learners who already failed the old condition. They are not affected. */
  alreadyBlocked: string[]
  /** Learners who would lose access, which is 0 by rule when exceptions are recorded. */
  willLose: number
}

function meets(c: PrerequisiteCondition, r: LearnerCourseRecord | undefined): boolean {
  if (!r) return false
  return c === 'passed' ? r.passed : r.completed
}

/**
 * Pre-save count for raising or lowering a condition (LMS-209). Learners who met the old
 * condition and fail the new one keep access through a recorded exception.
 */
export function conditionChangeImpact(
  from: PrerequisiteCondition,
  to: PrerequisiteCondition,
  learners: EnrolledLearner[],
): ConditionChangeImpact {
  const keepAsException: string[] = []
  const alreadyBlocked: string[] = []
  for (const l of learners) {
    const before = meets(from, l.record)
    const after = meets(to, l.record)
    if (before && !after) keepAsException.push(l.userId)
    else if (!before && !after) alreadyBlocked.push(l.userId)
  }
  return { keepAsException, alreadyBlocked, willLose: 0 }
}

/** Courses that require `courseId`, for the delete guard. */
export function dependentCourses(courseId: string, prerequisites: CoursePrerequisite[]): string[] {
  return [
    ...new Set(prerequisites.filter((p) => p.requiresCourseId === courseId).map((p) => p.courseId)),
  ].sort()
}

export type DeleteDecision = { allowed: true } | { allowed: false; dependents: string[] }

export function canDeleteCourse(
  courseId: string,
  prerequisites: CoursePrerequisite[],
): DeleteDecision {
  const dependents = dependentCourses(courseId, prerequisites)
  return dependents.length === 0 ? { allowed: true } : { allowed: false, dependents }
}
