/**
 * @file apps/web/tests/load-scaffolding-acceptance.test.ts
 * @description Acceptance checks for spec folder 43 (CLO-104, CLO-105, CLO-107,
 * CLO-109). These pin behaviour that is already correct on main: the lane's job
 * here was to verify it against the spec's acceptance list, not to rebuild it.
 */

import { describe, expect, it } from 'vitest'
import { POST as cognitiveLoadPOST } from '../src/server/handlers/cognitive-load/route'
import { POST as scaffoldingPOST } from '../src/server/handlers/scaffolding/route'
import { POST as thresholdPOST } from '../src/server/handlers/threshold/route'
import { POST as zpdPOST } from '../src/server/handlers/zpd/route'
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
  it('returns PRE_LIMINAL and zero fluency for an empty evaluate_trajectory POST', async () => {
    const res = await post(thresholdPOST, 'http://x/api/threshold', {})
    const json = (await res.json()) as {
      diagnostic: { phase: string; overallFluencyScore: number }
    }
    expect(res.status).toBe(200)
    expect(json.diagnostic.phase).toBe('PRE_LIMINAL')
    expect(json.diagnostic.overallFluencyScore).toBe(0)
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
