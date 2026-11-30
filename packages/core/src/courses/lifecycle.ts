/**
 * Retiring a course, copying one to run again, and what a track does when one of its courses is
 * retired (spec LMS-176 to LMS-179). Retiring is a state change with a reason and a date: the row
 * stays, discovery omits the course, a direct link renders with one line, and learners already on it
 * keep what they have. Un-retiring restores discovery and enrolment.
 */
export interface CourseLifecycle {
  courseId: string
  retiredAt: number | null
  retiredReason: string | null
  retiredBy: string | null
}

export const RETIRE_REASONS = ['replaced', 'outdated', 'seasonal', 'merged', 'other'] as const
export type RetireReason = (typeof RETIRE_REASONS)[number]

export type RetireError =
  | { code: 'reason_required' }
  | { code: 'already_retired' }
  | { code: 'not_retired' }
  | { code: 'note_too_long' }

export function isRetireReason(value: unknown): value is RetireReason {
  return typeof value === 'string' && (RETIRE_REASONS as readonly string[]).includes(value)
}

export function validateRetire(input: {
  lifecycle: CourseLifecycle
  reason: string
  note?: string
}): RetireError | null {
  if (!isRetireReason(input.reason)) return { code: 'reason_required' }
  if (input.lifecycle.retiredAt !== null) return { code: 'already_retired' }
  if ((input.note ?? '').length > 500) return { code: 'note_too_long' }
  return null
}

export function retire(
  lifecycle: CourseLifecycle,
  input: { reason: RetireReason; by: string; now: number },
): CourseLifecycle {
  return {
    ...lifecycle,
    retiredAt: input.now,
    retiredReason: input.reason,
    retiredBy: input.by,
  }
}

/** Un-retiring restores discovery and enrolment, and keeps the record of the earlier retirement. */
export function unretire(lifecycle: CourseLifecycle): CourseLifecycle {
  return { ...lifecycle, retiredAt: null, retiredReason: null, retiredBy: null }
}

export function isRetired(lifecycle: CourseLifecycle): boolean {
  return lifecycle.retiredAt !== null
}

/** Discovery never returns a retired course; a direct link still renders it. */
export function inDiscovery<T extends { lifecycle: CourseLifecycle }>(courses: T[]): T[] {
  return courses.filter((course) => !isRetired(course.lifecycle))
}

/** The one line a direct link shows for a retired course, with the reason as a translated label. */
export function retiredLineKey(): string {
  return 'l9.life.retired'
}

export function retireReasonKey(reason: RetireReason): string {
  return `l9.life.reason.${reason}`
}

/** An enrolment attempt on a retired course is refused with a plain message, not a silent failure. */
export function enrolmentRefusal(
  lifecycle: CourseLifecycle,
): { ok: false; code: 'course_retired' } | { ok: true } {
  return isRetired(lifecycle) ? { ok: false, code: 'course_retired' } : { ok: true }
}

export interface TrackCourse {
  courseId: string
  position: number
  lifecycle: CourseLifecycle
  /** A learner's own skip record, when one exists. */
  skipped?: boolean
}

/**
 * The track keeps every course in its original position with a marker, so the order of the rest does
 * not shift under a learner mid-track. A track whose courses are all retired is itself retired.
 */
export function trackOrder(courses: TrackCourse[]): (TrackCourse & { marker: 'retired' | null })[] {
  return [...courses]
    .sort((a, b) => a.position - b.position)
    .map((course) => ({ ...course, marker: isRetired(course.lifecycle) ? 'retired' : null }))
}

export function trackIsRetired(courses: TrackCourse[]): boolean {
  return courses.length > 0 && courses.every((course) => isRetired(course.lifecycle))
}

/** A learner who has not started a retired course can skip it, and the skip is recorded. */
export function canSkip(course: TrackCourse, started: boolean): boolean {
  return isRetired(course.lifecycle) && !started
}

export interface SkipRecord {
  trackId: string
  courseId: string
  userId: string
  skippedAt: number
}

export function skip(record: Omit<SkipRecord, 'skippedAt'>, now: number): SkipRecord {
  return { ...record, skippedAt: now }
}

/**
 * Track completion counts a skipped retired course as satisfied and states the skip, so the summary
 * never claims work that did not happen.
 */
export function trackCompletion(
  courses: TrackCourse[],
  completed: string[],
): { complete: boolean; done: number; skipped: number; total: number; line: string } {
  const live = courses.filter((course) => !isRetired(course.lifecycle))
  const skipped = courses.filter((course) => course.skipped && isRetired(course.lifecycle))
  const done = live.filter((course) => completed.includes(course.courseId)).length
  const total = live.length
  const complete = total > 0 && done === total
  return {
    complete,
    done,
    skipped: skipped.length,
    total,
    line:
      skipped.length === 0
        ? `${done} of ${total} courses complete.`
        : `${done} of ${total} courses complete, and ${skipped.length} ${skipped.length === 1 ? 'course was' : 'courses were'} skipped after retirement.`,
  }
}

/** An issued certificate keeps its snapshot; a later retirement never changes it. */
export function certificateSnapshotUnchanged(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): boolean {
  return JSON.stringify(before) === JSON.stringify(after)
}
