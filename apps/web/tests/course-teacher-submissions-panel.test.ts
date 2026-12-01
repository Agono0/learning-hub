/** Server render and helpers for the teacher submissions panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CourseTeacherSubmissionsPanel,
  LatePolicyLine,
  TeacherSubmissionList,
  teacherErrorKey,
} from '../src/components/CourseTeacherSubmissionsPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const row = {
  id: 2,
  userId: 'default',
  submittedAt: 0,
  versionNo: 2,
  graded: false,
  late: true,
  reference: 'AB12-CD34',
}

describe('teacherErrorKey', () => {
  it('maps the policy lock and falls back plainly', () => {
    expect(teacherErrorKey('policy_locked')).toBe('l9.late.err.locked')
    expect(teacherErrorKey(undefined)).toBe('l9.tch.err.generic')
  })
})

describe('LatePolicyLine', () => {
  it('states the line and the lock from the server', () => {
    const out = html(
      React.createElement(LatePolicyLine, {
        policy: {
          kind: 'deduct_per_day',
          line: 'Late work loses 2 points for each day late.',
          locked: true,
          lockedStatement: 'The late policy is fixed once the first submission exists.',
        },
        t,
      }),
    )
    expect(out).toContain('2 points')
    expect(out).toContain('fixed once the first submission exists')
  })
})

describe('TeacherSubmissionList', () => {
  it('shows a real empty state, then each version with its late mark and a grade action', () => {
    expect(
      html(React.createElement(TeacherSubmissionList, { rows: [], gradedId: null, t })),
    ).toContain(t.t('l9.tch.empty'))
    const list = html(
      React.createElement(TeacherSubmissionList, {
        rows: [row],
        gradedId: null,
        t,
        onGrade: () => {},
      }),
    )
    expect(list).toContain(t.t('l9.tch.late'))
    expect(list).toContain(t.t('l9.tch.grade'))
    const graded = html(React.createElement(TeacherSubmissionList, { rows: [row], gradedId: 2, t }))
    expect(graded).toContain(t.t('l9.tch.graded'))
  })
})

describe('CourseTeacherSubmissionsPanel', () => {
  it('renders nothing without an assignment, and mirrors in Arabic', () => {
    expect(
      html(
        React.createElement(CourseTeacherSubmissionsPanel, { assignmentId: null, courseId: null }),
      ),
    ).toBe('')
    const ar = html(
      React.createElement(CourseTeacherSubmissionsPanel, {
        assignmentId: 5,
        courseId: 2,
        locale: 'ar',
      }),
    )
    expect(ar).toContain('dir="rtl"')
    expect(ar).toContain(createTranslator('ar').t('l9.tch.loading'))
  })
})
