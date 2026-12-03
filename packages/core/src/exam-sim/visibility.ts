/**
 * ARE-055: when a learner may see their result. Immediate is the default; a profile can hold
 * results until every section finishes or until a set date, so a teacher can run a sitting and
 * release grades together. The check is authorization, not a hidden button: the fetch is refused
 * until the release condition holds, and an early teacher release is recorded (ARE-058).
 */
export type ResultsRelease = 'immediate' | 'on_finish_all' | 'at_date'

export interface ReleaseConfig {
  release: ResultsRelease
  /** Only read for `at_date`. Milliseconds since the epoch, server clock. */
  releaseAt?: number
}

export interface ExamAttemptState {
  finishedAt: number | null
  sectionsFinished: number
  sectionsTotal: number
}

export type ReleaseVerdict =
  | {
      visible: true
      reason: 'immediate' | 'all_sections_finished' | 'release_date_passed' | 'teacher_released'
    }
  | {
      visible: false
      reason: 'pending_sections' | 'pending_date' | 'pending_finish'
      releaseAt?: number
    }

/**
 * Rules 1 and 2: while a result is held, the learner sees a pending state naming the rule, and can
 * review nothing, not even their own answers.
 */
export function releaseVerdict(
  config: ReleaseConfig,
  attempt: ExamAttemptState,
  now: number,
  teacherReleaseAt: number | null = null,
): ReleaseVerdict {
  if (teacherReleaseAt !== null) return { visible: true, reason: 'teacher_released' }
  if (config.release === 'immediate') return { visible: true, reason: 'immediate' }
  if (config.release === 'on_finish_all') {
    if (attempt.finishedAt === null) return { visible: false, reason: 'pending_finish' }
    if (attempt.sectionsFinished < attempt.sectionsTotal)
      return { visible: false, reason: 'pending_sections' }
    return { visible: true, reason: 'all_sections_finished' }
  }
  const releaseAt = config.releaseAt ?? 0
  if (now < releaseAt) return { visible: false, reason: 'pending_date', releaseAt }
  return { visible: true, reason: 'release_date_passed' }
}

/**
 * Rule 3: the refusal is the answer, so a client that ignores the pending state still cannot read
 * the result early. 200 with an empty body would be a UI decision; this is not one.
 */
export function resultFetchStatus(verdict: ReleaseVerdict): {
  status: 200 | 403
  pendingReason: string | null
} {
  return verdict.visible
    ? { status: 200, pendingReason: null }
    : { status: 403, pendingReason: verdict.reason }
}

/** Rule 4: a teacher release is an act with an author and a server timestamp. */
export function teacherRelease(
  attemptId: string,
  teacherId: string,
  now: number,
): { attemptId: string; kind: 'teacher_release'; actor: string; at: number } {
  return { attemptId, kind: 'teacher_release', actor: teacherId, at: now }
}
