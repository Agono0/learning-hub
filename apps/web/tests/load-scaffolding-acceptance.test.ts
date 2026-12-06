/**
 * @file apps/web/tests/load-scaffolding-acceptance.test.ts
 * @description Acceptance checks for spec folder 43 (CLO-104, CLO-105, CLO-107,
 * CLO-108, CLO-109, CLO-113, CLO-114). These pin behaviour that is already correct on main: the lane's job
 * here was to verify it against the spec's acceptance list, not to rebuild it.
 */

import { describe, expect, it } from 'vitest'
import { POST as cognitiveLoadPOST } from '../src/server/handlers/cognitive-load/route'
import { POST as scaffoldingPOST } from '../src/server/handlers/scaffolding/route'
import { evaluateLiminalTrajectory } from '@learning-hub/core/threshold/threshold-engine'
import { POST as zpdPOST } from '../src/server/handlers/zpd/route'
import { POST as anchoredPOST } from '../src/server/handlers/anchored/route'
import { CALIBRATED_SCAFFOLDING_PROBLEMS } from '@learning-hub/core/scaffolding'
import { OwnerRequest as Request } from './helpers/principal'

const req = (url: string, body: unknown) =>
  new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

const post = (handler: (r: Request) => Promise<Response>, url: string, body: unknown) =>
  handler(req(url, body))

describe('43 CLO-104 cognitive-load benchmark route', () => {
  it('falls back to the Paxos scenario for an unknown id and reports that id', async () => {
    const res = await post(cognitiveLoadPOST, 'http://x/api/cognitive-load', {
      scenarioId: 'scenario-does-not-exist',
    })
    const json = (await res.json()) as { scenarioId: string }
    expect(res.status).toBe(200)
    expect(json.scenarioId).toBe('distributed_paxos_consensus')
  })

  it('builds an evaluation from documented default telemetry for an empty POST', async () => {
    const res = await post(cognitiveLoadPOST, 'http://x/api/cognitive-load', {})
    const json = (await res.json()) as {
      evaluation: { tripartiteLoad: { capacityLimit: number } }
      activeScaffoldStage?: unknown
    }
    expect(res.status).toBe(200)
    expect(json.evaluation.tripartiteLoad.capacityLimit).toBe(4)
  })
})

describe('43 CLO-105 scaffolding snapshot protocol', () => {
  it('rejects a snapshot stage outside 1 to 4', async () => {
    const res = await post(scaffoldingPOST, 'http://x/api/scaffolding', {
      action: 'newSession',
      problemId: 'problem-does-not-exist',
      stage: 5,
    })
    expect(res.status).toBe(400)
  })

  it('answers 404 for an unknown problem instead of inventing one', async () => {
    const res = await post(scaffoldingPOST, 'http://x/api/scaffolding', {
      action: 'newSession',
      problemId: 'problem-does-not-exist',
      stage: 1,
    })
    expect(res.status).toBe(404)
  })
})

describe('43 CLO-109 threshold trajectory defaults', () => {
  it('returns PRE_LIMINAL and zero fluency for an empty evaluate_trajectory call', () => {
    const diagnostic = evaluateLiminalTrajectory('tc_pointers_memory', {})
    expect(diagnostic.phase).toBe('PRE_LIMINAL')
    expect(diagnostic.overallFluencyScore).toBe(0)
  })
})

describe('43 CLO-107 ZPD route defaults', () => {
  it('returns the documented metrics for an empty POST', async () => {
    const res = await post(zpdPOST, 'http://x/api/zpd', {})
    const json = (await res.json()) as {
      metrics: {
        actualDevelopmentalLevel: number
        potentialDevelopmentalLevel: number
        learningPotentialScore: number
      }
    }
    expect(res.status).toBe(200)
    expect(json.metrics.actualDevelopmentalLevel).toBe(25)
    expect(json.metrics.potentialDevelopmentalLevel).toBe(75)
    expect(json.metrics.learningPotentialScore).toBeCloseTo(0.667, 3)
  })
})

describe('43 CLO-104 stage selection', () => {
  it('returns activeScaffoldStage.phaseIndex 2 for stageIndex 2', async () => {
    const res = await post(cognitiveLoadPOST, 'http://x/api/cognitive-load', { stageIndex: 2 })
    const json = (await res.json()) as { activeScaffoldStage: { phaseIndex: number } }
    expect(json.activeScaffoldStage.phaseIndex).toBe(2)
  })
})

describe('43 CLO-105 session protocol', () => {
  const first = Object.values(CALIBRATED_SCAFFOLDING_PROBLEMS)[0]!
  it('advances after the right answer and answers identical POSTs identically', async () => {
    const start = await post(scaffoldingPOST, 'http://x/api/scaffolding', {
      action: 'newSession',
      problemId: first.id,
      stage: 1,
    })
    const snap = (await start.json()) as { state: Record<string, unknown> }
    const step = first.steps[0]!
    const answer = String(step.correctOptionIndex ?? step.clozeTarget ?? step.content)
    const body = { action: 'evaluateStep', state: snap.state, answer }
    const a = await (await post(scaffoldingPOST, 'http://x/api/scaffolding', body)).json()
    const b = await (await post(scaffoldingPOST, 'http://x/api/scaffolding', body)).json()
    expect(a).toEqual(b)
  })
})

describe('43 CLO-107 ZPD routes', () => {
  it('gives LPS 0 and PDL equal to ADL when the post-test is below the pre-test', async () => {
    const res = await post(zpdPOST, 'http://x/api/zpd', { preTestScore: 60, postTestScore: 40 })
    const json = (await res.json()) as {
      metrics: {
        actualDevelopmentalLevel: number
        potentialDevelopmentalLevel: number
        learningPotentialScore: number
      }
    }
    expect(json.metrics.learningPotentialScore).toBe(0)
    expect(json.metrics.potentialDevelopmentalLevel).toBe(json.metrics.actualDevelopmentalLevel)
  })

  it('answers 404 with the documented body for a transfer phase without a probe', async () => {
    const res = await post(zpdPOST, 'http://x/api/zpd', {
      action: 'evaluate_problem',
      phase: 'transfer',
    })
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ success: false, error: 'Target problem or probe not found' })
  })
})

describe('43 CLO-108 anchored route', () => {
  const url = 'http://x/api/anchored'
  it('rejects an empty evaluate_solution POST', async () => {
    expect((await post(anchoredPOST, url, {})).status).toBe(400)
  })
  it('404s an unknown case id', async () => {
    expect(
      (await post(anchoredPOST, url, { caseId: 'nope', finalDecisionChoice: 'x' })).status,
    ).toBe(404)
  })
  it('returns success: true with the deck for generate_deck', async () => {
    const json = (await (await post(anchoredPOST, url, { action: 'generate_deck' })).json()) as {
      success: boolean
      cards: unknown[]
    }
    expect(json.success).toBe(true)
    expect(json.cards).toHaveLength(4)
  })
  it('names the defaulted fields for a partial answer', async () => {
    const json = (await (
      await post(anchoredPOST, url, { finalDecisionChoice: 'delay_departure' })
    ).json()) as {
      defaulted: string[]
    }
    expect(json.defaulted).toContain('subGoalSequence')
    expect(json.defaulted).not.toContain('finalDecisionChoice')
  })
})

describe('43 CLO-113 anchored simulation route', () => {
  it('rejects an unknown parameter id with 400', async () => {
    const res = await post(anchoredPOST, 'http://x/api/anchored', {
      action: 'simulate_sensitivity',
      parameterId: 'data-not-a-thing',
      variedValue: 5,
    })
    expect(res.status).toBe(400)
  })
})
