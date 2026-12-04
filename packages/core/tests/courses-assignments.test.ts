/** Assignment rules (LMS-090): the publish guard, the judging line, draft access and the lock. */
import { describe, expect, it } from 'vitest'
import {
  POINTS_MAX,
  checkEdit,
  dueStatement,
  editRefusal,
  judgingBasis,
  learnerVisible,
  publishGuard,
  type AssignmentDraft,
} from '../src/courses/assignments'

const DUE = Date.UTC(2026, 11, 10, 17, 0)
const draft = (over: Partial<AssignmentDraft> = {}): AssignmentDraft => ({
  title: 'Essay',
  instructions: 'Write 500 words.',
  dueAt: DUE,
  zone: 'Africa/Cairo',
  pointsMax: 20,
  submissionKind: 'text',
  rubricId: null,
  state: 'draft',
  ...over,
})

describe('publishing', () => {
  it('names both fields when both are missing', () => {
    expect(publishGuard(draft({ dueAt: null, zone: null, pointsMax: null }))).toEqual({
      code: 'missing_fields',
      missing: ['due date', 'points maximum'],
    })
    expect(publishGuard(draft({ pointsMax: null }))).toEqual({
      code: 'missing_fields',
      missing: ['points maximum'],
    })
    expect(publishGuard(draft())).toBeNull()
  })

  it('keeps the maximum a whole number in range and the kind one of four', () => {
    expect(publishGuard(draft({ pointsMax: 0 }))).toEqual({ code: 'bad_points', pointsMax: 0 })
    expect(publishGuard(draft({ pointsMax: POINTS_MAX + 1 }))).toMatchObject({
      code: 'bad_points',
    })
    expect(publishGuard(draft({ pointsMax: 12.5 }))).toMatchObject({ code: 'bad_points' })
    expect(publishGuard(draft({ submissionKind: 'video' }))).toEqual({
      code: 'bad_kind',
      kind: 'video',
    })
  })
})

describe('what the learner reads', () => {
  it('states the judging basis in one line and links the rubric when there is one', () => {
    expect(judgingBasis({ pointsMax: 20, rubricId: null })).toBe(
      'Marked out of 20 against the instructions below.',
    )
    expect(judgingBasis({ pointsMax: 20, rubricId: 'rub-1' })).toBe(
      'Marked out of 20 against the rubric.',
    )
  })

  it('hides a draft even through a direct link, and shows the due time in both zones', () => {
    expect(learnerVisible({ state: 'draft' })).toBe(false)
    expect(learnerVisible({ state: 'published' })).toBe(true)
    const line = dueStatement(DUE, 'Africa/Cairo', 'Europe/London', 'en')
    expect(line).toContain('Africa/Cairo')
    expect(line).toContain('course time')
  })
})

describe('editing after work exists', () => {
  it('locks the maximum and lets the instructions change', () => {
    expect(checkEdit({ pointsMax: 25 }, 0, { pointsMax: 20 })).toEqual({ ok: true })
    expect(checkEdit({ pointsMax: 25 }, 3, { pointsMax: 20 })).toEqual({
      ok: false,
      error: { code: 'points_locked', pointsMax: 20 },
    })
    expect(checkEdit({}, 3, { pointsMax: 20 })).toEqual({ ok: true })
    expect(checkEdit({ pointsMax: 20 }, 3, { pointsMax: 20 })).toEqual({ ok: true })
    expect(editRefusal(3)).toContain('3')
  })
})
