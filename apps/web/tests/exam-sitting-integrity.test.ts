/**
 * The two panels the sitting screen grew, rendered (spec 24/15 ARE-174, ARE-177,
 * 24/18 ARE-196 to ARE-202, 24/72 ARE-540).
 *
 * The rules themselves are tested in `packages/core`; this file is the proof that
 * something renders them: the consent sheet lists what is collected and, itemised,
 * what is never collected, a decline is stated in plain words on the sitting, the
 * recorder says so when the browser has no speech, and the grader gets one level
 * control per criterion beside the answer.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))

import {
  IntegrityConsentSheet,
  IntegrityNotice,
  OralAnswerBox,
  OralGradingPanel,
  type OralAnswerView,
  type OralRubricView,
} from '@/components/exam-profiles/ExamSittingStudio'
import { en as sittingCatalog } from '../../../packages/core/src/i18n/catalogs/lanes/are-sitting'
import {
  DEFAULT_ORAL_RUBRIC,
  NEVER_COLLECTED,
  COLLECTED_SIGNALS,
} from '@learning-hub/core/exam-profiles'

/**
 * The component paints the catalog value for a key, not the key. The test names the key and
 * looks the value up, so a reworded line does not turn it red and a missing key does. Text
 * with a placeholder is matched up to the placeholder, and the markup escapes what a browser
 * would.
 */
const say = (key: string): string => {
  const value = sittingCatalog[key]
  if (value === undefined) throw new Error(`no catalog value for ${key}`)
  return value
    .split('{')[0]
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

const rubric: OralRubricView = {
  id: DEFAULT_ORAL_RUBRIC.id,
  titleEn: DEFAULT_ORAL_RUBRIC.titleEn,
  titleAr: DEFAULT_ORAL_RUBRIC.titleAr,
  criteria: DEFAULT_ORAL_RUBRIC.criteria.map((criterion) => ({
    id: criterion.id,
    labelEn: criterion.labelEn,
    labelAr: criterion.labelAr,
    weight: criterion.weight,
    levels: criterion.levels.map((level) => ({
      id: level.id,
      labelEn: level.labelEn,
      labelAr: level.labelAr,
      fraction: level.fraction,
    })),
  })),
}

const answer = (over: Partial<OralAnswerView> = {}): OralAnswerView => ({
  cardId: 4,
  sectionId: 'speaking',
  kind: 'recording',
  transcript: 'the answer, spoken',
  mediaRef: 'oral/9/4',
  durationMs: 30_000,
  retention: { kind: 'keep' },
  mark: null,
  graderId: null,
  comment: '',
  mediaDeletedAt: null,
  ...over,
})

describe('the disclosure before a sitting (ARE-540)', () => {
  let html = ''

  beforeEach(() => {
    html = renderToStaticMarkup(
      React.createElement(IntegrityConsentSheet, {
        disclosure: {
          mode: 'warn',
          collected: COLLECTED_SIGNALS.map((signal) => signal.key),
          neverCollected: NEVER_COLLECTED.map((signal) => signal.key),
          statement: { required: false, text: '' },
        },
        busy: false,
        onAnswer: () => {},
      }),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders the sheet with both answers', () => {
    expect(html).toContain('data-testid="exam-integrity-sheet"')
    expect(html).toContain(say('exam.integrity.consent.agree'))
    expect(html).toContain(say('exam.integrity.consent.decline'))
  })

  it('itemises what is never collected, one line each (ARE-540 rule 2)', () => {
    const list = html.slice(
      html.indexOf('data-testid="exam-integrity-never"'),
      html.indexOf('</ul>', html.indexOf('data-testid="exam-integrity-never"')),
    )
    for (const signal of NEVER_COLLECTED) {
      expect(list).toContain(say(signal.key))
    }
    expect(list.match(/<li/g)?.length).toBe(NEVER_COLLECTED.length)
  })

  it('names the mode it is asking about', () => {
    expect(html).toContain(say('exam.integrity.mode.warn'))
    expect(html).not.toContain(say('exam.integrity.mode.end'))
  })

  it('shows the statement only when the exam requires one', () => {
    expect(html).not.toContain(say('exam.integrity.statement.default'))
    const required = renderToStaticMarkup(
      React.createElement(IntegrityConsentSheet, {
        disclosure: {
          mode: 'end',
          collected: COLLECTED_SIGNALS.map((signal) => signal.key),
          neverCollected: NEVER_COLLECTED.map((signal) => signal.key),
          statement: { required: true, text: '' },
        },
        busy: false,
        onAnswer: () => {},
      }),
    )
    expect(required).toContain(say('exam.integrity.statement.default'))
    expect(required).toContain(say('exam.integrity.mode.end'))
  })
})

describe('what the sitting says once the learner answered (ARE-541)', () => {
  it('states a decline in plain words, with no persuasion', () => {
    const html = renderToStaticMarkup(
      React.createElement(IntegrityNotice, { consent: 'declined', summary: null }),
    )
    expect(html).toContain('data-testid="exam-integrity-notice"')
    expect(html).toContain(say('exam.integrity.declinedNotice'))
  })

  it('states the leave count and that signals are not proof', () => {
    const html = renderToStaticMarkup(
      React.createElement(IntegrityNotice, {
        consent: 'granted',
        summary: { leaves: 2, totalAwayMs: 28_000 },
      }),
    )
    expect(html).toContain(say('exam.integrity.notice.recording'))
    expect(html).toContain(say('exam.integrity.signalsNotProof'))
  })

  it('says nothing at all when no disclosure was asked', () => {
    const html = renderToStaticMarkup(
      React.createElement(IntegrityNotice, { consent: null, summary: null }),
    )
    expect(html).toBe('')
  })
})

describe('the recorder (ARE-174 rules 2 to 4)', () => {
  const box = (over: Partial<React.ComponentProps<typeof OralAnswerBox>> = {}) =>
    renderToStaticMarkup(
      React.createElement(OralAnswerBox, {
        question: { cardId: 4, prompt: 'Say the verse' },
        state: 'idle',
        transcript: '',
        retention: 'keep',
        mediaAvailable: false,
        saved: false,
        onStart: () => {},
        onStop: () => {},
        onTranscript: () => {},
        onRetention: () => {},
        onSave: () => {},
        onSpeak: () => {},
        ...over,
      }),
    )

  it('offers start, not stop, before anything is recorded', () => {
    const html = box()
    expect(html).toContain(say('exam.oral.record'))
    expect(html).not.toContain(say('exam.oral.stop'))
  })

  it('offers stop while recording and a re-record once a take exists', () => {
    expect(box({ state: 'recording' })).toContain(say('exam.oral.stop'))
    expect(box({ state: 'recorded', mediaAvailable: true })).toContain(say('exam.oral.rerecord'))
  })

  it('says speech is unavailable and offers typing instead (ARE-174 rule 3)', () => {
    const html = box({ state: 'unavailable' })
    expect(html).toContain('data-testid="exam-oral-unavailable"')
    expect(html).toContain(say('exam.oral.unavailable'))
    // The transcript field is still there: that is the fallback.
    expect(html).toContain(say('exam.oral.transcript'))
  })

  it('shows the retention choice before the first recording (ARE-178 rule 1)', () => {
    const html = box()
    expect(html).toContain(say('exam.oral.retention.keep'))
    expect(html).toContain(say('exam.oral.retention.afterGrading'))
    expect(html).toContain('aria-pressed="true"')
  })

  it('says the audio stays on the device, never in the row', () => {
    expect(box()).toContain(say('exam.oral.neverAudio'))
  })
})

describe('the grader (ARE-177, ARE-181)', () => {
  const panel = (answers: OralAnswerView[]) =>
    renderToStaticMarkup(
      React.createElement(OralGradingPanel, {
        answers,
        rubric,
        sectionName: () => 'Speaking',
        onGrade: () => {},
      }),
    )

  it('puts one level control per criterion beside the answer', () => {
    const html = panel([answer()])
    expect(html).toContain('data-testid="exam-oral-grading"')
    expect(html.match(/<select/g)?.length).toBe(rubric.criteria.length)
    expect(html).toContain('the answer, spoken')
    expect(html).toContain(say('exam.oral.grading.save'))
  })

  it('says so when the recording was deleted, and keeps the answer readable', () => {
    const html = panel([answer({ mediaRef: null, mediaDeletedAt: '2026-12-04T09:00:00.000Z' })])
    expect(html).toContain('data-testid="exam-oral-media-gone"')
    expect(html).toContain(say('exam.oral.grading.mediaGone'))
    expect(html).toContain('the answer, spoken')
  })

  it('shows an existing mark and says when criteria are unmarked', () => {
    const html = panel([
      answer({
        mark: {
          total: 0.8,
          maximum: 1,
          fraction: 0.8,
          missing: ['clarity'],
          picks: [{ criterionId: 'accuracy', levelId: 'strong', points: 0.8, comment: '' }],
        },
      }),
    ])
    expect(html).toContain('data-testid="exam-oral-mark"')
    expect(html).toContain(say('exam.oral.grading.incomplete'))
  })

  it('renders nothing at all for a sitting with no oral answers', () => {
    expect(panel([])).toBe('')
  })
})
