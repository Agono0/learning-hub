import { describe, expect, it } from 'vitest'
import {
  calculateAnimationFidelityScore,
  listGedankenScenarios,
  simulateMentalAnimation,
} from '../src/model-inquiry'

const scenario = listGedankenScenarios().find((s) =>
  s.simulativeSteps.some((st) => st.revealedContradiction),
)!
const withContradiction = scenario.simulativeSteps.find((st) => st.revealedContradiction)!

describe('model inquiry: a repeated step is one step', () => {
  it('adds one observation and exposes the contradiction once', () => {
    const once = simulateMentalAnimation(scenario.id, [withContradiction.id])
    const padded = simulateMentalAnimation(scenario.id, [
      withContradiction.id,
      withContradiction.id,
      withContradiction.id,
    ])
    expect(padded.observations).toEqual(once.observations)
    expect(padded.contradictionsExposed).toEqual(once.contradictionsExposed)
    expect(padded.fidelityScore).toBe(once.fidelityScore)
  })

  it('does not raise the contradiction share by naming the same contradiction twice', () => {
    const ids = scenario.simulativeSteps.map((s) => s.id)
    const one = calculateAnimationFidelityScore(scenario, ids, ['same'])
    const twice = calculateAnimationFidelityScore(scenario, ids, ['same', 'same', 'same'])
    expect(twice).toBe(one)
  })
})
