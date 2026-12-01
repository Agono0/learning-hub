import { describe, expect, it } from 'vitest'
import { POST } from '../src/server/handlers/conceptual-change/route'

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/conceptual-change', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('POST /api/conceptual-change: a replaced scenario id is reported', () => {
  it('names the scenario it actually used when the id is stale', async () => {
    const res = await post({ action: 'cards', scenarioId: 'evolution_typo_selection' })

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.scenarioId).toBe('evolution_natural_selection')
    expect(json.requestedScenarioId).toBe('evolution_typo_selection')
    expect(json.cards.length).toBeGreaterThan(0)
  })

  it('does not report a replacement when the id is known', async () => {
    const res = await post({ action: 'cards', scenarioId: 'evolution_natural_selection' })

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.scenarioId).toBe('evolution_natural_selection')
    expect(json.requestedScenarioId).toBeUndefined()
  })

  it('reports the replacement on diagnose too', async () => {
    const res = await post({
      action: 'diagnose',
      scenarioId: 'not_a_scenario',
      selectedAttributes: {
        agency: 'distinct_agent',
        intentionality: 'intentional_purpose',
        control: 'centralized_control',
        temporality: 'sequential_stages',
        hierarchy: 'unequal_status',
        causation: 'proportional_effect',
      },
      learnerBranch: 'direct_process',
      posnerConditions: {
        dissatisfaction: 0.6,
        intelligibility: 0.5,
        plausibility: 0.4,
        fruitfulness: 0.3,
      },
    })

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.diagnosis.scenarioId).toBe('evolution_natural_selection')
    expect(json.requestedScenarioId).toBe('not_a_scenario')
  })
})
