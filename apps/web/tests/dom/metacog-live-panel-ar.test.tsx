/**
 * The live calibration panel speaks the reader's language.
 *
 * The panel carried its accessible name, its heading, its six status words, the reload control, the
 * loading line, the not-enough-data state, the four metric labels and the two counted lines. On an
 * Arabic screen it arrived in English under an Arabic shell.
 *
 * One part is still English and is not this branch's to change: the recommendation sentences come
 * from the core evaluator as finished English strings, so the panel prints what it is handed.
 */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { MIN_CALIBRATION_TRIALS } from '@learning-hub/core/metacognition'

import { MetacognitiveCalibrationLivePanel } from '../../src/ui/MetacognitiveCalibrationLivePanel'
import { ar as metaAr } from '@learning-hub/core/i18n/catalogs/lanes/a11-metacognition.ar'
import { en as metaEn } from '@learning-hub/core/i18n/catalogs/lanes/a11-metacognition'

const profile = {
  status: 'mild_overconfidence' as const,
  metacognitiveCalibrationIndex: 62,
  brierScore: 0.214,
  murphyDecomposition: { overallBrier: 0.214, reliability: 0.03, resolution: 0.08, uncertainty: 0.25 },
  goodmanKruskalGamma: 0.41,
  absoluteOverconfidenceBias: 0.17,
  overallAccuracy: 0.71,
  meanConfidence: 0.88,
  calibrationBins: [],
  hypercorrectionOpportunityRate: 0.3,
  hypercorrectionCount: 2,
  sampleSize: 12,
  dominantCognitiveIllusion: null,
  recommendations: [],
}

/** The CLDR category Arabic uses for a count, so the test reads the branch the message will take. */
function arCategory(n: number): string {
  if (n === 0) return 'zero'
  if (n === 1) return 'one'
  if (n === 2) return 'two'
  const m = n % 100
  if (m >= 3 && m <= 10) return 'few'
  if (m >= 11 && m <= 99) return 'many'
  return 'other'
}

/** One plural branch of an ICU message, with the `#` placeholder taken out. */
function branch(message: string, category: string): string {
  return (message.match(new RegExp(`${category}\\s*\\{([^{}]*)\\}`))?.[1] ?? '').replace('#', '').trim()
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('says it is reading the log in Arabic', () => {
  render(<MetacognitiveCalibrationLivePanel state={{ kind: 'loading' }} />)

  expect(screen.getByLabelText(metaAr['a11.calibration.live.aria'])).toBeTruthy()
  expect(screen.getByText(metaAr['metacog.live.title'])).toBeTruthy()
  expect(screen.getByText(metaAr['metacog.live.loading'])).toBeTruthy()
  expect(document.body.textContent ?? '').not.toContain(metaEn['metacog.live.loading'])
})

it('shows the sample floor in Arabic, with the review count pluralised', () => {
  render(
    <MetacognitiveCalibrationLivePanel
      state={{ kind: 'ready', profile, sampleSize: 1, drillCount: 0 }}
    />,
  )

  expect(screen.getByText(metaAr['metacog.live.notEnough'])).toBeTruthy()
  // The branch the message will take is derived from the floor, then read out of the message.
  const floor = metaAr['metacog.live.sampleFloor']
  expect(document.body.textContent ?? '').toContain(
    branch(floor, arCategory(MIN_CALIBRATION_TRIALS)),
  )
})

it('names the metrics and the status word in Arabic', () => {
  render(
    <MetacognitiveCalibrationLivePanel
      state={{
        kind: 'ready',
        profile,
        sampleSize: MIN_CALIBRATION_TRIALS + 3,
        drillCount: 2,
      }}
    />,
  )

  expect(screen.getByText(metaAr['metacog.live.status.mildOverconfidence'])).toBeTruthy()
  expect(screen.getByText(metaAr['metacog.live.metric.index'])).toBeTruthy()
  expect(screen.getByText(metaAr['metacog.live.metric.bias'])).toBeTruthy()
  expect(document.body.textContent ?? '').not.toContain(
    metaEn['metacog.live.status.mildOverconfidence'],
  )

  // The drill line is a plural block too: two misses take the Arabic dual.
  expect(document.body.textContent ?? '').toContain(branch(metaAr['metacog.live.drillsWaiting'], 'two'))
})
