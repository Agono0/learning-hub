/**
 * The flow card's copy cannot drift from the engine's (#5812).
 *
 * `evaluateFlowState` returns one finished English sentence per zone, and the panel translates that
 * sentence by zone instead of rendering core's string, so an Arabic screen reads Arabic. The risk a
 * translation introduces is drift: core rewords a recommendation and the screen keeps the old
 * wording in every language.
 *
 * So this evaluates each zone through the real engine and compares the result to the lane's English
 * value, which is why it fails when core's sentence changes and not only when the catalog does.
 * Whoever rewords a recommendation has to look at the Arabic in the same change.
 */
import { describe, expect, it } from 'vitest'
import { evaluateFlowState } from '@learning-hub/core/flow'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/foc-flow-readiness'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/foc-flow-readiness.ar'

const ARABIC = /[\u0600-\u06FF]/

/** One telemetry per zone, each landing in its own branch of the engine's decision. */
const CASES = [
  {
    zone: 'flow',
    telemetry: { accuracy: 0.85, elapsedFocusMinutes: 20 },
    key: 'flow.zone.flow.recommendation',
  },
  {
    zone: 'boredom',
    telemetry: { accuracy: 0.97, averageLatencyMs: 800, expectedLatencyMs: 3000, elapsedFocusMinutes: 20 },
    key: 'flow.zone.boredom.recommendation',
  },
  {
    zone: 'anxiety',
    telemetry: { accuracy: 0.5, elapsedFocusMinutes: 20 },
    key: 'flow.zone.anxiety.recommendation',
  },
  {
    zone: 'fatigue',
    telemetry: { accuracy: 0.9, elapsedFocusMinutes: 90 },
    key: 'flow.zone.fatigue.recommendation',
  },
] as const

describe('flow-readiness copy against the engine', () => {
  for (const { zone, telemetry, key } of CASES) {
    it(`carries core's ${zone} sentence, and an Arabic one`, () => {
      const evaluation = evaluateFlowState({ ...telemetry })
      expect(evaluation.zone, 'the case lands in its zone').toBe(zone)
      // The English value is core's sentence, word for word. This is the drift guard: change the
      // recommendation in `packages/core/src/flow` and this line is what goes red.
      expect(en[key]).toBe(evaluation.recommendation)
      // And the Arabic is a translation, not the English value copied across.
      expect(ARABIC.test(ar[key]), `${key} is Arabic`).toBe(true)
      expect(ar[key]).not.toBe(en[key])
    })
  }
})
