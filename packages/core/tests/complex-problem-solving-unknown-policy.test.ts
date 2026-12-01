import { describe, expect, it } from 'vitest'
import {
  CANONICAL_CPS_SCENARIOS,
  simulateMicroWorldStep,
  type MicroWorldState,
} from '../src/complex-problem-solving'

const scenario = CANONICAL_CPS_SCENARIOS[0]!
const policy = scenario.availablePolicies[0]!

const state: MicroWorldState = {
  currentCycle: 1,
  variableValues: Object.fromEntries(scenario.variables.map((v) => [v.id, v.initialValue])),
  activeDelays: [],
  inspectedVariables: [],
  executedPolicyIds: [],
  systemCollapsed: false,
}

describe('complex problem solving: a policy the world does not define is not a decision', () => {
  it('reports an unknown selected id instead of recording it as executed', () => {
    const result = simulateMicroWorldStep(
      scenario.id,
      state,
      [policy.id, 'policy_that_does_not_exist'],
      [],
    )
    expect(result.unknownPolicyIds).toEqual(['policy_that_does_not_exist'])
    expect(result.nextState.executedPolicyIds).toEqual([policy.id])
    expect(result.stepFeedback.some((line) => line.includes('policy_that_does_not_exist'))).toBe(
      false,
    )
  })

  it('applies the same variable delta with or without the unknown id present', () => {
    const clean = simulateMicroWorldStep(scenario.id, state, [policy.id], [])
    const padded = simulateMicroWorldStep(
      scenario.id,
      state,
      [policy.id, 'policy_that_does_not_exist'],
      [],
    )
    expect(padded.nextState.variableValues).toEqual(clean.nextState.variableValues)
    expect(padded.nextState.activeDelays).toEqual(clean.nextState.activeDelays)
  })
})
