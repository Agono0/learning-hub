/**
 * The SRL studio's save bodies (spec 46.01 MTC-107). What matters here is that only inputs cross
 * the wire: the maturity index and the tier are derived on the server, so a client cannot send
 * them, and the scores stay inside the 0..1 scale the route accepts. The route's contract is
 * `start` with the plan, then `complete` with the three phase scores.
 */
import { describe, expect, it } from 'vitest'
import type { SRLSessionMetrics } from '@learning-hub/core/srl'
import {
  buildSrlSessionComplete,
  buildSrlSessionStart,
  isSrlSessionSavable,
  type SrlStudioCycleState,
} from '../src/lib/srl-session-input'

function metrics(overrides: Partial<SRLSessionMetrics> = {}): SRLSessionMetrics {
  return {
    cyclicalMaturityIndex: 0.78,
    forethoughtPlanningQuality: 0.9,
    volitionalControlEfficiency: 0.5,
    attributionalResilienceScore: 1,
    goalAttainmentScale: 0.62,
    completedPhasesCount: 3,
    isForethoughtComplete: true,
    isPerformanceComplete: true,
    isReflectionComplete: true,
    currentMaturityTier: 'strategic_regulator',
    ...overrides,
  }
}

function cycle(overrides: Partial<SrlStudioCycleState> = {}): SrlStudioCycleState {
  return {
    metrics: metrics(),
    challengeId: 'distributed_systems_consensus',
    goalOrientation: 'mastery_approach',
    goalStatement: 'Master Raft consensus verification by exhaustively checking invariants.',
    checkpointIds: ['cp-1', 'cp-2'],
    attributionId: 'effort_strategy',
    selfEvaluationScore: 0.85,
    adaptivePlan: 'Construct adversarial partitions first.',
    ...overrides,
  }
}

describe('buildSrlSessionStart', () => {
  it('sends the plan the learner wrote, and the learner rating inside 0..1', () => {
    expect(buildSrlSessionStart(cycle())).toEqual({
      action: 'start',
      challengeId: 'distributed_systems_consensus',
      goalOrientation: 'mastery_approach',
      goalStatement: 'Master Raft consensus verification by exhaustively checking invariants.',
      checkpointIds: ['cp-1', 'cp-2'],
      attributionId: 'effort_strategy',
      selfEvaluation: 0.85,
      adaptivePlan: 'Construct adversarial partitions first.',
    })
  })

  it('clamps the learner rating to 0..1 and rounds to two places', () => {
    expect(buildSrlSessionStart(cycle({ selfEvaluationScore: Number.NaN })).selfEvaluation).toBe(0)
    expect(buildSrlSessionStart(cycle({ selfEvaluationScore: 1.4 })).selfEvaluation).toBe(1)
    expect(buildSrlSessionStart(cycle({ selfEvaluationScore: 0.3333 })).selfEvaluation).toBe(0.33)
  })

  it('keeps a missing attribution as null, never invented', () => {
    expect(buildSrlSessionStart(cycle({ attributionId: null })).attributionId).toBeNull()
  })
})

describe('buildSrlSessionComplete', () => {
  it('sends the three phase scores for the opened session', () => {
    expect(buildSrlSessionComplete('sess-1', metrics())).toEqual({
      action: 'complete',
      sessionId: 'sess-1',
      forethoughtScore: 0.9,
      volitionalScore: 0.5,
      attributionScore: 1,
    })
  })

  it('never sends the derived values', () => {
    const body = buildSrlSessionComplete('sess-1', metrics()) as unknown as Record<string, unknown>
    expect(body.maturityIndex).toBeUndefined()
    expect(body.tier).toBeUndefined()
    expect(body.goalAttainment).toBeUndefined()
    expect(Object.keys(body).sort()).toEqual([
      'action',
      'attributionScore',
      'forethoughtScore',
      'sessionId',
      'volitionalScore',
    ])
  })

  it('clamps to 0..1 and rounds to two places', () => {
    const body = buildSrlSessionComplete(
      'sess-1',
      metrics({
        forethoughtPlanningQuality: 1.4,
        volitionalControlEfficiency: -0.2,
        attributionalResilienceScore: 0.3333,
      }),
    )
    expect(body.forethoughtScore).toBe(1)
    expect(body.volitionalScore).toBe(0)
    expect(body.attributionScore).toBe(0.33)
  })
})

describe('isSrlSessionSavable', () => {
  it('waits for the self-reflection phase', () => {
    expect(isSrlSessionSavable(metrics({ isReflectionComplete: true }))).toBe(true)
    expect(isSrlSessionSavable(metrics({ isReflectionComplete: false }))).toBe(false)
  })
})
