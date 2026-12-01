/**
 * Moderating a course discussion (spec 20.09 LMS-103).
 *
 * A teacher moderates their own course discussion. A removal leaves a
 * placeholder with a reason code: off topic, harassment, sharing answers to a
 * graded quiz, personal data, or other. Removing an accepted answer unaccepts it
 * and the question goes back to unanswered. The author is told the reason code
 * and may appeal once within fourteen days to the course publisher. A teacher
 * cannot remove an item in a course they do not teach, and the server checks it.
 * Every removal is recorded with the actor, the item, the reason and the time,
 * and the record holds no content. Sharing answers to a live graded quiz also
 * locks the same text in that course for seven days. A learner can report an
 * item to the course's teachers, not to the app's moderators.
 *
 * Pure: the caller stores removals and reports.
 */

export const REASONS = [
  'off-topic',
  'harassment',
  'quiz-answers',
  'personal-data',
  'other',
] as const
export type Reason = (typeof REASONS)[number]

export const APPEAL_WINDOW_MS = 14 * 24 * 60 * 60 * 1000
export const REPOST_LOCK_MS = 7 * 24 * 60 * 60 * 1000

export const REASON_TEXT: Record<'en' | 'ar', Record<Reason, string>> = {
  en: {
    'off-topic': 'Off topic for this lesson',
    harassment: 'Harassment',
    'quiz-answers': 'Sharing answers to a graded quiz',
    'personal-data': 'Personal data',
    other: 'Another reason',
  },
  ar: {
    'off-topic': 'خارج موضوع الدرس',
    harassment: 'تحرّش',
    'quiz-answers': 'مشاركة إجابات اختبار مُقيَّم',
    'personal-data': 'بيانات شخصية',
    other: 'سبب آخر',
  },
}

export type ItemKind = 'question' | 'answer'

export interface Removal {
  itemId: string
  itemKind: ItemKind
  courseId: string
  reason: Reason
  actorId: string
  at: number
}

export type RemoveRefusal = 'not-a-teacher-of-this-course' | 'unknown-reason'

/** A removal is recorded without the content, so the record cannot leak it later. */
export function remove(input: {
  itemId: string
  itemKind: ItemKind
  courseId: string
  reason: string
  actorId: string
  at: number
  actorCourseIds: readonly string[]
}): { ok: true; removal: Removal } | { ok: false; refused: RemoveRefusal } {
  if (!input.actorCourseIds.includes(input.courseId))
    return { ok: false, refused: 'not-a-teacher-of-this-course' }
  if (!(REASONS as readonly string[]).includes(input.reason))
    return { ok: false, refused: 'unknown-reason' }
  return {
    ok: true,
    removal: {
      itemId: input.itemId,
      itemKind: input.itemKind,
      courseId: input.courseId,
      reason: input.reason as Reason,
      actorId: input.actorId,
      at: input.at,
    },
  }
}

/** The placeholder a removed item leaves in the thread. */
export function placeholder(removal: Removal, locale: 'en' | 'ar'): string {
  const reason = REASON_TEXT[locale][removal.reason]
  return locale === 'ar' ? `أُزيل هذا المحتوى: ${reason}.` : `This was removed: ${reason}.`
}

/** Removing the accepted answer puts the question back to unanswered. */
export function acceptedAfterRemoval(input: {
  itemKind: ItemKind
  acceptedItemId: string | null
  removedItemId: string
}): string | null {
  if (input.itemKind === 'answer' && input.acceptedItemId === input.removedItemId) return null
  return input.acceptedItemId
}

export interface Appeal {
  removalAt: number
  askedAt: number
  state: 'asked' | 'answered'
}

/** One appeal inside fourteen days, to the publisher, and only one. */
export function appeal(input: {
  removal: Removal
  askedAt: number
  existing: readonly Appeal[]
}): { ok: true; appeal: Appeal } | { ok: false; refused: 'too-late' | 'already-appealed' } {
  if (input.existing.length > 0) return { ok: false, refused: 'already-appealed' }
  if (input.askedAt - input.removal.at > APPEAL_WINDOW_MS) return { ok: false, refused: 'too-late' }
  return {
    ok: true,
    appeal: { removalAt: input.removal.at, askedAt: input.askedAt, state: 'asked' },
  }
}

/** Sharing quiz answers also locks the same text in that course for seven days. */
export function repostLocked(input: { reason: Reason; removalAt: number; now: number }): boolean {
  return input.reason === 'quiz-answers' && input.now - input.removalAt < REPOST_LOCK_MS
}

/** A learner's report goes to the course's teachers, not to the app's moderators. */
export function reportRoute(input: { teacherIds: readonly string[] }): {
  to: 'course-teachers'
  ids: string[]
} {
  return { to: 'course-teachers', ids: [...input.teacherIds] }
}
