/**
 * @file apps/web/tests/spec-44-45-additive-reports.test.ts
 * @description Pins two additive response fields: `unknownCodeIds` on POST /api/epistemic
 * (RSN-111 rule 4) and `defaulted` on POST /api/anchored (CLO-108 rule 6).
 */
import { describe, expect, it } from 'vitest'
import { findUnknownAppliedCodes } from '@learning-hub/core/epistemic/ena-engine'
import { POST as epistemicPOST } from '../src/server/handlers/epistemic/route'
import { POST as anchoredPOST } from '../src/server/handlers/anchored/route'
import { OwnerRequest as Request } from './helpers/principal'

const json = (url: string, body: object) =>
  new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

describe('findUnknownAppliedCodes', () => {
  it('lists each unknown id once, sorted, and ignores known ids', () => {
    const utterances = [
      { appliedCodes: ['a', 'zz', 'b'] },
      { appliedCodes: ['zz', 'ghost'] },
      { appliedCodes: [] },
    ]
    expect(findUnknownAppliedCodes(utterances, [{ id: 'a' }, { id: 'b' }])).toEqual(['ghost', 'zz'])
  })

  it('returns an empty list when every applied code is known', () => {
    expect(findUnknownAppliedCodes([{ appliedCodes: ['a'] }], [{ id: 'a' }])).toEqual([])
  })
})

describe('POST /api/epistemic unknownCodeIds', () => {
  const codes = [
    { id: 'c1', label: 'One', category: 'domain_knowledge', description: 'first' },
    { id: 'c2', label: 'Two', category: 'cognitive_process', description: 'second' },
  ]
  const utterances = [
    {
      id: 'u1',
      unitId: 'x',
      conversationId: 'k',
      lineIndex: 0,
      timestamp: '2026-01-01T00:00:00Z',
      speaker: 'A',
      text: 'one two',
      appliedCodes: ['c1', 'c2', 'nope'],
    },
  ]

  it('reports an applied code that is not in the code list', async () => {
    const res = await epistemicPOST(
      json('http://localhost/api/epistemic', { action: 'build_model', codes, utterances }),
    )
    expect(res.status).toBe(200)
    const data = (await res.json()) as { unknownCodeIds: string[] }
    expect(data.unknownCodeIds).toEqual(['nope'])
  })

  it('reports an empty list when all applied codes are known', async () => {
    const clean = [{ ...utterances[0]!, appliedCodes: ['c1', 'c2'] }]
    const res = await epistemicPOST(
      json('http://localhost/api/epistemic', {
        action: 'build_model',
        codes,
        utterances: clean,
      }),
    )
    const data = (await res.json()) as { unknownCodeIds: string[] }
    expect(data.unknownCodeIds).toEqual([])
  })
})

describe('POST /api/anchored defaulted', () => {
  it('names the answer fields a partial payload left to the model answer', async () => {
    const res = await anchoredPOST(
      json('http://localhost/api/anchored', { finalDecisionChoice: 'delay_departure' }),
    )
    expect(res.status).toBe(200)
    const data = (await res.json()) as { defaulted: string[] }
    expect(data.defaulted).toEqual([
      'extractedDataValues',
      'subGoalSequence',
      'calculatedSubGoalOutputs',
      'decisionJustification',
    ])
  })

  it('defaults nothing when a full submission object is sent', async () => {
    const res = await anchoredPOST(
      json('http://localhost/api/anchored', {
        submission: {
          caseId: 'case-jasper-flight',
          extractedDataValues: { 'data-headwind': 20 },
          subGoalSequence: [],
          calculatedSubGoalOutputs: {},
          finalDecisionChoice: 'delay_departure',
          decisionJustification: 'own words',
        },
      }),
    )
    expect(res.status).toBe(200)
    const data = (await res.json()) as { defaulted: string[] }
    expect(data.defaulted).toEqual([])
  })
})
