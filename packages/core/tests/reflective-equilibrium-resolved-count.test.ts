import { describe, expect, it } from 'vitest'
import {
  CALIBRATED_EQUILIBRIUM_SUITES,
  evaluateReflectiveEquilibrium,
} from '../src/equilibrium/reflective-equilibrium-engine'

const suite = CALIBRATED_EQUILIBRIUM_SUITES.distributed_consensus_wre!
const firstTriad = suite.dissonantTriads[0]!

const baseState = {
  suiteId: suite.id,
  activeAdjustments: {},
  resolvedTriadStrategies: {},
  recordedPredictions: [],
}

describe('reflective equilibrium: only a triad the suite defines counts as resolved', () => {
  it('does not let a stray key reduce the unresolved count', () => {
    const stray = evaluateReflectiveEquilibrium(suite, {
      ...baseState,
      resolvedTriadStrategies: { triad_that_does_not_exist: 'revise_principle' },
    })
    const none = evaluateReflectiveEquilibrium(suite, baseState)

    expect(stray.unresolvedContradictionCount).toBe(none.unresolvedContradictionCount)
    expect(stray.coherenceIndex).toBe(none.coherenceIndex)
    expect(stray.unresolvedContradictionCount).toBe(suite.dissonantTriads.length)
  })

  it('still counts a triad the suite defines', () => {
    const resolved = evaluateReflectiveEquilibrium(suite, {
      ...baseState,
      resolvedTriadStrategies: { [firstTriad.id]: 'revise_principle' },
    })
    const none = evaluateReflectiveEquilibrium(suite, baseState)

    expect(resolved.unresolvedContradictionCount).toBe(none.unresolvedContradictionCount - 1)
  })

  it('never reports a negative unresolved count for a surplus of keys', () => {
    const surplus: Record<string, 'revise_principle'> = {}
    for (const triad of suite.dissonantTriads) surplus[triad.id] = 'revise_principle'
    surplus.extra_one = 'revise_principle'
    surplus.extra_two = 'revise_principle'

    const evaluation = evaluateReflectiveEquilibrium(suite, {
      ...baseState,
      resolvedTriadStrategies: surplus,
    })
    expect(evaluation.unresolvedContradictionCount).toBe(0)
  })
})
