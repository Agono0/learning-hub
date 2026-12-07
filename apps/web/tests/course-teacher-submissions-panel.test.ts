/** Server render and helpers for the teacher submissions panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CourseTeacherSubmissionsPanel,
  LatePolicyLine,
  TeacherSubmissionList,
  deskHref,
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
    const lockedStatement = 'The late policy is fixed once the first submission exists.'
    const out = html(
      React.createElement(LatePolicyLine, {
        policy: {
          kind: 'deduct_per_day',
          line: 'Late work loses 2 points for each day late.',
          locked: true,
          lockedStatement,
        },
      }),
    )
    expect(out).toContain('2 points')
    expect(out).toContain(lockedStatement)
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

describe('the way in to the desks that read one version', () => {
  it('builds the desk address from the ids the page carries', () => {
    expect(deskHref('moderation', { courseId: 4, assignmentId: 9, submissionId: 12 })).toBe(
      '/courses/moderation?courseId=4&submissionId=12&assignmentId=9',
    )
    expect(deskHref('gradebook', { courseId: 4, submissionId: 12 })).toBe(
      '/courses/gradebook?courseId=4&submissionId=12',
    )
  })

  it('links each version to its result and its second mark', () => {
    const list = html(
      React.createElement(TeacherSubmissionList, {
        rows: [row],
        gradedId: null,
        t,
        courseId: 4,
        assignmentId: 9,
      }),
    )
    expect(list).toContain('/courses/gradebook?courseId=4&amp;submissionId=2&amp;assignmentId=9')
    expect(list).toContain('/courses/moderation?courseId=4&amp;submissionId=2&amp;assignmentId=9')
    expect(list).toContain(t.t('l9.tch.result'))
    expect(list).toContain(t.t('l9.tch.secondMark'))
  })

  it('links nothing when the desk is open on no course', () => {
    const list = html(
      React.createElement(TeacherSubmissionList, { rows: [row], gradedId: null, t }),
    )
    expect(list).not.toContain('/courses/gradebook?')
    expect(list).not.toContain('/courses/moderation?')
  })
})
