import { describe, expect, it } from 'vitest'
import { CALIBRATED_APPRENTICESHIP_SUITES } from '@learning-hub/core/apprenticeship/cognitive-apprenticeship-engine'
import { POST } from '../src/server/handlers/apprenticeship/route'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

const suite = Object.values(CALIBRATED_APPRENTICESHIP_SUITES)[0]!
const metrics = (extra: Record<string, unknown>) =>
  POST(
    Req('http://localhost/api/apprenticeship', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'metrics', suiteId: suite.id, stage: 'modeling', ...extra }),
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
