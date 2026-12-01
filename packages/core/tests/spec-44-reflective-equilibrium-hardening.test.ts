import { describe, expect, it } from 'vitest'
import {
  CALIBRATED_EQUILIBRIUM_SUITES,
  evaluateReflectiveEquilibrium,
  exportEquilibriumToFSRSCards,
  type EquilibriumSessionState,
} from '../src/equilibrium/reflective-equilibrium-engine'

const distributed = CALIBRATED_EQUILIBRIUM_SUITES.distributed_consensus_wre
const medical = CALIBRATED_EQUILIBRIUM_SUITES.medical_triage_ethics_wre

const state = (resolved: Record<string, string>): EquilibriumSessionState => ({
  suiteId: distributed.id,
  activeAdjustments: {},
  resolvedTriadStrategies: resolved as EquilibriumSessionState['resolvedTriadStrategies'],
  recordedPredictions: [],
})

describe('44.3 reflective equilibrium: only real triads count as resolved', () => {
  it('ignores a resolved-strategy key that names no triad in the suite', () => {
    const evaluation = evaluateReflectiveEquilibrium(
      distributed,
      state({ triad_that_does_not_exist: 'revise_principle' }),
    )

    expect(evaluation.unresolvedContradictionCount).toBe(distributed.dissonantTriads.length)
  })

  it('cannot drive the unresolved count negative with surplus keys', () => {
    const evaluation = evaluateReflectiveEquilibrium(
      distributed,
      state({
        triad_a: 'revise_principle',
        triad_b: 'revise_principle',
        triad_c: 'revise_principle',
      }),
    )

    expect(evaluation.unresolvedContradictionCount).toBe(distributed.dissonantTriads.length)
  })

  it('reports partial coherence when every triad is resolved but harmony stays under 80', () => {
    const triad = medical.dissonantTriads[0]!
    const evaluation = evaluateReflectiveEquilibrium(medical, {
      suiteId: medical.id,
      activeAdjustments: {},
      resolvedTriadStrategies: { [triad.id]: 'override_judgment' },
      recordedPredictions: [],
    })

    expect(evaluation.unresolvedContradictionCount).toBe(0)
    expect(evaluation.coherenceIndex).toBeLessThan(80)
    expect(evaluation.isEquilibriumAchieved).toBe(false)
    expect(evaluation.feedbackSummary).toContain('Partial Coherence')
  })
})

describe('44.3 reflective equilibrium: card export picks the strongest resolution', () => {
  it('exports the resolution with the highest coherence gain, not the first one', () => {
    const triad = distributed.dissonantTriads[0]!
    const best = [...triad.availableResolutions].sort(
      (a, b) => b.resultingCoherenceGain - a.resultingCoherenceGain,
    )[0]!
    const evaluation = evaluateReflectiveEquilibrium(distributed, state({}))
    const cards = exportEquilibriumToFSRSCards(distributed, evaluation)

    expect(cards[0]!.equilibriumResolution).toContain(best.strategy.replace('_', ' ').toUpperCase())
    expect(cards[0]!.equilibriumResolution).toContain(`+${best.resultingCoherenceGain}%`)
  })

  it('refuses to export a triad that has no resolutions, and says which triad', () => {
    const triad = distributed.dissonantTriads[0]!
    const broken = {
      ...distributed,
      dissonantTriads: [{ ...triad, availableResolutions: [] }],
    }
    const evaluation = evaluateReflectiveEquilibrium(broken, state({}))

    expect(() => exportEquilibriumToFSRSCards(broken, evaluation)).toThrow(triad.id)
  })
})
