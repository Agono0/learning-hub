import { describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { POST } from '../src/server/handlers/conceptual-change/route'

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/conceptual-change', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('POST /api/conceptual-change scenario lookup', () => {
  it('names an unknown scenario instead of quietly using the first one', async () => {
    const res = await post({ action: 'cards', scenarioId: 'not_a_scenario' })

    expect(res.status).toBe(404)
    const json = await res.json()
    expect(JSON.stringify(json)).toContain('not_a_scenario')
  })

  it('reports the scenario it used for a known id', async () => {
    const res = await post({ action: 'cards', scenarioId: 'evolution_natural_selection' })

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.ok).toBe(true)
    expect(json.scenarioId).toBe('evolution_natural_selection')
    expect(json.cards.length).toBeGreaterThan(0)
    expect(json.cards[0].id).toBe('evolution_natural_selection_shift_card_1')
  })
})
