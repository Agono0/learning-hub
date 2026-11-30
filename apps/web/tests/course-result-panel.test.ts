/** Server render and helpers for the learner result panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { CourseResultPanel, ResultCard, resultErrorKey } from '../src/components/CourseResultPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const result = {
  submissionId: 1,
  released: true,
  mark: 16,
  maximum: 20,
  band: 'Ready',
  criteria: [{ criterionId: 'accuracy', level: 'good', points: 12, note: 'The scale is right.' }],
  overallNote: 'Tidy.',
  releaseDate: '3 Nov 2026',
  history: [{ previousTotal: 14, newTotal: 16, at: 2, reason: 'second read' }],
  heldReason: null,
  passState: 'passed' as const,
}

describe('resultErrorKey', () => {
  it('maps a missing result and falls back plainly', () => {
    expect(resultErrorKey('not_found')).toBe('l9.result.err.missing')
    expect(resultErrorKey(undefined)).toBe('l9.result.err.generic')
  })
})

describe('ResultCard', () => {
  it('shows the mark, band, criteria, notes and the correction', () => {
    const out = html(React.createElement(ResultCard, { result }))
    expect(out).toContain('16')
    expect(out).toContain('Ready')
    expect(out).toContain('The scale is right.')
    expect(out).toContain('3 Nov 2026')
    expect(out).toContain('second read')
    expect(out.toLowerCase()).not.toContain('average')
  })
})

describe('CourseResultPanel', () => {
  it('renders nothing without a submission, and mirrors in Arabic', () => {
    expect(html(React.createElement(CourseResultPanel, { submissionId: null }))).toBe('')
    const en = html(React.createElement(CourseResultPanel, { submissionId: 1 }))
    expect(en).toContain(t.t('l9.result.loading'))
    expect(en).toContain(t.t('l9.result.intro'))
    const ar = html(React.createElement(CourseResultPanel, { submissionId: 1, locale: 'ar' }))
    expect(ar).toContain('dir="rtl"')
  })
})
