/** Server render and helpers for the assignment panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  AssignmentList,
  CourseAssignmentPanel,
  JudgingLine,
  assignmentErrorKey,
  stateKey,
} from '../src/components/CourseAssignmentPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const assignment = {
  id: 1,
  courseId: 2,
  title: 'Essay',
  instructions: 'Write.',
  dueAt: 0,
  zone: 'Africa/Cairo',
  pointsMax: 20,
  submissionKind: 'text' as const,
  rubricId: null,
  state: 'draft' as const,
  judgingBasis: 'Marked out of 20 against the instructions below.',
}

describe('assignmentErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(assignmentErrorKey('missing_fields')).toBe('l9.asg.err.missing')
    expect(assignmentErrorKey('points_locked')).toBe('l9.asg.err.locked')
    expect(assignmentErrorKey('bad_points')).toBe('l9.asg.err.points')
    expect(assignmentErrorKey(undefined)).toBe('l9.asg.err.generic')
  })
})

describe('what the learner reads', () => {
  it('states the judging line and the state, with a real empty state', () => {
    expect(html(React.createElement(JudgingLine, { assignment, t }))).toContain(
      assignment.judgingBasis,
    )
    expect(stateKey('draft')).toBe('l9.asg.draft')
    expect(stateKey('published')).toBe('l9.asg.published')
    expect(html(React.createElement(AssignmentList, { assignments: [], t }))).toContain(
      t.t('l9.asg.empty'),
    )
    const list = html(React.createElement(AssignmentList, { assignments: [assignment], t }))
    expect(list).toContain('Essay')
    expect(list).toContain(t.t('l9.asg.draft'))
  })
})

describe('the edit screen', () => {
  it('offers an edit action per assignment and states the lock', () => {
    const list = html(
      React.createElement(AssignmentList, { assignments: [assignment], t, onEdit: () => {} }),
    )
    expect(list).toContain(t.t('l9.asg.edit'))
    expect(list).toContain('Essay')
    const form = html(React.createElement(CourseAssignmentPanel, { courseId: 3 }))
    expect(form).toContain(t.t('l9.asg.points'))
    expect(form).toContain(t.t('l9.asg.zone'))
  })
})

describe('CourseAssignmentPanel', () => {
  it('renders nothing without a course, and shows the form and loading state with one', () => {
    expect(html(React.createElement(CourseAssignmentPanel, { courseId: null }))).toBe('')
    const en = html(React.createElement(CourseAssignmentPanel, { courseId: 3 }))
    expect(en).toContain(t.t('l9.asg.loading'))
    expect(en).toContain(t.t('l9.asg.points'))
    const ar = html(React.createElement(CourseAssignmentPanel, { courseId: 3, locale: 'ar' }))
    expect(ar).toContain('dir="rtl"')
  })
})
