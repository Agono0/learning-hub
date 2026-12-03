import { describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { POST } from '../src/server/handlers/curiosity/route'

const MYSTERY = 'quantum_delayed_choice_eraser'
const CLUE_A = 'clue_entangled_downconversion'
const CLUE_B = 'clue_delayed_erasure_mechanism'
const ACCURATE = 'opt_coincidence_phase_correlation'

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/curiosity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('POST /api/curiosity hardening', () => {
  it('rejects a clue count above the mystery total', async () => {
    const res = await post({
      action: 'metrics',
      mysteryId: MYSTERY,
      priorKnowledgeLevel: 0.4,
      cluesRevealedCount: 9,
      isResolved: false,
    })

    expect(res.status).toBe(400)
    expect(JSON.stringify(await res.json())).toContain('3')
  })

  it('resolves from the clues the learner actually opened', async () => {
    const fresh = await post({ action: 'resolve', mysteryId: MYSTERY, optionId: ACCURATE })
    const replayed = await post({
      action: 'resolve',
      mysteryId: MYSTERY,
      optionId: ACCURATE,
      revealedClueIds: [CLUE_A, CLUE_B],
    })

    expect(fresh.status).toBe(200)
    expect(replayed.status).toBe(200)
    const freshJson = await fresh.json()
    const replayedJson = await replayed.json()
    expect(freshJson.metrics.cluesRevealedCount).toBe(0)
    expect(replayedJson.metrics.cluesRevealedCount).toBe(2)
    expect(replayedJson.metrics.memoryFacilitationMultiplier).not.toBe(
      freshJson.metrics.memoryFacilitationMultiplier,
    )
  })

  it('counts a repeated clue id once on the export path', async () => {
    const once = await post({
      action: 'fsrsCards',
      mysteryId: MYSTERY,
      revealedClueIds: [CLUE_A],
    })
    const twice = await post({
      action: 'fsrsCards',
      mysteryId: MYSTERY,
      revealedClueIds: [CLUE_A, CLUE_A],
    })

    expect(once.status).toBe(200)
    expect(twice.status).toBe(200)
    const onceJson = await once.json()
    const twiceJson = await twice.json()
    expect(twiceJson.metrics.cluesRevealedCount).toBe(1)
    expect(twiceJson.metrics.priorKnowledgeLevel).toBe(onceJson.metrics.priorKnowledgeLevel)
    expect(twiceJson.cards[0].recommendedStabilityMultiplier).toBe(
      onceJson.cards[0].recommendedStabilityMultiplier,
    )
  })

  it('skips unknown clue ids instead of failing the request', async () => {
    const res = await post({
      action: 'fsrsCards',
      mysteryId: MYSTERY,
      revealedClueIds: ['not_a_clue', CLUE_A],
    })

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.metrics.cluesRevealedCount).toBe(1)
  })
})
