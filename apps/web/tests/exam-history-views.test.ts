/** Server render of the exam history view and a review line (ARE-282, ARE-283, ARE-040), English and Arabic. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  buildExamHeatmap,
  buildExamTimeline,
  type ExamHistoryRow,
  type ReviewLine,
} from '@learning-hub/core/exam-profiles'
import { ExamHistoryView } from '../src/components/exam-profiles/ExamHistoryStudio'
import { ReviewLineView } from '../src/components/exam-profiles/ExamReviewPanel'
import {
  ExamResumeView,
  type ResumeSitting,
} from '../src/components/exam-profiles/ExamResumeBanner'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const rows: ExamHistoryRow[] = [
  {
    id: 7,
    profileId: 1,
    status: 'submitted',
    startedAt: '2026-12-01T09:00:00Z',
    submittedAt: '2026-12-01T10:00:00Z',
    fraction: 0.8,
    passed: true,
  },
  {
    id: 6,
    profileId: 1,
    status: 'expired',
    startedAt: '2026-11-20T09:00:00Z',
    submittedAt: '2026-11-20T10:00:00Z',
    fraction: 0.2,
    passed: false,
  },
]
const data = {
  timeline: buildExamTimeline(rows),
  heatmap: buildExamHeatmap(rows, {
    nowMs: Date.parse('2026-12-02T12:00:00Z'),
    days: 30,
    examDays: ['2026-12-01'],
  }),
  count: rows.length,
}

describe('ExamHistoryView', () => {
  it.each(['en', 'ar'])('renders months, linked events and a labelled heatmap in %s', (locale) => {
    const { t } = createTranslator(locale)
    const out = html(React.createElement(ExamHistoryView, { data, t, locale }))
    expect(out).toContain('2026-12')
    expect(out).toContain('2026-11')
    expect(out).toContain('/exam-sim/sitting?attempt=7')
    expect(out).toContain(t('exam.history.heatmap'))
    // Every cell carries its own label, and the exam day says so in words.
    expect(out).toContain(
      `2026-12-01: ${t('exam.history.sittings', { count: 1 })} · ${t('exam.history.examDay')}`,
    )
    expect(out).toContain(t('exam.history.kind.expired'))
    expect(out).toContain('80%')
  })

  it('keeps the heatmap grid left to right so weeks read in date order, even in Arabic', () => {
    const { t } = createTranslator('ar')
    expect(html(React.createElement(ExamHistoryView, { data, t, locale: 'ar' }))).toContain('dir="ltr"')
  })

  it('has no missing translation keys in either language', () => {
    for (const locale of ['en', 'ar']) {
      const { t } = createTranslator(locale)
      for (const key of [
        'exam.history.title',
        'exam.history.subtitle',
        'exam.history.failed',
        'exam.history.empty',
        'exam.history.heatmap',
        'exam.history.showTable',
        'exam.history.showMap',
        'exam.history.day',
        'exam.history.count',
        'exam.history.examDay',
        'exam.history.filter',
        'exam.history.noneForFilter',
        'exam.history.kind.all',
        'exam.history.kind.started',
        'exam.history.kind.submitted',
        'exam.history.kind.expired',
        'exam.review.title',
        'exam.review.right',
        'exam.review.wrong',
        'exam.review.blank',
        'exam.review.yourAnswer',
        'exam.review.correctAnswer',
        'exam.review.accepted',
        'exam.review.noAnswer',
        'exam.review.late',
        'exam.review.failed',
        'exam.review.empty',
      ]) {
        expect(t(key), `${locale}:${key}`).not.toBe(key)
      }
    }
  })
})

const base: ReviewLine = {
  cardId: 1,
  sectionId: 's',
  type: 'mcq',
  prompt: 'Pick',
  options: ['a', 'b'],
  given: 0,
  answered: true,
  correct: false,
  correctIndex: 1,
  accepted: [],
  excluded: false,
  policyApplied: null,
}

describe('ReviewLineView', () => {
  it.each(['en', 'ar'])(
    'says wrong in words and marks both the pick and the key in %s',
    (locale) => {
      const { t } = createTranslator(locale)
      const out = html(React.createElement(ReviewLineView, { line: base, index: 1, t }))
      expect(out).toContain('data-state="wrong"')
      expect(out).toContain(t('exam.review.wrong'))
      expect(out).toContain(t('exam.review.yourAnswer'))
      expect(out).toContain(t('exam.review.correctAnswer'))
    },
  )

  it('shows a blank typed answer as not answered with the accepted answers', () => {
    const { t } = createTranslator('en')
    const line: ReviewLine = {
      ...base,
      type: 'typed',
      options: null,
      given: null,
      answered: false,
      correctIndex: null,
      accepted: ['كتاب', 'الكتاب'],
    }
    const out = html(React.createElement(ReviewLineView, { line, index: 2, t }))
    expect(out).toContain('data-state="blank"')
    expect(out).toContain(t('exam.review.noAnswer'))
    expect(out).toContain('كتاب / الكتاب')
  })

  it('states when an answer was kept out of the score for arriving late', () => {
    const { t } = createTranslator('en')
    expect(
      html(React.createElement(ReviewLineView, { line: { ...base, excluded: true }, index: 1, t })),
    ).toContain(t('exam.review.late'))
  })
})

const sitting = (over: Partial<ResumeSitting> = {}): ResumeSitting => ({
  attemptId: 5,
  profileId: 1,
  startedAt: '2026-12-02T10:00:00Z',
  remainingMs: 25 * 60_000,
  overdue: false,
  profileNameEn: 'Mock paper',
  profileNameAr: 'ورقة تجريبية',
  ...over,
})

describe('ExamResumeView', () => {
  it('renders nothing when no sitting is open', () => {
    const { t } = createTranslator('en')
    expect(
      html(
        React.createElement(ExamResumeView, {
          sittings: [],
          t,
          arabic: false,
          onDiscard: () => {},
        }),
      ),
    ).toBe('')
  })

  it.each([
    ['en', 'Mock paper', false],
    ['ar', 'ورقة تجريبية', true],
  ] as const)(
    'offers resume with minutes left and the profile name in %s',
    (locale, name, arabic) => {
      const { t } = createTranslator(locale)
      const out = html(
        React.createElement(ExamResumeView, {
          sittings: [sitting()],
          t,
          arabic,
          onDiscard: () => {},
        }),
      )
      expect(out).toContain(name)
      expect(out).toContain(t('exam.resume.timeLeft', { minutes: 25 }))
      expect(out).toContain('/exam-sim/sitting?attempt=5')
      expect(out).toContain(t('exam.resume.resume'))
      expect(out).toContain(t('exam.resume.discard'))
      // The destructive confirmation is not shown until asked for.
      expect(out).not.toContain(t('exam.resume.discardConfirm'))
    },
  )

  it('says time is up and offers to open and submit, not to resume', () => {
    const { t } = createTranslator('en')
    const out = html(
      React.createElement(ExamResumeView, {
        sittings: [sitting({ overdue: true, remainingMs: 0 })],
        t,
        arabic: false,
        onDiscard: () => {},
      }),
    )
    expect(out).toContain(t('exam.resume.overdue'))
    expect(out).toContain(t('exam.resume.open'))
    expect(out).not.toContain(`>${t('exam.resume.resume')}<`)
  })

  it('shows the failure notice when a discard did not go through', () => {
    const { t } = createTranslator('en')
    expect(
      html(
        React.createElement(ExamResumeView, {
          sittings: [sitting()],
          t,
          arabic: false,
          onDiscard: () => {},
          failed: true,
        }),
      ),
    ).toContain(t('exam.resume.discardFailed'))
  })

  it('has every resume and filter key in both languages', () => {
    for (const locale of ['en', 'ar']) {
      const { t } = createTranslator(locale)
      for (const key of [
        'exam.resume.title',
        'exam.resume.timeLeft',
        'exam.resume.overdue',
        'exam.resume.resume',
        'exam.resume.open',
        'exam.resume.discard',
        'exam.resume.discardConfirm',
        'exam.resume.discardYes',
        'exam.resume.keep',
        'exam.resume.discardFailed',
        'exam.history.profile',
        'exam.history.allProfiles',
      ])
        expect(t(key), `${locale}:${key}`).not.toBe(key)
    }
  })
})
