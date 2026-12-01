/** Server render and helpers for the grading panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CourseGradingPanel,
  FeedbackCard,
  gradingErrorKey,
  type FeedbackView,
} from '../src/components/CourseGradingPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const feedback: FeedbackView = {
  submissionId: 1,
  picks: [
    { criterionId: 'accuracy', level: 'good', points: 12 },
    { criterionId: 'clarity', level: 'fair', points: 4 },
  ],
  notes: [{ criterionId: 'accuracy', note: 'The scale is right.' }],
  overallNote: 'Tidy work.',
  total: 16,
  arithmetic: 'accuracy good 12 + clarity fair 4 = 16',
  releasedAt: 1,
  readAt: null,
  visible: true,
}

describe('gradingErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(gradingErrorKey('orphan_note')).toBe('l9.grade.err.orphan')
    expect(gradingErrorKey('not_a_teacher')).toBe('l9.grade.err.role')
    expect(gradingErrorKey('already_requested')).toBe('l9.grade.err.requested')
    expect(gradingErrorKey(undefined)).toBe('l9.grade.err.generic')
  })
})

describe('FeedbackCard', () => {
  it('attaches each note to its criterion and shows the total with its arithmetic', () => {
    const out = html(React.createElement(FeedbackCard, { feedback, t }))
    expect(out).toContain('accuracy')
    expect(out).toContain('The scale is right.')
    expect(out).toContain('16')
    expect(out).toContain('accuracy good 12 + clarity fair 4 = 16')
    expect(out).toContain('Tidy work.')
  })
})

describe('CourseGradingPanel', () => {
  it('renders nothing without a submission, and mirrors in Arabic', () => {
    expect(
      html(React.createElement(CourseGradingPanel, { submissionId: null, courseId: null })),
    ).toBe('')
    const en = html(React.createElement(CourseGradingPanel, { submissionId: 3, courseId: 1 }))
    expect(en).toContain(t.t('l9.grade.loading'))
    expect(en).toContain(t.t('l9.grade.intro'))
    const ar = html(
      React.createElement(CourseGradingPanel, { submissionId: 3, courseId: 1, locale: 'ar' }),
    )
    expect(ar).toContain('dir="rtl"')
  })
})
