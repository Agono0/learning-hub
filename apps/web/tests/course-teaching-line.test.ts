/** The teaching line as a learner reads it: who teaches now, who left, and the unstaffed state. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { teachingLine, type TeachingRow } from '@learning-hub/core/courses'
import {
  TeachingLineView,
  teachingErrorKey,
  teachingHeadlineKey,
  unstaffedNoteKey,
} from '../src/components/CourseTeachingLine'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const tAr = createTranslator('ar')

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

describe('the headline a learner reads first', () => {
  it('names each staffing state', () => {
    const empty = teachingLine([])
    expect(teachingHeadlineKey(empty)).toBe('l9.teach.none')
    const staffed = teachingLine([row({ id: 1, teacherId: 'n', teacherName: 'Nadia' })])
    expect(teachingHeadlineKey(staffed)).toBe('l9.teach.line')
    expect(unstaffedNoteKey(staffed)).toBeNull()
    const left = teachingLine([row({ id: 1, teacherId: 'n', removedAt: 5000 })])
    expect(teachingHeadlineKey(left)).toBe('l9.teach.unstaffed')
    expect(unstaffedNoteKey(left)).toBe('l9.teach.paused')
  })

  it('words each refusal, and falls back plainly', () => {
    expect(teachingErrorKey('cannot_remove_owner')).toBe('l9.teach.err.owner')
    expect(teachingErrorKey('already_teaching')).toBe('l9.teach.err.already')
    expect(teachingErrorKey('not_teaching')).toBe('l9.teach.err.notTeaching')
    expect(teachingErrorKey('unknown_course')).toBe('l9.teach.err.unknown')
    expect(teachingErrorKey(undefined)).toBe('l9.teach.err.generic')
  })
})

describe('TeachingLineView', () => {
  it('shows the current teachers with their role in words', () => {
    const line = teachingLine([
      row({ id: 1, teacherId: 'n', teacherName: 'Nadia', role: 'owner' }),
      row({ id: 2, teacherId: 's', teacherName: 'Sam', addedAt: 2000 }),
    ])
    const out = html(React.createElement(TeachingLineView, { line, t }))
    expect(out).toContain('Nadia')
    expect(out).toContain('Sam')
    expect(out).toContain(t.t('l9.teach.role.owner'))
    expect(out).toContain(t.t('l9.teach.role.coTeacher'))
  })

  it('never lists a departed teacher as current, and says the course is unstaffed', () => {
    const line = teachingLine([
      row({ id: 1, teacherId: 'n', teacherName: 'Nadia', removedAt: 9000 }),
    ])
    const out = html(React.createElement(TeachingLineView, { line, t }))
    expect(out).toContain(t.t('l9.teach.unstaffed'))
    expect(out).toContain(t.t('l9.teach.paused'))
    expect(out).toContain(t.t('l9.teach.departed'))
    expect(out).toContain('Nadia')
    expect(out).not.toContain(t.t('l9.teach.line'))
  })

  it('states in Arabic that no teacher is left, with the words rather than an icon', () => {
    const line = teachingLine([
      row({ id: 1, teacherId: 'n', teacherName: 'Nadia', removedAt: 9000 }),
    ])
    const out = html(React.createElement(TeachingLineView, { line, t: tAr }))
    expect(out).toContain(tAr.t('l9.teach.unstaffed'))
    expect(out).toContain(tAr.t('l9.teach.paused'))
    expect(out).toContain(tAr.t('l9.teach.role.coTeacher'))
  })
})
