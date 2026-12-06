/** Server render of the learner record (LMS-200, LMS-206). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  LearnerRecordPanel,
  KeepsPointer,
  RecordBody,
  windowLine,
  type CourseRecordRow,
} from '../src/components/LearnerRecordPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const base: CourseRecordRow = {
  courseTitle: 'Drawing',
  enrolled: true,
  accessEndedAt: 0,
  endReason: 'withdrawn',
  retention: { phase: 'readable', expiresAt: Date.UTC(2027, 0, 5), daysLeft: 20 },
  windowDays: 365,
  warningDue: false,
  certificate: { code: 'ABCD234567', issuedAt: '2026-01-01' },
  submissions: [
    {
      id: 1,
      assignmentTitle: 'Still life',
      reference: 'REF1',
      versionNo: 1,
      submittedAt: 0,
      text: 'my work',
      files: [],
      removedFromCourse: true,
      feedback: { total: 8, overallNote: 'Good', releasedAt: 1 },
      corrections: [{ previousTotal: 7, newTotal: 8, reason: 'rubric', at: 2 }],
    },
  ],
}

describe('RecordBody', () => {
  it('states the window as a date, and shows a removed submission with the correction', () => {
    const out = html(React.createElement(RecordBody, { rec: base, t }))
    expect(out).toContain('1/5/2027')
    expect(out).toContain('20 days left')
    expect(out).toContain(t.t('l9.rec.removed'))
    expect(out).toContain('Mark corrected from 7 to 8. Reason: rubric')
    expect(out).toContain('ABCD234567')
  })

  it('says feedback is not released yet, and shows a real empty state', () => {
    const noFb = { ...base, submissions: [{ ...base.submissions[0]!, feedback: null }] }
    expect(html(React.createElement(RecordBody, { rec: noFb, t }))).toContain(
      t.t('l9.rec.noFeedback'),
    )
    expect(
      html(React.createElement(RecordBody, { rec: { ...base, submissions: [] }, t })),
    ).toContain(t.t('l9.rec.empty'))
  })

  it('words the expired and active windows differently', () => {
    expect(
      windowLine({ ...base, retention: { phase: 'expired', expiresAt: 0 } }, t, 'en'),
    ).toContain('no longer kept')
    expect(windowLine({ ...base, retention: { phase: 'active' } }, t, 'en')).toContain('365 days')
  })
})

describe('KeepsPointer and panel', () => {
  it('points at the one list of what is never kept, and does not repeat it', () => {
    const out = html(React.createElement(KeepsPointer, { t }))
    expect(out).toContain(t.t('l9.keep.title'))
    expect(out).not.toContain('No prediction of your ability.')
    expect(out).not.toContain('No comparison between learners.')
  })

  it('renders the title, a loading state and the pointer to the never-kept section', () => {
    const out = html(React.createElement(LearnerRecordPanel, { courseId: 1 }))
    expect(out).toContain(t.t('l9.rec.title'))
    expect(out).toContain(t.t('l9.rec.loading'))
    expect(out).toContain('keeps-pointer')
  })
})

describe('authored fields resolve their own direction (#3293)', () => {
  it('puts dir="auto" on the title, submission text, file names and feedback note', () => {
    const rec: CourseRecordRow = {
      ...base,
      submissions: [
        {
          ...base.submissions[0]!,
          text: 'I spaced my reviews.',
          files: [{ name: 'notes.pdf' } as CourseRecordRow['submissions'][number]['files'][number]],
          feedback: { total: 8, overallNote: 'Good work.', releasedAt: 1 },
        },
      ],
    }
    const out = html(React.createElement(RecordBody, { rec, t: createTranslator('ar') }))
    for (const text of ['Still life', 'I spaced my reviews.', 'notes.pdf', 'Good work.']) {
      expect(out, text).toMatch(new RegExp(`dir="auto"[^>]*>${text.replace('.', '\\.')}<`))
    }
  })
})
