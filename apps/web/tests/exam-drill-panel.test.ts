/**
 * The drill button on a closed sitting's review, and the insights panels above
 * it (spec ARE-145/146/407/408/409).
 *
 * The panel is the only place a learner can turn "this section cost me marks"
 * into a timed drill, and the request it sends is the whole contract: a wrong
 * `fromAttemptId` drills the wrong paper, and an empty `deckIds` tells the
 * server "no deck" where a missing one tells it "choose for me". So the payload
 * is tested directly, and the panel is rendered so the buttons exist at all and
 * a section with no questions never offers one.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'

const push = vi.fn()

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
vi.mock('@tanstack/react-query', () => ({
  useMutation: () => ({ mutate: vi.fn(), isPending: false }),
}))
vi.mock('@/lib/transport', () => ({
  apiSend: vi.fn(),
  HubApiError: class HubApiError extends Error {
    code?: string
    detail?: unknown
  },
}))
// A value, not a [value, setter] pair - see the note in exam-recent-sittings.test.ts.
vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: () => 'en',
  // The panel formats its times through formatAppElapsed, which reads the settings directly, so the
  // stub has to answer that too: without it the render throws instead of formatting in English.
  readStoredSetting: () => 'en',
}))

import {
  ChangesPanel,
  DrillPanel,
  TimeUsePanel,
  drillRequest,
} from '../src/components/exam-profiles/ExamAttemptInsights'

const t = createTranslator('en').t
const html = (el: React.ReactElement) => renderToStaticMarkup(el).replace(/<!-- -->/g, '')

describe('drillRequest', () => {
  it('posts the attempt and section it was given', () => {
    const req = drillRequest(41, { sectionId: 'quant' })
    expect(req.url).toBe('/api/exam-attempts/drill')
    expect(req.method).toBe('POST')
    expect(req.body).toEqual({ fromAttemptId: 41, sectionId: 'quant' })
  })

  it('leaves deckIds out entirely when the learner has not picked decks', () => {
    const req = drillRequest(41, { sectionId: 'quant' })
    expect('deckIds' in req.body).toBe(false)
  })

  it('leaves deckIds out when the list is empty, rather than sending none', () => {
    const req = drillRequest(41, { sectionId: 'quant', deckIds: [] })
    expect('deckIds' in req.body).toBe(false)
  })

  it('sends the decks the learner chose', () => {
    const req = drillRequest(7, { sectionId: 'verbal', deckIds: [3, 9] })
    expect(req.body).toEqual({ fromAttemptId: 7, sectionId: 'verbal', deckIds: [3, 9] })
  })
})

describe('DrillPanel', () => {
  const sections = [
    { id: 'quant', name: 'Quantitative', questions: 20 },
    { id: 'verbal', name: 'Verbal', questions: 0 },
  ]

  it('offers a drill for the sections that still have questions', () => {
    const out = html(React.createElement(DrillPanel, { attemptId: 12, sections, t }))
    expect(out).toContain('data-testid="exam-drill"')
    expect(out).toContain(t('exam.insights.drillStart', { name: 'Quantitative' }))
    expect(out).not.toContain(t('exam.insights.drillStart', { name: 'Verbal' }))
    expect(out.match(/<button/g)?.length).toBe(1)
  })

  it('renders nothing at all when no section has a question left', () => {
    const out = renderToStaticMarkup(
      React.createElement(DrillPanel, {
        attemptId: 12,
        sections: [{ id: 'verbal', name: 'Verbal', questions: 0 }],
        t,
      }),
    )
    expect(out).toBe('')
  })
})

describe('insight panels', () => {
  it('says the clock was not recorded instead of showing zeros', () => {
    const out = html(
      React.createElement(TimeUsePanel, {
        arabicUi: false,
        t,
        timeUse: {
          recorded: false,
          timedQuestions: 0,
          totalQuestions: 20,
          recordedMs: 0,
          elapsedMs: null,
          accountedShare: null,
          sections: [],
          slowest: [],
        },
      }),
    )
    expect(out).toContain(t('exam.insights.timeMissing'))
    expect(out).not.toContain('0%')
  })

  it('shows a recorded section with its own clock', () => {
    const out = html(
      React.createElement(TimeUsePanel, {
        arabicUi: false,
        t,
        timeUse: {
          recorded: true,
          timedQuestions: 2,
          totalQuestions: 2,
          recordedMs: 90_000,
          elapsedMs: 120_000,
          accountedShare: 0.75,
          sections: [
            {
              id: 'quant',
              nameEn: 'Quantitative',
              nameAr: 'كمي',
              questions: 2,
              timed: 2,
              answered: 2,
              correct: 1,
              recordedMs: 90_000,
              wrongMs: 60_000,
              rightMs: 30_000,
              clockMs: 60_000,
              overrun: true,
              pace: 'steady',
              averageMs: 45_000,
            },
          ],
          slowest: [],
        },
      }),
    )
    expect(out).toContain('Quantitative')
    expect(out).toContain('1:30')
    expect(out).toContain(t('exam.insights.sectionOverrun'))
  })

  it('states what a rushed section did, and never why', () => {
    const out = html(
      React.createElement(TimeUsePanel, {
        arabicUi: false,
        t,
        timeUse: {
          recorded: true,
          timedQuestions: 2,
          totalQuestions: 2,
          recordedMs: 40_000,
          elapsedMs: 60_000,
          accountedShare: 0.66,
          sections: [
            {
              id: 'quant',
              nameEn: 'Quantitative',
              nameAr: 'كمي',
              questions: 2,
              timed: 2,
              answered: 2,
              correct: 1,
              recordedMs: 40_000,
              wrongMs: 20_000,
              rightMs: 20_000,
              clockMs: 300_000,
              overrun: false,
              pace: 'rushed',
              averageMs: 20_000,
            },
          ],
          slowest: [],
        },
      }),
    )
    expect(out).toContain(t('exam.insights.paceRushed'))
    expect(out).not.toContain(t('exam.insights.paceStalled'))
  })

  it('counts the answers that were changed and how they ended', () => {
    const out = html(
      React.createElement(ChangesPanel, {
        t,
        changes: {
          recorded: true,
          changedAnswers: 4,
          endedRight: 3,
          endedWrong: 1,
          endedBlank: 0,
          endedExcluded: 0,
          untouched: 16,
        },
      }),
    )
    expect(out).toContain(t('exam.insights.changesSummary', { count: 4, right: 3, wrong: 1 }))
  })
})
