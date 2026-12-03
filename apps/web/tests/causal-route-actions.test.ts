import { describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { POST } from '../src/server/handlers/causal/route'

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/causal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('POST /api/causal: actions the studio never exercised', () => {
  it('grades diagnostics with no responses and reports the defaults it applied', async () => {
    const res = await post({ action: 'grade_diagnostics' })

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.assessment.overallMasteryScore).toBe(0)
    expect(json.assessment.ladderLevelAchieved).toBe('L1_ASSOCIATIONAL')
    expect(json.bridge).toBeDefined()
    expect(json.defaultsApplied).toContain('diagnosticResponses={}')
    expect(json.defaultsApplied).toContain('baseMastery=0.75')
  })

  it('bridges a curriculum score with its documented defaults', async () => {
    const res = await post({ action: 'bridge_curriculum' })

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.bridge.transferMultiplier).toBeGreaterThan(1)
    expect(json.bridge.modulatedMastery).toBe(0.88)
    expect(json.defaultsApplied).toContain('causalMasteryScore=85')
    expect(json.defaultsApplied).toContain('ladderLevel=L3_COUNTERFACTUAL')
  })

  it('runs the documented counterfactual defaults on an empty body', async () => {
    const res = await post({})

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.action).toBe('evaluate_counterfactual')
    expect(json.result.factualValue).toBe(52)
    expect(json.result.counterfactualValue).toBeCloseTo(58.8, 1)
    expect(json.defaultsApplied).toEqual(
      expect.arrayContaining(['action=evaluate_counterfactual', 'evidence=standard-learner']),
    )
  })

  it('rejects an unknown action', async () => {
    const res = await post({ action: 'not_a_real_action' })

    expect(res.status).toBe(400)
  })

  it('rejects an unknown variable id instead of answering with zeros', async () => {
    const res = await post({
      action: 'evaluate_counterfactual',
      evidence: { StudyHourz: 10 },
    })

    expect(res.status).toBe(400)
    expect(JSON.stringify(await res.json())).toContain('StudyHourz')
  })
})
