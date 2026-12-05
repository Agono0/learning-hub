/** What a learner keeps, what a teacher sees, and what a retired course stops doing (LMS-180..182). */
import { describe, expect, it } from 'vitest'
import {
  actionsForState,
  cancelPendingNotice,
  enrolledByRetirement,
  learnerRetirementView,
  refreshLine,
  reportPeriod,
  sortTeacherRows,
  teacherGroups,
  type TeacherCourseRow,
} from '../src/courses/lifecycle'

const DAY = 24 * 60 * 60 * 1000
const retiredAt = Date.UTC(2026, 0, 10, 9, 0, 0)

describe('a learner mid-course when it is retired', () => {
  it('keeps access and read access, and loses submission only when unfinished', () => {
    const finished = learnerRetirementView({
      retiredAt,
      extensionDueAt: null,
      finished: true,
      hasCertificate: true,
    })
    expect(finished.keepsAccess).toBe(true)
    expect(finished.readOnly).toBe(false)
    expect(finished.canSubmit).toBe(false)
    expect(finished.certificateValid).toBe(true)
    const unfinished = learnerRetirementView({
      retiredAt,
      extensionDueAt: null,
      finished: false,
      hasCertificate: false,
    })
    expect(unfinished.readOnly).toBe(true)
    expect(unfinished.canSubmit).toBe(false)
  })

  it('lets an extension past the retirement win', () => {
    const view = learnerRetirementView({
      retiredAt,
      extensionDueAt: retiredAt + 3 * DAY,
      finished: false,
      hasCertificate: false,
    })
    expect(view.extensionWins).toBe(true)
    expect(view.canSubmit).toBe(true)
    expect(view.readOnly).toBe(false)
  })

  it('does not enrol a learner who had not started', () => {
    expect(enrolledByRetirement(false)).toBe(false)
    expect(enrolledByRetirement(true)).toBe(true)
  })
})

describe("a teacher's list", () => {
  const rows: TeacherCourseRow[] = [
    {
      courseId: '1',
      title: 'Draft one',
      state: 'draft',
      learnerCount: 0,
      copies: 0,
      retiredAt: null,
      retiredBy: null,
      lastChangeAt: 300,
    },
    {
      courseId: '2',
      title: 'Active one',
      state: 'active',
      learnerCount: 12,
      copies: 1,
      retiredAt: null,
      retiredBy: null,
      lastChangeAt: 200,
    },
    {
      courseId: '3',
      title: 'Retired one',
      state: 'retired',
      learnerCount: 40,
      copies: 2,
      retiredAt,
      retiredBy: 'owner',
      lastChangeAt: 100,
    },
  ]

  it('groups by state with counts', () => {
    const groups = teacherGroups(rows)
    expect(groups.counts).toEqual({ draft: 1, active: 1, retired: 1 })
    expect(groups.total).toBe(3)
    expect(groups.retired[0]!.title).toBe('Retired one')
  })

  it('offers a retired row only un-retire and copy', () => {
    expect(actionsForState('retired')).toEqual(['unretire', 'copy'])
    expect(actionsForState('active')).toEqual(['retire', 'copy'])
    expect(actionsForState('draft')).toEqual(['publish', 'copy'])
  })

  it('sorts by last change, learners or retirement date', () => {
    expect(sortTeacherRows(rows, 'last_change').map((row) => row.courseId)).toEqual(['1', '2', '3'])
    expect(sortTeacherRows(rows, 'learners').map((row) => row.courseId)).toEqual(['3', '2', '1'])
    expect(sortTeacherRows(rows, 'retirement')[0]!.courseId).toBe('3')
  })

  it('states the report period and the refresh time', () => {
    expect(reportPeriod(retiredAt, retiredAt - DAY)).toContain('up to its retirement')
    expect(reportPeriod(null, retiredAt)).toContain('so far')
    expect(refreshLine(retiredAt)).toContain('Refreshed')
  })

  it('cancels a pending notice with a stated reason', () => {
    expect(cancelPendingNotice(retiredAt)).toEqual({ cancel: true, reason: 'course_retired' })
    expect(cancelPendingNotice(null).cancel).toBe(false)
  })
})
