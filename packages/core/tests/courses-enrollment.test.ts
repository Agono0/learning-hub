/** Enrolment rules (LMS-083): who may enrol, what the page states, and the 90 day window. */
import { describe, expect, it } from 'vitest'
import {
  LEAVE_WINDOW_DAYS,
  MONEY_FIELD_NAMES,
  approveRequest,
  availability,
  carriesMoney,
  enrol,
  leave,
  leaveStatement,
  lessonAccess,
  progressExpiry,
  progressReadable,
  type CourseForEnrolment,
  type EnrolmentRecord,
} from '../src/courses/enrollment'

const NOW = Date.UTC(2026, 11, 1, 9, 0)
const DAY = 86_400_000

const openCourse: CourseForEnrolment = { published: true, archived: false, mode: 'open' }
const record = (over: Partial<EnrolmentRecord> = {}): EnrolmentRecord => ({
  state: 'active',
  enrolledAt: NOW,
  requestedAt: null,
  leftAt: null,
  lastActivityAt: NOW,
  ...over,
})

describe('who may enrol', () => {
  it('refuses a draft and an archived course, and states why', () => {
    const draft = { ...openCourse, published: false }
    expect(enrol(draft, null, NOW)).toEqual({ ok: false, error: { code: 'not_published' } })
    expect(availability(draft)).toEqual({ kind: 'closed', reason: 'not_published' })
    const archived = { ...openCourse, archived: true }
    expect(enrol(archived, null, NOW)).toEqual({ ok: false, error: { code: 'archived' } })
    expect(availability(archived)).toEqual({ kind: 'closed', reason: 'archived' })
  })

  it('enrols an open course in one action at zero progress', () => {
    const decision = enrol(openCourse, null, NOW)
    expect(decision).toEqual({ ok: true, state: 'active', at: NOW, restarted: false })
    expect(availability(openCourse, null)).toEqual({ kind: 'open' })
  })

  it('needs an invite for a course by invite, and records a request for one by approval', () => {
    const byInvite = { ...openCourse, mode: 'invite' as const }
    expect(enrol(byInvite, null, NOW)).toEqual({ ok: false, error: { code: 'invite_required' } })
    expect(availability(byInvite)).toEqual({ kind: 'by_invite' })
    expect(enrol({ ...byInvite, invited: true }, null, NOW)).toMatchObject({
      ok: true,
      state: 'active',
    })

    const byApproval = { ...openCourse, mode: 'approval' as const }
    expect(enrol(byApproval, null, NOW)).toEqual({
      ok: true,
      state: 'requested',
      at: NOW,
      restarted: false,
    })
    expect(availability(byApproval)).toEqual({ kind: 'by_approval' })
    expect(availability(byApproval, record({ state: 'requested' }))).toEqual({ kind: 'pending' })
  })

  it('does not enrol twice, and a return after leaving starts again', () => {
    expect(enrol(openCourse, record(), NOW)).toEqual({
      ok: false,
      error: { code: 'already_enrolled' },
    })
    expect(enrol(openCourse, record({ state: 'requested' }), NOW)).toEqual({
      ok: false,
      error: { code: 'already_requested' },
    })
    expect(enrol(openCourse, record({ state: 'left', leftAt: NOW - DAY }), NOW)).toMatchObject({
      ok: true,
      state: 'active',
      restarted: true,
    })
  })
})

describe('leaving', () => {
  it('is the learner own action, and a request can be approved', () => {
    expect(leave(record(), NOW)).toEqual({ ok: true, at: NOW })
    expect(leave(null, NOW)).toEqual({ ok: false, error: { code: 'not_active' } })
    expect(leave(record({ state: 'requested' }), NOW)).toEqual({
      ok: false,
      error: { code: 'not_active' },
    })
    expect(approveRequest(record({ state: 'requested' }), NOW)).toEqual({ ok: true, at: NOW })
    expect(approveRequest(record(), NOW)).toEqual({
      ok: false,
      error: { code: 'not_requested' },
    })
  })
})

describe('the 90 day window', () => {
  const left = record({ state: 'left', enrolledAt: NOW - 10 * DAY, leftAt: NOW })

  it('reads progress inside the window and not after it', () => {
    expect(progressExpiry(left)).toBe(NOW + LEAVE_WINDOW_DAYS * DAY)
    expect(progressReadable(left, NOW + 89 * DAY)).toBe(true)
    expect(progressReadable(left, NOW + 90 * DAY)).toBe(false)
    expect(progressReadable(record(), NOW + 400 * DAY)).toBe(true)
    expect(leaveStatement()).toContain('90 days')
  })

  it('opens lessons for an enrolled learner only, and blocks them on an archived course', () => {
    expect(lessonAccess(openCourse, record(), NOW)).toEqual({ open: true })
    expect(lessonAccess(openCourse, left, NOW + DAY)).toEqual({ open: true })
    expect(lessonAccess(openCourse, left, NOW + 91 * DAY)).toEqual({
      open: false,
      reason: 'window_ended',
    })
    expect(lessonAccess(openCourse, null, NOW)).toEqual({ open: false, reason: 'not_enrolled' })
    expect(lessonAccess({ ...openCourse, archived: true }, record(), NOW)).toEqual({
      open: false,
      reason: 'archived',
    })
  })
})

describe('no money in the enrolment path', () => {
  it('carries no price or payment field', () => {
    expect(carriesMoney(record() as unknown as Record<string, unknown>)).toBe(false)
    expect(MONEY_FIELD_NAMES).toContain('price')
    expect(carriesMoney({ ...record(), price: 0 } as unknown as Record<string, unknown>)).toBe(true)
  })
})
