import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { CALIBRATED_APPRENTICESHIP_SUITES } from '@learning-hub/core/apprenticeship/cognitive-apprenticeship-engine'
import { POST } from '../src/server/handlers/apprenticeship/route'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-apprenticeship-')), 'api.db')

// The route resolves its caller, so these requests carry a real owner session; the anonymous
// refusal is asserted in every-route-requires-a-principal.
let owner: TestOwner

beforeAll(async () => {
  owner = await makeTestOwner()
})

const suite = Object.values(CALIBRATED_APPRENTICESHIP_SUITES)[0]!
const metrics = (extra: Record<string, unknown>) =>
  POST(
    owner.request('/api/apprenticeship', {
      method: 'POST',
      json: { action: 'metrics', suiteId: suite.id, stage: 'modeling', ...extra },
    }),
  )

describe('APT-602 metrics refuses ids and scores that do not belong to the suite', () => {
  it('accepts ids that exist', async () => {
    const res = await metrics({ observedTraceIds: [suite.traces[0]!.id] })
    expect(res.status).toBe(200)
    expect((await res.json()).metrics.totalTracesObserved).toBe(1)
  })

  it('refuses made-up trace, principle and reflection ids', async () => {
    expect((await metrics({ observedTraceIds: ['a', 'b'] })).status).toBe(400)
    expect((await metrics({ extractedPrincipleIds: ['nope'] })).status).toBe(400)
    expect((await metrics({ completedReflectionIds: ['nope'] })).status).toBe(400)
  })

  it('refuses more scores than the suite has prompts', async () => {
    const scores = Array.from({ length: suite.prompts.length + 1 }, () => 1)
    expect((await metrics({ articulationScores: scores })).status).toBe(400)
  })
})

describe('APT-807 deck action and the unknown-suite boundary', () => {
  const deck = (extra: Record<string, unknown>) =>
    POST(
      new Request('http://localhost/api/apprenticeship', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'deck', suiteId: suite.id, stage: 'modeling', ...extra }),
      }),
    )

  /** The first option the studio would treat as an unlock (tacit alignment >= 0.8). */
  const extractable = suite.prompts
    .flatMap((prompt) => prompt.options)
    .find((option) => option.tacitAlignmentScore >= 0.8)!

  it('returns one FSRS card per principle, with extracted principles weighted 1.4', async () => {
    const res = await deck({ extractedPrincipleIds: [extractable.principleId] })
    expect(res.status).toBe(200)
    const { cards } = (await res.json()) as {
      cards: { principleId: string; stage: string; recommendedStabilityMultiplier: number }[]
    }

    expect(cards).toHaveLength(suite.principles.length)
    expect(cards.map((card) => card.principleId).sort()).toEqual(
      suite.principles.map((principle) => principle.id).sort(),
    )

    const unlocked = cards.find((card) => card.principleId === extractable.principleId)
    expect(unlocked?.recommendedStabilityMultiplier).toBe(1.4)

    const locked = cards.filter((card) => card.principleId !== extractable.principleId)
    expect(locked.length).toBeGreaterThan(0)
    expect(locked.every((card) => card.recommendedStabilityMultiplier === 0.85)).toBe(true)
    expect(cards.every((card) => card.stage === 'modeling')).toBe(true)
  })

  it('leaves every card locked when the extracted ids are not in the suite', async () => {
    const res = await deck({ extractedPrincipleIds: ['not-a-principle'] })
    expect(res.status).toBe(200)
    const { cards } = (await res.json()) as {
      cards: { recommendedStabilityMultiplier: number }[]
    }
    expect(cards).toHaveLength(suite.principles.length)
    expect(cards.every((card) => card.recommendedStabilityMultiplier === 0.85)).toBe(true)
  })

  it('answers 404 with the offending id for an unknown suite, on both actions', async () => {
    const unknownSuiteId = 'no_such_suite'
    const post = (action: 'metrics' | 'deck') =>
      POST(
        new Request('http://localhost/api/apprenticeship', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action, suiteId: unknownSuiteId, stage: 'modeling' }),
        }),
      )

    const metricsRes = await post('metrics')
    expect(metricsRes.status).toBe(404)
    expect(((await metricsRes.json()) as { error: string }).error).toContain(unknownSuiteId)

    const deckRes = await post('deck')
    expect(deckRes.status).toBe(404)
    expect(((await deckRes.json()) as { error: string }).error).toContain(unknownSuiteId)
  })
})
