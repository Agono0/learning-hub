import { describe, expect, it } from 'vitest'
import {
  attemptTitle,
  speedTrendLabel,
  type CardTimelinePayload,
} from '../src/components/arena/CardTimeline'
import { createAppTranslator } from '../src/lib/app-translator'

/** The English translator: the assertions below read the catalog's English text. */
const t = createAppTranslator('en', 'latn').t

const attempt = (
  over: Partial<CardTimelinePayload['attempts'][number]> = {},
): CardTimelinePayload['attempts'][number] => ({
  run: 2,
  attempt: 3,
  grade: 3,
  confidence: 0,
  timeMs: 2500,
  correct: true,
  overconfident: false,
  ...over,
})

describe('speedTrendLabel', () => {
  it('labels every trend', () => {
    expect(speedTrendLabel('faster', t)).toBe('Getting faster')
    expect(speedTrendLabel('slower', t)).toBe('Getting slower')
    expect(speedTrendLabel('steady', t)).toBe('Steady pace')
    expect(speedTrendLabel('unknown', t)).toContain('Not enough')
  })
})

describe('attemptTitle', () => {
  it('names the run, attempt, grade and time', () => {
    expect(attemptTitle(attempt(), t)).toBe('Run 2, attempt 3: Good in 2.5s')
  })
  it('flags confident misses', () => {
    expect(attemptTitle(attempt({ grade: 1, overconfident: true }), t)).toBe(
      'Run 2, attempt 3: Again in 2.5s (confident miss)',
    )
  })
  it('survives an unknown grade', () => {
    expect(attemptTitle(attempt({ grade: 9 }), t)).toContain('Unknown')
  })
})
