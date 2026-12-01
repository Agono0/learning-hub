/**
 * @file packages/core/tests/model-inquiry-boundaries.test.ts
 * @description Acceptance checks for RSN-171: keywords match whole words and a
 * repeated step id is one step, so padded text and padded order stop earning
 * credit they did not earn.
 */

import { describe, expect, it } from 'vitest'
import {
  calculateAnimationFidelityScore,
  calculateExtremeCaseScore,
  getGedankenScenario,
  listGedankenScenarios,
} from '../src/model-inquiry/model-inquiry-engine'

const scenario = getGedankenScenario(listGedankenScenarios()[0]!.id)!
const extremeCase = scenario.extremeCases[0]!

describe('extreme case scoring boundaries', () => {
  it('does not read a keyword inside a longer word as boundary insight', () => {
    const padded = calculateExtremeCaseScore(
      scenario,
      [extremeCase.id],
      { [extremeCase.id]: 'the pressure becomes zeroesque near the limit' },
    )
    const plain = calculateExtremeCaseScore(
      scenario,
      [extremeCase.id],
      { [extremeCase.id]: 'the block keeps sliding along the ice' },
    )
    expect(padded).toBe(plain)
  })

  it('still credits a real keyword', () => {
    const withKeyword = calculateExtremeCaseScore(
      scenario,
      [extremeCase.id],
      { [extremeCase.id]: 'the forces cancel at the limit' },
    )
    const plain = calculateExtremeCaseScore(
      scenario,
      [extremeCase.id],
      { [extremeCase.id]: 'the block keeps sliding along the ice' },
    )
    expect(withKeyword).toBeGreaterThan(plain)
  })
})

describe('animation fidelity boundaries', () => {
  it('counts a repeated step id once', () => {
    const stepId = scenario.simulativeSteps[0]!.id
    const once = calculateAnimationFidelityScore(scenario, [stepId])
    const repeated = calculateAnimationFidelityScore(scenario, [stepId, stepId, stepId])
    expect(repeated).toBe(once)
  })
})
