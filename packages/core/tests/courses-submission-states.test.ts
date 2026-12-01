/** Submission states and teacher actions (LMS-002): the lifecycle, the refusals and the group gate. */
import { describe, expect, it } from 'vitest'
import {
  bulk,
  canLearnerEdit,
  groupState,
  learnerSubmit,
  teacherAction,
  type Submission,
} from '../src/assignments/states'

const draft: Submission = { id: 's1', state: 'draft' }
const submitted: Submission = { id: 's2', state: 'submitted' }

describe('submission states', () => {
  it('lets a learner edit a draft, and only a draft with require-submit on', () => {
    expect(canLearnerEdit({ state: 'draft', requireSubmit: true })).toBe(true)
    expect(canLearnerEdit({ state: 'reopened', requireSubmit: true })).toBe(false)
    expect(canLearnerEdit({ state: 'reopened', requireSubmit: false })).toBe(true)
    expect(canLearnerEdit({ state: 'submitted', requireSubmit: false })).toBe(false)
  })

  it('moves a draft to submitted with an event row', () => {
    const r = learnerSubmit({ submission: draft, actor: 'u1', at: 10 })
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.state).toBe('submitted')
      expect(r.transition).toMatchObject({
        id: 's1',
        from: 'draft',
        to: 'submitted',
        actor: 'u1',
        at: 10,
      })
    }
  })

  it('refuses a second submit and a submit of a locked submission', () => {
    expect(learnerSubmit({ submission: submitted, actor: 'u1', at: 10 })).toEqual({
      ok: false,
      refused: 'invalid-transition',
    })
    expect(
      learnerSubmit({ submission: { id: 's3', state: 'locked' }, actor: 'u1', at: 10 }),
    ).toEqual({
      ok: false,
      refused: 'invalid-transition',
    })
  })

  it('reverts to draft, but not while the grade is locked', () => {
    const r = teacherAction({
      submission: submitted,
      action: 'revert',
      actor: 't1',
      at: 20,
      isTeacher: true,
    })
    expect(r.ok && r.state).toBe('draft')
    const locked = teacherAction({
      submission: { id: 's4', state: 'submitted', gradeLocked: true },
      action: 'revert',
      actor: 't1',
      at: 20,
      isTeacher: true,
    })
    expect(locked).toEqual({ ok: false, refused: 'grade-locked' })
  })

  it('reverting a draft is a no-op rather than an error', () => {
    const r = teacherAction({
      submission: draft,
      action: 'revert',
      actor: 't1',
      at: 20,
      isTeacher: true,
    })
    expect(r.ok && r.state).toBe('draft')
    expect(r.ok && r.transition.noop).toBe(true)
  })

  it('refuses a teacher action from a learner', () => {
    expect(
      teacherAction({
        submission: submitted,
        action: 'lock',
        actor: 'u1',
        at: 20,
        isTeacher: false,
      }),
    ).toEqual({
      ok: false,
      refused: 'not-a-teacher',
    })
  })

  it('locks a submitted submission and reopens a locked one', () => {
    expect(
      teacherAction({ submission: submitted, action: 'lock', actor: 't1', at: 20, isTeacher: true })
        .ok,
    ).toBe(true)
    const r = teacherAction({
      submission: { id: 's5', state: 'locked' },
      action: 'reopen',
      actor: 't1',
      at: 30,
      isTeacher: true,
    })
    expect(r.ok && r.state).toBe('reopened')
  })

  it('reports one result per row in a bulk action', () => {
    const out = bulk([draft, submitted, { id: 's6', state: 'submitted', gradeLocked: true }], (s) =>
      teacherAction({ submission: s, action: 'revert', actor: 't1', at: 20, isTeacher: true }),
    )
    expect(out.results.map((r) => r.ok)).toEqual([true, true, false])
    expect(out.results[2]).toEqual({ id: 's6', ok: false, refused: 'grade-locked' })
    expect(out.changed).toBe(2)
    expect(out.failed).toBe(1)
  })

  it('names the group members who have not contributed', () => {
    expect(groupState([{ memberId: 'a', contributed: true }])).toEqual({
      complete: true,
      outstanding: [],
    })
    expect(
      groupState([
        { memberId: 'a', contributed: true },
        { memberId: 'b', contributed: false },
      ]),
    ).toEqual({ complete: false, outstanding: ['b'] })
  })
})
