import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { POST } from '../src/server/handlers/conceptual-change/route'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cc-cards-')), 'r.db')

// The route resolves the principal, so the suite runs as the paired test owner.
vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/conceptual-change', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('POST /api/conceptual-change: the scenario that answered is named', () => {
  it('refuses an unknown scenario id instead of answering for another one', async () => {
    const res = await post({ action: 'cards', scenarioId: 'evolution_typo_selection' })

    expect(res.status).toBe(404)
    const json = await res.json()
    expect(JSON.stringify(json)).toContain('evolution_typo_selection')
  })

  it('names the scenario it answered for when the id is known', async () => {
    const res = await post({ action: 'cards', scenarioId: 'evolution_natural_selection' })

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.scenarioId).toBe('evolution_natural_selection')
    expect(json.cards.length).toBeGreaterThan(0)
  })

  it('refuses an unknown scenario id on diagnose too', async () => {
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

    expect(res.status).toBe(404)
    const json = await res.json()
    expect(JSON.stringify(json)).toContain('not_a_scenario')
  })
})
