import { describe, expect, it } from 'vitest'
import {
  canDeleteCourse,
  canOpenCourse,
  conditionChangeImpact,
  prerequisiteStatuses,
  refusalMessage,
  validateNewPrerequisite,
  type CoursePrerequisite,
} from '../src/courses/dependencies'
import {
  afterTeacherDelete,
  mayDeleteRecord,
  retentionState,
  windowStatement,
} from '../src/courses/learner-record'

const p = (
  courseId: string,
  requiresCourseId: string,
  condition: 'completed' | 'passed' = 'completed',
): CoursePrerequisite => ({
  courseId,
  requiresCourseId,
  condition,
})

describe('validateNewPrerequisite', () => {
  it('refuses a three course cycle and shows the path', () => {
    const existing: CoursePrerequisite[] = [p('B', 'C'), p('C', 'A')]
    expect(validateNewPrerequisite(existing, p('A', 'B'))).toEqual({
      code: 'cycle',
      path: ['A', 'B', 'C', 'A'],
    })
  })
  it('refuses self, duplicate and a bad condition', () => {
    expect(validateNewPrerequisite([], p('A', 'A'))?.code).toBe('self')
    expect(validateNewPrerequisite([p('A', 'B')], p('A', 'B'))?.code).toBe('duplicate')
    expect(
      validateNewPrerequisite([], { courseId: 'A', requiresCourseId: 'B', condition: 'x' }),
    ).toEqual({
      code: 'bad_condition',
      condition: 'x',
    })
  })
  it('accepts a chain that does not loop', () => {
    expect(validateNewPrerequisite([p('B', 'C')], p('A', 'B'))).toBeNull()
  })
})

describe('prerequisite state and refusal', () => {
  const prereqs = [p('A', 'B', 'passed'), p('A', 'C'), p('A', 'D'), p('A', 'E')]
  const statuses = prerequisiteStatuses(
    'A',
    prereqs,
    {
      B: { completed: true, passed: false },
      C: { completed: false, passed: false, skipped: true },
      E: { completed: false, passed: false },
    },
    {
      B: { retired: false, enrollable: true },
      C: { retired: true, enrollable: false },
      D: { retired: false, enrollable: true },
      E: { retired: false, enrollable: false },
    },
  )
  it('reports each state', () => {
    expect(statuses.map((s) => s.state)).toEqual([
      'missing',
      'skipped_retired',
      'missing',
      'unavailable',
    ])
  })
  it('names the missing courses', () => {
    const d = canOpenCourse(statuses)
    expect(d.open).toBe(false)
    if (!d.open) {
      expect(refusalMessage(d.missing, (id) => `Course ${id}`)).toBe(
        'Pass "Course B" first. Complete "Course D" first. Complete "Course E" first.',
      )
    }
  })
  it('opens when all are met or skipped', () => {
    expect(
      canOpenCourse([{ requiresCourseId: 'C', condition: 'completed', state: 'skipped_retired' }]),
    ).toEqual({ open: true })
  })
})

describe('condition change and delete guard', () => {
  it('counts five enrolled: three keep access as exceptions', () => {
    const rec = (completed: boolean, passed: boolean) => ({ completed, passed })
    const impact = conditionChangeImpact('completed', 'passed', [
      { userId: 'u1', record: rec(true, false) },
      { userId: 'u2', record: rec(true, false) },
      { userId: 'u3', record: rec(true, false) },
      { userId: 'u4', record: rec(true, true) },
      { userId: 'u5', record: rec(false, false) },
    ])
    expect(impact.keepAsException).toEqual(['u1', 'u2', 'u3'])
    expect(impact.alreadyBlocked).toEqual(['u5'])
    expect(impact.willLose).toBe(0)
  })
  it('refuses deleting a depended-on course and lists dependents', () => {
    expect(canDeleteCourse('B', [p('A', 'B'), p('C', 'B'), p('A', 'D')])).toEqual({
      allowed: false,
      dependents: ['A', 'C'],
    })
    expect(canDeleteCourse('Z', [p('A', 'B')])).toEqual({ allowed: true })
  })
})

describe('learner record retention', () => {
  const DAY = 86_400_000
  const cfg = { windowDays: 100, warnDaysBefore: 10 }
  it('stays active while access continues', () => {
    expect(retentionState({ accessEndedAt: null, warnedAt: null, now: 5 }, cfg)).toEqual({
      phase: 'active',
    })
  })
  it('is readable inside the window and warns once', () => {
    const base = { accessEndedAt: 0, now: 95 * DAY }
    const s = retentionState({ ...base, warnedAt: null }, cfg)
    expect(s).toMatchObject({ phase: 'readable', daysLeft: 5, warnNow: true })
    const again = retentionState({ ...base, warnedAt: 94 * DAY }, cfg)
    expect(again).toMatchObject({ warnNow: false })
  })
  it('expires at the window end and only then may be deleted', () => {
    expect(mayDeleteRecord({ accessEndedAt: 0, warnedAt: 1, now: 99 * DAY }, cfg)).toBe(false)
    expect(mayDeleteRecord({ accessEndedAt: 0, warnedAt: 1, now: 100 * DAY }, cfg)).toBe(true)
  })
  it('states the window from the same config', () => {
    expect(windowStatement(cfg)).toContain('100 days')
  })
  it('keeps the learner copy after a teacher delete', () => {
    expect(afterTeacherDelete({ inCourseView: true, inLearnerRecord: true })).toEqual({
      inCourseView: false,
      inLearnerRecord: true,
    })
  })
})
