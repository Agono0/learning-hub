import { describe, expect, it } from 'vitest'
import {
  CALIBRATED_EQUILIBRIUM_SUITES,
  evaluateReflectiveEquilibrium,
} from '../src/equilibrium/reflective-equilibrium-engine'

const suite = CALIBRATED_EQUILIBRIUM_SUITES.distributed_consensus_wre!

const prediction = {
  propositionId: 'prop_under_test',
  propositionText: 'The proposition under test',
  subjectiveConfidence: 0.9,
  actualOutcome: false,
  domainContext: 'test',
}

const baseState = {
  suiteId: suite.id,
  resolvedTriadStrategies: {},
  recordedPredictions: [prediction],
}

describe('reflective equilibrium: a confidence adjustment moves the score', () => {
  it('lowers calibration error when the learner revises an overconfident miss', () => {
    const unadjusted = evaluateReflectiveEquilibrium(suite, {
      ...baseState,
      activeAdjustments: {},
    })
    const adjusted = evaluateReflectiveEquilibrium(suite, {
      ...baseState,
      activeAdjustments: { prop_under_test: { adjustedConfidence: 0.5 } },
    })

    expect(adjusted.brierMetrics.brierScore).toBeLessThan(unadjusted.brierMetrics.brierScore)
    expect(adjusted.brierMetrics.overconfidenceGap).toBeLessThan(
      unadjusted.brierMetrics.overconfidenceGap,
    )
    expect(adjusted.compositeEpistemicScore).toBeGreaterThan(unadjusted.compositeEpistemicScore)
  })

  it('ignores an adjustment for a proposition that was never recorded', () => {
    const unadjusted = evaluateReflectiveEquilibrium(suite, {
      ...baseState,
      activeAdjustments: {},
    })
    const stray = evaluateReflectiveEquilibrium(suite, {
      ...baseState,
      activeAdjustments: { some_other_proposition: { adjustedConfidence: 0.5 } },
    })

    expect(stray.brierMetrics).toEqual(unadjusted.brierMetrics)
    expect(stray.compositeEpistemicScore).toBe(unadjusted.compositeEpistemicScore)
  })

  it('leaves a calibrated prediction alone when the adjustment agrees with it', () => {
    const unadjusted = evaluateReflectiveEquilibrium(suite, {
      ...baseState,
      activeAdjustments: {},
    })
    const same = evaluateReflectiveEquilibrium(suite, {
      ...baseState,
      activeAdjustments: { prop_under_test: { adjustedConfidence: 0.9 } },
    })

    expect(same.brierMetrics).toEqual(unadjusted.brierMetrics)
  })
})
