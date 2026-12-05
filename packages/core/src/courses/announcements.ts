/**
 * Course announcements (spec LMS-192, LMS-193, LMS-195). Pure rules: who may post, the title and
 * body bounds, the recipient count from current enrolments, and the generated change notice.
 * An announcement is not a conversation: it has no reply, no reaction and one link to the
 * course discussion.
 */

export const ANNOUNCEMENT_TITLE_MAX = 200
export const ANNOUNCEMENT_BODY_MAX = 500

export type CourseRole = 'teacher' | 'co_teacher' | 'learner'

export interface CourseMember {
  userId: string
  role: CourseRole
  /** Co-teachers whose role excludes publishing cannot post. */
  canPublish?: boolean
  enrolled: boolean
  withdrawn: boolean
}

export type AnnouncementError =
  | { code: 'not_allowed' }
  | { code: 'title_required' }
  | { code: 'title_too_long'; max: number }
  | { code: 'body_too_long'; max: number }
  | { code: 'no_recipients'; count: 0 }

export function mayPostAnnouncement(member: CourseMember | undefined): boolean {
  if (!member) return false
  if (member.role === 'teacher') return true
  return member.role === 'co_teacher' && member.canPublish !== false
}

/** Recipients are counted from current enrolments. A withdrawn learner is never counted. */
export function recipientIds(members: CourseMember[]): string[] {
  return members
    .filter((m) => m.role === 'learner' && m.enrolled && !m.withdrawn)
    .map((m) => m.userId)
}

export function validateAnnouncement(
  input: { title: string; body: string },
  author: CourseMember | undefined,
  members: CourseMember[],
): { ok: true; recipients: string[] } | { ok: false; error: AnnouncementError } {
  if (!mayPostAnnouncement(author)) return { ok: false, error: { code: 'not_allowed' } }
  const title = input.title.trim()
  if (title.length === 0) return { ok: false, error: { code: 'title_required' } }
  if ([...title].length > ANNOUNCEMENT_TITLE_MAX) {
    return { ok: false, error: { code: 'title_too_long', max: ANNOUNCEMENT_TITLE_MAX } }
  }
  if ([...input.body].length > ANNOUNCEMENT_BODY_MAX) {
    return { ok: false, error: { code: 'body_too_long', max: ANNOUNCEMENT_BODY_MAX } }
  }
  const recipients = recipientIds(members)
  if (recipients.length === 0) return { ok: false, error: { code: 'no_recipients', count: 0 } }
  return { ok: true, recipients }
}

/** What a rendered announcement offers: no reply, no reaction, one discussion link. */
export function announcementControls(courseId: string): {
  canReply: false
  canReact: false
  discussionLink: string
} {
  return { canReply: false, canReact: false, discussionLink: `/courses/${courseId}/discussion` }
}

export type CourseChangeKind = 'unpublish' | 'archive' | 'material_change'

export interface CourseChangeRecord {
  kind: CourseChangeKind
  courseTitle: string
  /** What changed, taken from the change record, for example "lesson 4 was replaced". */
  summary: string
  /** What the learner loses and what stays, in plain words. */
  loses: string
  stays: string
  /** When the change applies, as an ISO date. */
  effectiveOn: string
  enrolledCount: number
}

const TITLE_PATTERN: Record<CourseChangeKind, string> = {
  unpublish: 'Course unpublished',
  archive: 'Course archived',
  material_change: 'Course content changed',
}

/**
 * Builds the notice from the change record, never from teacher text. A change that affects no
 * enrolled learner makes no announcement. A teacher may add one sentence after the generated part.
 */
export function changeNotice(
  change: CourseChangeRecord,
  teacherSentence?: string,
): { title: string; body: string } | null {
  if (change.enrolledCount === 0) return null
  const generated = `${change.courseTitle}: ${change.summary}. You lose: ${change.loses}. Stays: ${change.stays}. From ${change.effectiveOn}.`
  const extra = teacherSentence?.trim()
  const body = extra ? `${generated} ${extra.split(/(?<=[.!?])\s/)[0]}` : generated
  return { title: TITLE_PATTERN[change.kind], body }
}

/** An announcement cannot be edited after posting; a correction is a second announcement. */
export function canEditAnnouncement(): false {
  return false
}
