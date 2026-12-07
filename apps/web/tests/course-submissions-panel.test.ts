/** Server render and helpers for the submission panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
// The lane's own copy, read directly: this test answers "is the wording there in both locales",
// which does not depend on which subset a route happened to register.
import { en as enLane } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'
import { ar as arLane } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social.ar'
import {
  CourseSubmissionPanel,
  ReceiptCard,
  submissionErrorKey,
} from '../src/components/CourseSubmissionPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

describe('submissionErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(submissionErrorKey('empty')).toBe('l9.sub.err.empty')
    expect(submissionErrorKey('too_long')).toBe('l9.sub.err.long')
    expect(submissionErrorKey('too_large')).toBe('l9.sub.err.files')
    expect(submissionErrorKey(undefined)).toBe('l9.sub.err.generic')
  })

  it('words every refusal code the routes can send, in both locales', () => {
    // The codes the submission and assignment routes put on the wire. A code that falls through to
    // the generic line tells a person to try again when trying again cannot work.
    const codes = [
      'assignment_closed',
      'turn_in.exists',
      'submission.opened',
      'submission.consent',
      'submission.private',
      'submission.withdrawn',
      'submission_too_large',
      'split',
      'split.members',
      'split.weights',
      'submission.teacher_only',
      'submission.members_only',
    ]
    for (const [locale, lane] of [
      ['en', enLane],
      ['ar', arLane],
    ] as const) {
      for (const code of codes) {
        const key = submissionErrorKey(code)
        const text = lane[key] ?? ''
        expect(key, `${code} must not fall through to the generic line`).not.toBe(
          'l9.sub.err.generic',
        )
        expect(text, `${locale} ${code} has no copy`).not.toBe('')
        expect(text.trim().length, `${locale} ${code} is empty`).toBeGreaterThan(0)
      }
    }
  })
})

describe('ReceiptCard', () => {
  it('shows the reference, the facts and the late mark', () => {
    const late = html(
      React.createElement(ReceiptCard, {
        receipt: {
          reference: 'AB12-CD34',
          line: 'AB12-CD34 · submitted · checksum abcdef12',
          late: true,
        },
        t,
      }),
    )
    expect(late).toContain('AB12-CD34')
    expect(late).toContain(t.t('l9.sub.late'))
    const onTime = html(
      React.createElement(ReceiptCard, {
        receipt: { reference: 'EF56-GH78', line: 'x', late: false },
        t,
      }),
    )
    expect(onTime).toContain(t.t('l9.sub.onTime'))
  })
})

describe('CourseSubmissionPanel', () => {
  it('renders nothing without an assignment, and shows the composer with one', () => {
    expect(html(React.createElement(CourseSubmissionPanel, { assignmentId: null }))).toBe('')
    const en = html(React.createElement(CourseSubmissionPanel, { assignmentId: 7 }))
    expect(en).toContain(t.t('l9.sub.loading'))
    expect(en).toContain(t.t('l9.sub.intro'))
    const ar = html(React.createElement(CourseSubmissionPanel, { assignmentId: 7, locale: 'ar' }))
    expect(ar).toContain('dir="rtl"')
  })
})
