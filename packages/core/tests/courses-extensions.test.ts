/** An extension touches one learner, needs a reason, and refuses the past and the course end (LMS-168). */
import { describe, expect, it } from 'vitest'
import {
  dueTimesFor,
  extensionAffectsCompletion,
  learnerDueAt,
  reasonLabelKey,
  validateExtension,
  withdraw,
  type AssignmentDeadline,
  type Extension,
} from '../src/courses/extensions'

const DAY = 24 * 60 * 60 * 1000
const now = Date.UTC(2026, 0, 10, 9, 0, 0)
const deadline: AssignmentDeadline = {
  assignmentId: 7,
  dueAt: now + 2 * DAY,
  courseEndsAt: now + 30 * DAY,
}

const grant = (userId: string, dueAt: number): Extension => ({
  id: `e-${userId}`,
  assignmentId: 7,
  userId,
  dueAt,
  reason: 'illness',
  note: '',
  grantedBy: 'teacher',
  grantedAt: now,
  withdrawnAt: null,
})

describe('an extension', () => {
  it('affects exactly one learner and one assignment', () => {
    const extensions = [grant('sara', now + 5 * DAY)]
    const before = dueTimesFor(deadline, [], ['sara', 'omar', 'lina'])
    const after = dueTimesFor(deadline, extensions, ['sara', 'omar', 'lina'])
    expect(after.sara).toBe(now + 5 * DAY)
    expect(after.omar).toBe(before.omar)
    expect(after.lina).toBe(before.lina)
    expect(JSON.stringify(after.omar)).toBe(JSON.stringify(before.omar))
  })

  it('requires a reason code', () => {
    expect(validateExtension({ deadline, dueAt: now + 4 * DAY, reason: '', now })).toEqual({
      code: 'reason_required',
    })
    expect(validateExtension({ deadline, dueAt: now + 4 * DAY, reason: 'illness', now })).toBeNull()
  })

  it('refuses a time in the past and one before the course due time', () => {
    expect(validateExtension({ deadline, dueAt: now - DAY, reason: 'family', now })).toEqual({
      code: 'past_time',
    })
    expect(validateExtension({ deadline, dueAt: now + DAY, reason: 'family', now })).toEqual({
      code: 'not_later',
      dueAt: deadline.dueAt,
    })
  })

  it('refuses a time past the course end date and names it', () => {
    expect(validateExtension({ deadline, dueAt: now + 40 * DAY, reason: 'other', now })).toEqual({
      code: 'past_course_end',
      courseEndsAt: deadline.courseEndsAt,
    })
  })

  it('restores the course due time when withdrawn, and keeps the record', () => {
    const granted = grant('sara', now + 5 * DAY)
    const withdrawn = withdraw(granted, now + DAY)
    expect(withdrawn.withdrawnAt).toBe(now + DAY)
    expect(learnerDueAt(deadline, [withdrawn], 'sara')).toBe(deadline.dueAt)
  })

  it('flags an extension that reaches past the course end as affecting completion', () => {
    const late = grant('sara', now + 40 * DAY)
    expect(extensionAffectsCompletion(deadline, late)).toBe(true)
    expect(extensionAffectsCompletion(deadline, grant('sara', now + 5 * DAY))).toBe(false)
  })

  it('labels the reason rather than printing its key', () => {
    expect(reasonLabelKey('approved_request')).toBe('l9.ext.reason.approved_request')
  })
})
