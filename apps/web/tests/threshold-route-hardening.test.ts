import { describe, expect, it } from 'vitest'
import { POST } from '../src/server/handlers/threshold/route'
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-owner-')), 'api.db')

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/threshold', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...ownerHeaders() },
      body: JSON.stringify(body),
    }),
  )

const evaluation = (i: number) => ({
  timestamp: `2026-12-0${(i % 9) + 1}T00:00:00.000Z`,
  confidenceScore: 0.8,
  performanceScore: 0.6,
  isMimicryDetected: false,
  notes: 'round',
})

describe('POST /api/threshold: unknown concepts are a client error', () => {
  it('rejects an unknown concept id instead of answering for another concept', async () => {
    const res = await post({ action: 'evaluate_trajectory', conceptId: 'tc_not_a_concept' })

    expect(res.status).toBe(404)
    expect(JSON.stringify(await res.json())).toContain('tc_not_a_concept')
  })

  it('rejects an unknown concept id on compute_tsi too', async () => {
    const res = await post({ action: 'compute_tsi', conceptId: 'tc_typo' })

    expect(res.status).toBe(404)
    expect(JSON.stringify(await res.json())).toContain('tc_typo')
  })

  it('still answers a known concept', async () => {
    const res = await post({ action: 'compute_tsi', conceptId: 'tc_opportunity_cost' })

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.conceptId).toBe('tc_opportunity_cost')
    expect(json.tsi).toBeGreaterThan(0)
  })
})

describe('POST /api/threshold: documented trajectory behaviour stays put', () => {
  it('returns PRE_LIMINAL with fluency 0 for an empty trajectory', async () => {
    const res = await post({ action: 'evaluate_trajectory' })

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.diagnostic.phase).toBe('PRE_LIMINAL')
    expect(json.diagnostic.overallFluencyScore).toBe(0)
  })

  it('returns an oscillation index of 0.2 for a single evaluation', async () => {
    const res = await post({ action: 'compute_oscillation', evaluations: [evaluation(0)] })

    expect(res.status).toBe(200)
    expect((await res.json()).oscillationIndex).toBe(0.2)
  })

  it('lets a body phase move the bridge without moving the diagnosis', async () => {
    const oscillating = await post({ action: 'bridge_curriculum', phase: 'LIMINAL_OSCILLATING' })
    const postLiminal = await post({
      action: 'bridge_curriculum',
      phase: 'POST_LIMINAL_TRANSFORMED',
    })
    const trajectory = await post({ action: 'evaluate_trajectory', phase: 'PRE_LIMINAL' })

    expect(oscillating.status).toBe(200)
    expect((await oscillating.json()).bridge.modulatedMastery).not.toBe(
      (await postLiminal.json()).bridge.modulatedMastery,
    )
    expect(trajectory.status).toBe(200)
    expect((await trajectory.json()).diagnostic.phase).toBe('PRE_LIMINAL')
  })

  it('rejects an evaluation series longer than the new bound', async () => {
    const res = await post({
      action: 'compute_oscillation',
      evaluations: Array.from({ length: 201 }, (_, i) => evaluation(i)),
    })

    expect(res.status).toBe(400)
  })
})
