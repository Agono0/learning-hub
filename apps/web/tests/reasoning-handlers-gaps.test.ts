import { describe, expect, it } from 'vitest'
import { CANONICAL_CONTRASTING_SETS } from '@learning-hub/core/contrasting'
import { POST as contrasting } from '../src/server/handlers/contrasting/route'
import { POST as inquiry } from '../src/server/handlers/inquiry/route'
import { POST as epistemic } from '../src/server/handlers/epistemic/route'

const post = (handler: (r: Request) => Promise<Response>, body: unknown) =>
  handler(
    new Request('http://localhost/api/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('reasoning handlers: unknown ids and pass-through (RSN-153, RSN-111)', () => {
  it('contrasting: an unknown setId is a 404, not the first set', async () => {
    expect((await post(contrasting, { setId: 'nope' })).status).toBe(404)
  })

  it('contrasting: cdtsBaseline scales the deck', async () => {
    const setId = CANONICAL_CONTRASTING_SETS[0]!.id
    const low = await (
      await post(contrasting, { action: 'generate_deck', setId, cdtsBaseline: 0 })
    ).json()
    const high = await (
      await post(contrasting, { action: 'generate_deck', setId, cdtsBaseline: 100 })
    ).json()
    expect(low.cards[0].fsrsParameters.stability).toBe(3.5)
    expect(high.cards[0].fsrsParameters.stability).toBe(7.5)
    expect(
      (await post(contrasting, { action: 'generate_deck', setId, cdtsBaseline: 101 })).status,
    ).toBe(400)
  })

  it('inquiry: an unknown labId is a 404', async () => {
    expect((await post(inquiry, { labId: 'nope' })).status).toBe(404)
  })

  it('epistemic: only the moving stanza window type is accepted', async () => {
    const res = await post(epistemic, { config: { windowSize: 3, windowType: 'fixed_segment' } })
    expect(res.status).toBe(400)
  })
})
