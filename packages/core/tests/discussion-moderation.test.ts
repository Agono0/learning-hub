/** Moderating a course discussion (LMS-103): the reason codes, the unaccept and the appeal. */
import { describe, expect, it } from 'vitest'
import {
  APPEAL_WINDOW_MS,
  REASONS,
  REASON_TEXT,
  REPOST_LOCK_MS,
  acceptedAfterRemoval,
  appeal,
  placeholder,
  remove,
  repostLocked,
  reportRoute,
} from '../src/discussion/moderation'

const base = {
  itemId: 'q1',
  itemKind: 'question' as const,
  courseId: 'c1',
  reason: 'off-topic',
  actorId: 't1',
  at: 1000,
  actorCourseIds: ['c1'],
}

describe('removing an item', () => {
  it('records the actor, the item, the reason and the time, and no content', () => {
    const out = remove(base)
    expect(out.ok && out.removal).toEqual({
      itemId: 'q1',
      itemKind: 'question',
      courseId: 'c1',
      reason: 'off-topic',
      actorId: 't1',
      at: 1000,
    })
    expect(Object.keys(out.ok ? out.removal : {})).not.toContain('body')
  })

  it('refuses a teacher outside the course and an unknown reason', () => {
    expect(remove({ ...base, actorCourseIds: ['c2'] })).toEqual({
      ok: false,
      refused: 'not-a-teacher-of-this-course',
    })
    expect(remove({ ...base, reason: 'boring' })).toEqual({ ok: false, refused: 'unknown-reason' })
    expect(REASONS).toEqual(['off-topic', 'harassment', 'quiz-answers', 'personal-data', 'other'])
  })

  it('leaves a placeholder with the reason code in both languages', () => {
    const removal = {
      itemId: 'q1',
      itemKind: 'question' as const,
      courseId: 'c1',
      reason: 'harassment' as const,
      actorId: 't1',
      at: 1000,
    }
    expect(placeholder(removal, 'en')).toBe(`This was removed: ${REASON_TEXT.en.harassment}.`)
    expect(placeholder(removal, 'ar')).toContain(REASON_TEXT.ar.harassment)
  })
})

describe('the accepted answer', () => {
  it('goes back to unanswered when the accepted answer is removed', () => {
    expect(
      acceptedAfterRemoval({ itemKind: 'answer', acceptedItemId: 'a1', removedItemId: 'a1' }),
    ).toBeNull()
    expect(
      acceptedAfterRemoval({ itemKind: 'answer', acceptedItemId: 'a1', removedItemId: 'a2' }),
    ).toBe('a1')
    expect(
      acceptedAfterRemoval({ itemKind: 'question', acceptedItemId: 'a1', removedItemId: 'q1' }),
    ).toBe('a1')
  })
})

describe('appeals and locks', () => {
  const removal = {
    itemId: 'q1',
    itemKind: 'question' as const,
    courseId: 'c1',
    reason: 'off-topic' as const,
    actorId: 't1',
    at: 1000,
  }

  it('allows one appeal inside fourteen days and refuses a second', () => {
    const out = appeal({ removal, askedAt: 1000 + APPEAL_WINDOW_MS, existing: [] })
    expect(out.ok).toBe(true)
    expect(
      appeal({
        removal,
        askedAt: 1000 + 1,
        existing: [{ removalAt: 1000, askedAt: 1001, state: 'asked' }],
      }),
    ).toEqual({
      ok: false,
      refused: 'already-appealed',
    })
  })

  it('refuses an appeal after the window', () => {
    expect(appeal({ removal, askedAt: 1000 + APPEAL_WINDOW_MS + 1, existing: [] })).toEqual({
      ok: false,
      refused: 'too-late',
    })
  })

  it('locks a quiz-answer removal from reposting for seven days only', () => {
    expect(
      repostLocked({ reason: 'quiz-answers', removalAt: 1000, now: 1000 + REPOST_LOCK_MS - 1 }),
    ).toBe(true)
    expect(
      repostLocked({ reason: 'quiz-answers', removalAt: 1000, now: 1000 + REPOST_LOCK_MS }),
    ).toBe(false)
    expect(repostLocked({ reason: 'off-topic', removalAt: 1000, now: 1001 })).toBe(false)
  })

  it('routes a learner report to the course teachers', () => {
    expect(reportRoute({ teacherIds: ['t1', 't2'] })).toEqual({
      to: 'course-teachers',
      ids: ['t1', 't2'],
    })
  })
})
