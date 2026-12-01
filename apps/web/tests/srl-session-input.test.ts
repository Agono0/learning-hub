/**
 * The SRL studio's save body (spec 46.01 MTC-107). What matters here is that only inputs cross the
 * wire: the maturity index, the tier and the goal attainment are derived on the server, so a client
 * cannot send them, and the scores stay inside the 0..1 scale the route accepts.
 */
import { describe, expect, it } from 'vitest'
import type { SRLSessionMetrics } from '@learning-hub/core/srl'
import { buildSrlSessionInput, isSrlSessionSavable } from '../src/lib/srl-session-input'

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

describe('buildSrlSessionInput', () => {
  it('sends the three phase scores, the learner rating and the attribution flag', () => {
    const body = buildSrlSessionInput({
      metrics: metrics(),
      selfEvaluationScore: 0.85,
      attributionControllability: 'controllable',
      challengeId: 'distributed_systems_consensus',
    })

    expect(body).toEqual({
      forethoughtScore: 0.9,
      volitionalScore: 0.5,
      attributionScore: 1,
      selfEvaluationScore: 0.85,
      accurateAttribution: true,
      challengeId: 'distributed_systems_consensus',
    })
  })

  it('never sends the derived values', () => {
    const body = buildSrlSessionInput({
      metrics: metrics(),
      selfEvaluationScore: 0.5,
      attributionControllability: 'controllable',
    }) as unknown as Record<string, unknown>

    expect(body.maturityIndex).toBeUndefined()
    expect(body.tier).toBeUndefined()
    expect(body.goalAttainment).toBeUndefined()
    expect(Object.keys(body).sort()).toEqual([
      'accurateAttribution',
      'attributionScore',
      'forethoughtScore',
      'selfEvaluationScore',
      'volitionalScore',
    ])
  })

  it('calls an uncontrollable cause inaccurate, and no cause at all inaccurate too', () => {
    const external = buildSrlSessionInput({
      metrics: metrics({ attributionalResilienceScore: 0.1 }),
      selfEvaluationScore: 0.4,
      attributionControllability: 'uncontrollable',
    })
    expect(external.accurateAttribution).toBe(false)
    expect(external.attributionScore).toBe(0.1)

    const unpicked = buildSrlSessionInput({
      metrics: metrics(),
      selfEvaluationScore: 0.4,
      attributionControllability: null,
    })
    expect(unpicked.accurateAttribution).toBe(false)
  })

  it('clamps to 0..1 and rounds to two places', () => {
    const body = buildSrlSessionInput({
      metrics: metrics({
        forethoughtPlanningQuality: 1.4,
        volitionalControlEfficiency: -0.2,
        attributionalResilienceScore: 0.3333,
      }),
      selfEvaluationScore: Number.NaN,
      attributionControllability: 'controllable',
    })

    expect(body.forethoughtScore).toBe(1)
    expect(body.volitionalScore).toBe(0)
    expect(body.attributionScore).toBe(0.33)
    expect(body.selfEvaluationScore).toBe(0)
  })

  it('omits challengeId when the cycle used no calibrated challenge', () => {
    const body = buildSrlSessionInput({
      metrics: metrics(),
      selfEvaluationScore: 0.5,
      attributionControllability: 'controllable',
    })
    expect('challengeId' in body).toBe(false)
  })
})

describe('isSrlSessionSavable', () => {
  it('waits for the self-reflection phase', () => {
    expect(isSrlSessionSavable(metrics({ isReflectionComplete: true }))).toBe(true)
    expect(isSrlSessionSavable(metrics({ isReflectionComplete: false }))).toBe(false)
  })
})
