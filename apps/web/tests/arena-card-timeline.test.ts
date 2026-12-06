import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l10a-arena-economy'
import {
  attemptTitle,
  speedTrendLabel,
  type CardTimelinePayload,
} from '../src/components/arena/CardTimeline'
import { createAppTranslator } from '../src/lib/app-translator'

/** The English translator: the assertions below read the catalog's English text. */
const t = createAppTranslator('en', 'latn').t

/**
 * The copy in these assertions comes from the lane, not from a literal: the test says which key a
 * state maps to, and the catalog stays the only place the words live. Two helpers keep the
 * comparison honest - the translator isolates interpolated values, so the marks come off before
 * comparing, and a template is rendered with the params the call site passes.
 */
const strip = (s: string) => s.replace(/[\u2068\u2069]/g, '')
const render = (template: string, params: Record<string, string | number>) =>
  strip(template.replace(/\{(\w+)\}/g, (_, key: string) => String(params[key] ?? '')))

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
    expect(speedTrendLabel('faster', t)).toBe(en['arena.timeline.faster'])
    expect(speedTrendLabel('slower', t)).toBe(en['arena.timeline.slower'])
    expect(speedTrendLabel('steady', t)).toBe(en['arena.timeline.steady'])
    expect(speedTrendLabel('unknown', t)).toBe(en['arena.timeline.unknownTrend'])
  })
})

describe('attemptTitle', () => {
  it('names the run, attempt, grade and time', () => {
    expect(strip(attemptTitle(attempt(), t))).toBe(
      render(en['arena.timeline.attempt'], {
        run: 2,
        attempt: 3,
        grade: en['arena.timeline.grade.good'],
        seconds: '2.5',
      }),
    )
  })
  it('flags confident misses', () => {
    expect(strip(attemptTitle(attempt({ grade: 1, overconfident: true }), t))).toBe(
      render(en['arena.timeline.attemptMiss'], {
        run: 2,
        attempt: 3,
        grade: en['arena.timeline.grade.again'],
        seconds: '2.5',
      }),
    )
  })
  it('survives an unknown grade', () => {
    expect(attemptTitle(attempt({ grade: 9 }), t)).toContain(en['arena.timeline.unknown'])
  })
})
