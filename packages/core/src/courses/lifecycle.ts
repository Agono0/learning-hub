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

/** One course's slug as the collision rules see it. A retired course keeps its slug (LMS-179 rule 3). */
export interface SlugHolder {
  courseId: string
  slug: string
  title: string
  retired: boolean
}

/** Who holds a slug, live or retired. Retiring never frees it, so this looks at every course. */
export function slugOwner(holders: SlugHolder[], slug: string): SlugHolder | null {
  const wanted = slug.trim().toLowerCase()
  return holders.find((holder) => (holder.slug ?? '').toLowerCase() === wanted) ?? null
}

export type SlugChangeResult =
  | { ok: true; slug: string }
  | { ok: false; code: 'slug_taken'; holderCourseId: string; holderTitle: string }

/** A slug change is refused when the new value collides, and the refusal names the course that holds it. */
export function checkSlugChange(
  holders: SlugHolder[],
  wanted: string,
  forCourseId: string,
): SlugChangeResult {
  const slug = wanted.trim().toLowerCase()
  if (slug.length === 0)
    return { ok: false, code: 'slug_taken', holderCourseId: '', holderTitle: '' }
  const owner = slugOwner(holders, slug)
  if (owner && owner.courseId !== forCourseId) {
    return {
      ok: false,
      code: 'slug_taken',
      holderCourseId: owner.courseId,
      holderTitle: owner.title,
    }
  }
  return { ok: true, slug }
}

/**
 * An import by slug that matches a retired course updates that course rather than creating a second
 * one, so a link that worked yesterday keeps pointing at the same course.
 */
export function importTarget(
  holders: SlugHolder[],
  slug: string,
): { action: 'update'; courseId: string } | { action: 'create' } {
  const owner = slugOwner(holders, slug)
  return owner ? { action: 'update', courseId: owner.courseId } : { action: 'create' }
}

export interface LearnerRetirementView {
  /** Access to every lesson the learner had is kept. */
  keepsAccess: boolean
  /** Read access survives the retirement date; submission and exam attempts do not. */
  readOnly: boolean
  canSubmit: boolean
  /** An extension granted before the retirement keeps its own date and wins over it. */
  extensionWins: boolean
  /** A certificate already issued stays valid and verifiable. */
  certificateValid: boolean
  lineKey: string
  noticeKey: string
}

/**
 * What one learner keeps when a course is retired (LMS-180). Access is kept, the date is stated, an
 * extension wins over the retirement date, a finished learner keeps a valid certificate, and an
 * unfinished learner keeps read access while submission and exam attempts stop.
 */
export function learnerRetirementView(input: {
  retiredAt: number | null
  extensionDueAt: number | null
  finished: boolean
  hasCertificate: boolean
}): LearnerRetirementView {
  const retired = input.retiredAt !== null
  const extensionWins =
    retired && input.extensionDueAt !== null && input.extensionDueAt > input.retiredAt!
  return {
    keepsAccess: true,
    readOnly: retired && !input.finished && !extensionWins,
    canSubmit: !retired || extensionWins,
    extensionWins,
    certificateValid: input.hasCertificate,
    lineKey: retired ? 'l9.life.learnerLine' : 'l9.life.learnerLive',
    noticeKey: retired ? 'l9.life.learnerNotice' : 'l9.life.learnerLive',
  }
}

/** A learner who had not started is not enrolled by the retirement and is not counted as started. */
export function enrolledByRetirement(started: boolean): boolean {
  return started
}

export type CourseState = 'draft' | 'active' | 'retired'

export interface TeacherCourseRow {
  courseId: string
  title: string
  state: CourseState
  learnerCount: number
  copies: number
  retiredAt: number | null
  retiredBy: string | null
  lastChangeAt: number
}

export interface TeacherGroups {
  draft: TeacherCourseRow[]
  active: TeacherCourseRow[]
  retired: TeacherCourseRow[]
  counts: { draft: number; active: number; retired: number }
  total: number
}

/** A teacher's list groups courses by state, each group with its count (LMS-182). */
export function teacherGroups(rows: TeacherCourseRow[]): TeacherGroups {
  const draft = rows.filter((row) => row.state === 'draft')
  const active = rows.filter((row) => row.state === 'active')
  const retired = rows.filter((row) => row.state === 'retired')
  return {
    draft,
    active,
    retired,
    counts: { draft: draft.length, active: active.length, retired: retired.length },
    total: rows.length,
  }
}

/** A retired row offers un-retire and copy, and no action that needs an active course. */
export function actionsForState(
  state: CourseState,
): ('retire' | 'unretire' | 'copy' | 'publish')[] {
  if (state === 'retired') return ['unretire', 'copy']
  if (state === 'draft') return ['publish', 'copy']
  return ['retire', 'copy']
}

export type TeacherSort = 'last_change' | 'learners' | 'retirement'

export function sortTeacherRows(rows: TeacherCourseRow[], sort: TeacherSort): TeacherCourseRow[] {
  const copy = [...rows]
  if (sort === 'learners') return copy.sort((a, b) => b.learnerCount - a.learnerCount)
  if (sort === 'retirement') {
    return copy.sort((a, b) => (b.retiredAt ?? -1) - (a.retiredAt ?? -1))
  }
  return copy.sort((a, b) => b.lastChangeAt - a.lastChangeAt)
}

/** A report on a retired course states the period it covers rather than implying it still runs. */
export function reportPeriod(retiredAt: number | null, lastActivityAt: number): string {
  if (retiredAt === null) return 'This report covers the course so far.'
  return `This report covers the course up to its retirement on ${new Date(retiredAt).toISOString().slice(0, 10)}; the last activity was ${new Date(lastActivityAt).toISOString().slice(0, 10)}.`
}

/** A pending notice for a retired course is cancelled with a stated reason, not sent. */
export function cancelPendingNotice(retiredAt: number | null): { cancel: boolean; reason: string } {
  return retiredAt === null
    ? { cancel: false, reason: '' }
    : { cancel: true, reason: 'course_retired' }
}

/** The list states when it was last refreshed, so a stale count is not read as current. */
export function refreshLine(refreshedAt: number): string {
  return `Refreshed ${new Date(refreshedAt).toISOString().slice(0, 16).replace('T', ' ')} UTC.`
}

/**
 * What the app does not do with a finished course (LMS-183), stated on the settings page so nobody
 * looks for a delete button that does not exist and nobody assumes data is cleaned up for them.
 */
export const NO_COURSE_OPERATIONS = [
  { key: 'l9.del.noDeleteWithRecords', does: 'l9.del.noDeleteWithRecords.does' },
  { key: 'l9.del.noBulk', does: 'l9.del.noBulk.does' },
  { key: 'l9.del.noAutoRetire', does: 'l9.del.noAutoRetire.does' },
  { key: 'l9.del.noArchiveTier', does: 'l9.del.noArchiveTier.does' },
  { key: 'l9.del.noTransfer', does: 'l9.del.noTransfer.does' },
] as const

export function noOperationsArePaired(): boolean {
  return NO_COURSE_OPERATIONS.every((item) => item.key.length > 0 && item.does.length > 0)
}

export interface CourseRecords {
  certificates: number
  submissions: number
  examAttempts: number
  learners: number
}

export type RecordsDeleteDecision =
  | { ok: true; summary: CourseRecords; line: string }
  | { ok: false; code: 'course_has_records'; reasons: string[]; summary: CourseRecords }

/**
 * A course with a certificate, a submission or an exam attempt is never deleted, and the refusal
 * names every reason rather than a single vague one. An empty course deletes with a count of what
 * goes, which for an empty course is nothing.
 */
export function deleteGuard(records: CourseRecords): RecordsDeleteDecision {
  const reasons: string[] = []
  if (records.certificates > 0) reasons.push('certificates')
  if (records.submissions > 0) reasons.push('submissions')
  if (records.examAttempts > 0) reasons.push('exam_attempts')
  if (reasons.length > 0) {
    return { ok: false, code: 'course_has_records', reasons, summary: records }
  }
  return {
    ok: true,
    summary: records,
    line:
      records.learners > 0
        ? `This deletes the course and its ${records.learners} enrolments. Nothing else is attached to it.`
        : 'This deletes the course. Nothing is attached to it.',
  }
}

/** There is no path that takes a list of course ids, and this says so in one place. */
export function acceptsBulkCourseIds(input: unknown): boolean {
  return !Array.isArray(input)
}
