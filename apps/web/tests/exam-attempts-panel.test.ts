/** Server render of the attempts list and review (LMS-224 to LMS-226). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { AttemptList, ExamAttemptsPanel, ReviewList } from '../src/components/ExamAttemptsPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const rows = [
  {
    id: 2,
    score: 0.9,
    passed: true,
    takenAt: '2026-06-02T10:00:00.000Z',
    label: 'best_and_latest' as const,
    reviewAvailable: true,
  },
  {
    id: 1,
    score: 0.5,
    passed: false,
    takenAt: '2026-06-01T10:00:00.000Z',
    label: null,
    reviewAvailable: false,
  },
]

describe('AttemptList', () => {
  it('shows score, pass state, the pass mark and the label', () => {
    const out = html(React.createElement(AttemptList, { attempts: rows, passMark: 0.8, t }))
    expect(out).toContain('90%')
    expect(out).toContain('Passed')
    expect(out).toContain('pass mark 80%')
    expect(out).toContain('Best and latest')
    expect(out).toContain(t.t('l9.exam.reviewExpired'))
  })

  it('shows a score only, never pass or fail, when there is no pass mark', () => {
    const out = html(React.createElement(AttemptList, { attempts: rows, passMark: null, t }))
    expect(out).toContain(t.t('l9.exam.scoreOnly'))
    expect(out).not.toContain('Not passed')
  })

  it('has a real empty state', () => {
    expect(html(React.createElement(AttemptList, { attempts: [], passMark: 0.8, t }))).toContain(
      t.t('l9.exam.none'),
    )
  })
})

describe('ReviewList and panel', () => {
  it('shows a partial fraction and a removed question', () => {
    const out = html(
      React.createElement(ReviewList, {
        lines: [
          { index: 0, status: 'partial', fraction: 0.5 },
          { index: 1, status: 'removed' },
        ],
        t,
      }),
    )
    expect(out).toContain('Question 1: partly correct (50%)')
    expect(out).toContain('Question 2: removed from the exam since')
  })

  it('renders a title and loading state', () => {
    const out = html(React.createElement(ExamAttemptsPanel, { courseId: 1 }))
    expect(out).toContain(t.t('l9.exam.title'))
    expect(out).toContain(t.t('l9.exam.loading'))
  })
})
