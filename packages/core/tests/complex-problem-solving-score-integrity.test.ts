import { describe, expect, it } from 'vitest'
import {
  CANONICAL_CPS_SCENARIOS,
  evaluateCPSSession,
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

describe('complex problem solving: a forged executed id earns no score', () => {
  it('does not let a forged executed id inflate the session score', () => {
    const forged: MicroWorldState = { ...state, executedPolicyIds: ['not_a_real_policy'] }
    const empty: MicroWorldState = { ...state, executedPolicyIds: [] }
    const forgedEvaluation = evaluateCPSSession(scenario.id, forged)
    const emptyEvaluation = evaluateCPSSession(scenario.id, empty)
    expect(forgedEvaluation.sideEffectAnticipation).toBe(emptyEvaluation.sideEffectAnticipation)
    expect(forgedEvaluation.thematicFocus).toBe(emptyEvaluation.thematicFocus)
    expect(forgedEvaluation.compositeCPSIndex).toBe(emptyEvaluation.compositeCPSIndex)
  })

  it('keeps counting a policy the learner really did run', () => {
    const ran: MicroWorldState = { ...state, executedPolicyIds: [policy.id] }
    const evaluation = evaluateCPSSession(scenario.id, ran)
    expect(evaluation.sideEffectAnticipation).not.toBe(50)
  })
})
