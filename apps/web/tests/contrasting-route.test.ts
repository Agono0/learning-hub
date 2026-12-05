/**
 * @file apps/web/tests/contrasting-route.test.ts
 * @description Acceptance checks for RSN-151: a submission is scored against the
 * set it names, a repeated dimension is one discrimination, and an empty request
 * is no longer scored as a learner result.
 */

import { describe, expect, it } from 'vitest'
import { CANONICAL_CONTRASTING_SETS } from '@learning-hub/core/contrasting'
import { POST } from '../src/server/handlers/contrasting/route'
import { OwnerRequest as Request } from './helpers/principal'

const caseSet = CANONICAL_CONTRASTING_SETS[0]!
const deepDimension = caseSet.dimensions.find((d) => d.isDeepDimension)!
const distractorDimension = caseSet.dimensions.find((d) => !d.isDeepDimension)!

function post(body: unknown): Request {
  return new Request('http://localhost/api/contrasting', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function submission(overrides: Record<string, unknown> = {}) {
  return {
    setId: caseSet.id,
    inventedMetricName: 'Density',
    formulaDescription: 'Mass divided by volume stays constant across the cylinders.',
    selectedDimensionIds: [deepDimension.id],
    variantRankings: caseSet.variants.map((v) => v.id),
    impasseEncountered: true,
    reflectionNotes: 'The heavy small block sinks while the light large block floats.',
    ...overrides,
  }
}

type Evaluation = {
  fdrs: number
  superficialDistractorsChosen: string[]
  identifiedDeepDimensions: string[]
}

describe('POST /api/contrasting', () => {
  it('returns 404 for an unknown set', async () => {
    const res = await POST(
      post({ setId: 'set-nope', submission: submission({ setId: 'set-nope' }) }),
    )
    expect(res.status).toBe(404)
  })

  it('rejects a submission scored against a different set', async () => {
    const res = await POST(
      post({ setId: caseSet.id, submission: submission({ setId: 'set-something-else' }) }),
    )
    expect(res.status).toBe(400)
  })

  it('counts a repeated dimension once', async () => {
    const res = await POST(
      post({
        setId: caseSet.id,
        submission: submission({
          selectedDimensionIds: [
            deepDimension.id,
            distractorDimension.id,
            distractorDimension.id,
            distractorDimension.id,
          ],
        }),
      }),
    )
    const json = (await res.json()) as { evaluation: Evaluation }
    expect(json.evaluation.superficialDistractorsChosen).toEqual([distractorDimension.name])
    // One deep dimension of two recalled (50) minus one distractor penalty (25).
    expect(json.evaluation.fdrs).toBe(25)
  })

  it('scores a full deep selection without a distractor penalty', async () => {
    const res = await POST(
      post({
        setId: caseSet.id,
        submission: submission({
          selectedDimensionIds: caseSet.dimensions
            .filter((d) => d.isDeepDimension)
            .map((d) => d.id),
        }),
      }),
    )
    const json = (await res.json()) as { evaluation: Evaluation }
    expect(json.evaluation.fdrs).toBe(100)
    expect(json.evaluation.superficialDistractorsChosen).toEqual([])
  })
})

describe('POST /api/contrasting defaulted', () => {
  it('names every learner field an empty request filled with the model answer', async () => {
    const res = await POST(post({ setId: caseSet.id }))
    expect(res.status).toBe(200)
    const json = (await res.json()) as { defaulted: string[] }
    expect(json.defaulted).toEqual([
      'inventedMetricName',
      'formulaDescription',
      'selectedDimensionIds',
      'variantRankings',
      'impasseEncountered',
      'reflectionNotes',
    ])
  })

  it('names only the fields a partial request left out', async () => {
    const res = await POST(
      post({
        setId: caseSet.id,
        inventedMetricName: 'Density',
        formulaDescription: 'Mass divided by volume.',
        selectedDimensionIds: [deepDimension.id],
        variantRankings: caseSet.variants.map((v) => v.id),
        impasseEncountered: false,
      }),
    )
    const json = (await res.json()) as { defaulted: string[] }
    expect(json.defaulted).toEqual(['reflectionNotes'])
  })

  it('defaults nothing when a full submission is sent, and the deck reports it too', async () => {
    const full = await POST(post({ setId: caseSet.id, submission: submission() }))
    expect(((await full.json()) as { defaulted: string[] }).defaulted).toEqual([])
    const deck = await POST(post({ action: 'generate_deck', setId: caseSet.id }))
    expect(((await deck.json()) as { defaulted: string[] }).defaulted).toHaveLength(6)
  })
})
