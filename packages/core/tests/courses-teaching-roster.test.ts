/** The teaching line and who gave a mark (LMS-056 roles, LMS-205 a record that survives leaving). */
import { describe, expect, it } from 'vitest'
import {
  canRemoveTeacher,
  markAttribution,
  recordAfterTeacherLeave,
  staffingAfterRemoval,
  teachingLine,
  teachingRoleKey,
  teachingStatement,
  type TeachingRow,
} from '@learning-hub/core/courses'

const row = (over: Partial<TeachingRow> & { id: number; teacherId: string }): TeachingRow => ({
  teacherName: over.teacherId,
  role: 'co_teacher',
  addedAt: 1000,
  addedBy: 'admin',
  removedAt: null,
  removedBy: null,
  removedReason: null,
  ...over,
})

const owner = row({ id: 1, teacherId: 't-owner', teacherName: 'Nadia', role: 'owner' })
const helper = row({ id: 2, teacherId: 't-help', teacherName: 'Sam', addedAt: 2000 })

describe('the teaching line', () => {
  it('lists current teachers in the order they joined, with their role in words', () => {
    const line = teachingLine([helper, owner])
    expect(line.recorded).toBe(true)
    expect(line.unstaffed).toBe(false)
    expect(line.current.map((m) => m.teacherId)).toEqual(['t-owner', 't-help'])
    expect(line.departed).toEqual([])
    expect(teachingRoleKey(line.current[0]!.role)).toBe('l9.teach.role.owner')
    expect(teachingRoleKey('co_teacher')).toBe('l9.teach.role.coTeacher')
    expect(teachingStatement(line)).toContain('Nadia')
  })

  it('never lists a departed teacher as current, and keeps them as departed', () => {
    const left = { ...helper, removedAt: 5000, removedBy: 't-owner' }
    const line = teachingLine([owner, left])
    expect(line.current.map((m) => m.teacherId)).toEqual(['t-owner'])
    expect(line.departed.map((m) => m.teacherId)).toEqual(['t-help'])
    expect(line.departed[0]!.until).toBe(5000)
    expect(line.unstaffed).toBe(false)
  })

  it('marks a course unstaffed when the last teacher leaves', () => {
    const line = teachingLine([{ ...owner, removedAt: 9000, removedBy: 't-owner' }])
    expect(line.unstaffed).toBe(true)
    expect(line.current).toEqual([])
    expect(line.recorded).toBe(true)
    expect(teachingStatement(line)).toContain('No teacher')
  })

  it('does not call a course that never recorded a teacher unstaffed', () => {
    const line = teachingLine([])
    expect(line).toEqual({ recorded: false, current: [], departed: [], unstaffed: false })
    expect(teachingStatement(line)).toContain('No teaching line')
  })

  it('puts a teacher who was added back among the current ones', () => {
    const left = { ...helper, removedAt: 5000, removedBy: 't-owner' }
    const back = row({ id: 3, teacherId: 't-help', teacherName: 'Sam', addedAt: 7000 })
    const line = teachingLine([owner, left, back])
    expect(line.current.map((m) => m.teacherId)).toEqual(['t-owner', 't-help'])
    expect(line.departed).toEqual([])
    expect(line.unstaffed).toBe(false)
  })
})

describe('who may remove whom', () => {
  it('refuses a co-teacher removing the owner, and allows the owner to leave', () => {
    expect(canRemoveTeacher('co_teacher', 'owner')).toEqual({
      ok: false,
      code: 'cannot_remove_owner',
    })
    expect(canRemoveTeacher('assistant', 'owner')).toEqual({
      ok: false,
      code: 'cannot_remove_owner',
    })
    expect(canRemoveTeacher('owner', 'owner')).toEqual({ ok: true })
    expect(canRemoveTeacher('owner', 'co_teacher')).toEqual({ ok: true })
  })

  it('decides staffing from the roster as it stands', () => {
    const rows = [owner, helper]
    expect(staffingAfterRemoval(rows, 't-help', 5000)).toEqual({ unstaffed: false })
    expect(staffingAfterRemoval(rows, 't-owner', 5000)).toEqual({ unstaffed: false })
    expect(staffingAfterRemoval([owner], 't-owner', 5000)).toEqual({ unstaffed: true })
  })
})

describe('who gave a mark', () => {
  it('names the teacher from the roster, then the stored name, then the account id', () => {
    const left = { ...helper, removedAt: 5000 }
    expect(markAttribution([owner, left], 't-help').name).toBe('Sam')
    expect(markAttribution([], 't-gone', 'Recorded Name').name).toBe('Recorded Name')
    expect(markAttribution([], 't-gone').name).toBe('t-gone')
  })

  it('never attributes a mark to a generic staff label', () => {
    const left = { ...helper, teacherName: 'Sam', removedAt: 5000 }
    for (const rows of [[left], [owner], [] as TeachingRow[]]) {
      const name = markAttribution(rows, 't-help').name.toLowerCase()
      expect(name).not.toBe('staff')
      expect(name).not.toBe('a teacher')
      expect(name).not.toBe('teacher')
    }
  })
})

describe('a record that survives the teacher leaving', () => {
  const marks = [
    { submissionId: 1, total: 8, markerId: 't-help', markerName: null },
    { submissionId: 2, total: 5, markerId: 't-owner', markerName: null },
  ]

  it('keeps every mark and names the departed teacher who gave it', () => {
    const roster = [owner, { ...helper, removedAt: 5000 }]
    const after = recordAfterTeacherLeave({ marks, roster, line: teachingLine(roster) })
    expect(after.nothingDeleted).toBe(true)
    expect(after.marks).toHaveLength(2)
    expect(after.marks[0]!.givenBy).toEqual({ teacherId: 't-help', name: 'Sam' })
    expect(after.marks[1]!.total).toBe(5)
    expect(after.unstaffed).toBe(false)
    expect(after.enrolmentPaused).toBe(false)
  })

  it('leaves the marks unchanged when the course is left with no teacher', () => {
    const roster = [{ ...owner, removedAt: 9000 }]
    const after = recordAfterTeacherLeave({ marks, roster, line: teachingLine(roster) })
    expect(after.marks.map((m) => m.total)).toEqual([8, 5])
    expect(after.unstaffed).toBe(true)
    // The learner still reads the record; only new enrolments pause.
    expect(after.enrolmentPaused).toBe(true)
    expect(after.marks[1]!.givenBy.name).toBe('Nadia')
  })
})
