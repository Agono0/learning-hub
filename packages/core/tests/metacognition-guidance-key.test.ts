/**
 * The calibration guidance crosses to the card as a key (#3351, #4008).
 *
 * `evaluateMetacognitiveProfile` chose one of five English sentences and handed it to the card, which
 * printed it verbatim - so the Arabic review page showed an English paragraph inside an Arabic
 * callout, and the sentence's final period landed at the start of the line because English prose
 * inherits the paragraph's right-to-left direction.
 *
 * The report carries `guidanceKey` now, chosen where the sentence is chosen. It cannot be derived
 * from `status`: the empty cohort and the well-calibrated cohort share `expertly_calibrated` and not
 * a sentence, which is why the key is a field rather than a lookup.
 */
import { describe, expect, it } from 'vitest'
import { evaluateMetacognitiveProfile, type JudgmentOfLearning } from '../src/metacognition'
import { en } from '../src/i18n/catalogs/lanes/a11-metacognition'
import { ar } from '../src/i18n/catalogs/lanes/a11-metacognition.ar'

function trial(confidence: number, outcome: number): JudgmentOfLearning {
  return { cardId: 1, confidence, outcome }
}

describe('the calibration guidance key', () => {
  it('names the empty cohort, which shares its status with the calibrated one', () => {
    const empty = evaluateMetacognitiveProfile([])
    expect(empty.status).toBe('expertly_calibrated')
    expect(empty.guidanceKey).toBe('mtc.calib.guidance.empty')

    const aligned = evaluateMetacognitiveProfile([
      trial(0.8, 1),
      trial(0.8, 1),
      trial(0.8, 0),
      trial(0.8, 1),
    ])
    expect(aligned.status).toBe('expertly_calibrated')
    expect(aligned.guidanceKey).toBe('mtc.calib.guidance.aligned')
    expect(aligned.guidanceKey).not.toBe(empty.guidanceKey)
  })

  it('names each biased cohort by its own key', () => {
    const fluency = evaluateMetacognitiveProfile([
      trial(0.95, 0),
      trial(0.95, 0),
      trial(0.95, 0),
      trial(0.95, 1),
    ])
    expect(fluency.status).toBe('fluency_illusion')
    expect(fluency.guidanceKey).toBe('mtc.calib.guidance.fluency-illusion')

    const under = evaluateMetacognitiveProfile([
      trial(0.2, 1),
      trial(0.2, 1),
      trial(0.2, 1),
      trial(0.2, 1),
    ])
    expect(under.status).toBe('underconfident')
    expect(under.guidanceKey).toBe('mtc.calib.guidance.underconfident')
  })

  it('hands out keys that exist in both catalogs, and the English value is the old sentence', () => {
    const reports = [
      evaluateMetacognitiveProfile([]),
      evaluateMetacognitiveProfile([trial(0.8, 1), trial(0.8, 0)]),
      evaluateMetacognitiveProfile([trial(0.95, 0), trial(0.95, 0)]),
      evaluateMetacognitiveProfile([trial(0.2, 1), trial(0.2, 1)]),
    ]
    for (const report of reports) {
      expect(en[report.guidanceKey], report.guidanceKey).toBeTruthy()
      expect(ar[report.guidanceKey], report.guidanceKey).toBeTruthy()
    }
    // The English catalog holds the sentence core used to return, word for word.
    expect(en['mtc.calib.guidance.fluency-illusion']).toBe(reports[2]!.guidance)
  })
})
