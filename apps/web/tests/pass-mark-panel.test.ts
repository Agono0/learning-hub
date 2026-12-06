/** Server render of the pass mark panel (LMS-027, LMS-225). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { PassMarkHistory, PassMarkPanel, PassMarkSummary } from '../src/components/PassMarkPanel'
import { copy } from './support/copy'
const en = createTranslator('en').t

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

describe('PassMarkPanel', () => {
  it('states the mark in force, where it comes from, and what a change does', () => {
    const out = html(
      React.createElement(PassMarkSummary, {
        v: { hasExam: true, specMark: 0.8, ownMark: 0.725, effective: 0.725, history: [] },
        t,
      }),
    )
    expect(out).toContain(copy('l9.pm.now', { mark: '72.5%' }))
    expect(out).toContain(copy('l9.pm.own', { spec: '80%' }))
    expect(out).toContain(en('l9.pm.effect'))
  })

  it('says a course with no mark shows scores only', () => {
    const out = html(
      React.createElement(PassMarkSummary, {
        v: { hasExam: true, specMark: null, ownMark: null, effective: null, history: [] },
        t,
      }),
    )
    expect(out).toContain('scores only')
  })

  it('lists a change with both values and the certificate count', () => {
    const out = html(
      React.createElement(PassMarkHistory, {
        rows: [{ at: Date.UTC(2026, 11, 1), before: 0.8, after: 0.9, certificatesBelow: 3 }],
        t,
      }),
    )
    expect(out).toContain('80% to 90%')
    expect(out).toContain('3 certificates under the new mark')
  })

  it('renders loading first, mirrored in Arabic', () => {
    expect(html(React.createElement(PassMarkPanel, { courseId: 1, locale: 'ar' }))).toContain(
      'dir="rtl"',
    )
  })
})
