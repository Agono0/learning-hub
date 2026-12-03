/**
 * @file apps/web/tests/dual-process-route.test.ts
 * @description Acceptance checks for RSN-141: the evaluate action counts only the
 * forcing steps and anomalies the scenario defines, each once, and derives the
 * override flag from the learner's two choices rather than from a client claim.
 */

import { describe, expect, it } from 'vitest'
import { CALIBRATED_DIAGNOSTIC_SCENARIOS } from '@learning-hub/core/dualprocess'
import { POST } from '../src/server/handlers/dual-process/route'
import { OwnerRequest as Request } from './helpers/principal'

const scenario = CALIBRATED_DIAGNOSTIC_SCENARIOS[0]!
const targetHypothesis = scenario.hypotheses.find((h) => h.isTargetOptimalSolution)!
const otherHypothesis = scenario.hypotheses.find((h) => !h.isTargetOptimalSolution)!

function post(body: unknown): Request {
  return new Request('http://localhost/api/dual-process', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function session(overrides: Record<string, unknown> = {}) {
  return {
    action: 'evaluate',
    session: {
      scenarioId: scenario.id,
      system1ChoiceId: otherHypothesis.id,
      system1LatencyMs: 4200,
      system1Confidence: 0.8,
      completedForcingStepIds: [],
      discoveredAnomalies: [],
      system2ChoiceId: targetHypothesis.id,
      system2Confidence: 0.9,
      ...overrides,
    },
  }
}

async function evaluate(overrides: Record<string, unknown> = {}) {
  const res = await POST(post(session(overrides)))
  const json = (await res.json()) as {
    metrics: {
      discoveredAnomalies: string[]
      completedForcingStepIds: string[]
      biasVulnerabilityScore: number
      cognitiveDecouplingScore: number
      reflectiveOverrideOccurred: boolean
    }
  }
  return { status: res.status, json }
}

describe('POST /api/dual-process evaluate', () => {
  it('returns 404 for an unknown scenario instead of evaluating a fallback', async () => {
    const res = await POST(post(session({ scenarioId: 'scenario-does-not-exist' })))
    expect(res.status).toBe(404)
  })

  it('counts five copies of one anomaly once', async () => {
    const anomalyId = scenario.subtleAnomalies[0]!
    const once = await evaluate({ discoveredAnomalies: [anomalyId] })
    const fiveTimes = await evaluate({
      discoveredAnomalies: [anomalyId, anomalyId, anomalyId, anomalyId, anomalyId],
    })

    expect(fiveTimes.json.metrics.discoveredAnomalies).toEqual([anomalyId])
    expect(fiveTimes.json.metrics.biasVulnerabilityScore).toBe(
      once.json.metrics.biasVulnerabilityScore,
    )
  })

  it('drops anomaly and forcing-step ids the scenario does not define', async () => {
    const stepId = scenario.cognitiveForcingSteps[0]!.id
    const { json } = await evaluate({
      completedForcingStepIds: [stepId, 'step-from-another-scenario', stepId],
      discoveredAnomalies: ['anomaly-from-another-scenario'],
    })

    expect(json.metrics.completedForcingStepIds).toEqual([stepId])
    expect(json.metrics.discoveredAnomalies).toEqual([])
  })

  it('reports no reflective override when a correct System 1 choice is kept', async () => {
    const { json } = await evaluate({
      system1ChoiceId: targetHypothesis.id,
      system2ChoiceId: targetHypothesis.id,
    })
    expect(json.metrics.reflectiveOverrideOccurred).toBe(false)
  })

  it('reports an override when the learner moves from a wrong System 1 to the target', async () => {
    const { json } = await evaluate({})
    expect(json.metrics.reflectiveOverrideOccurred).toBe(true)
  })
})
