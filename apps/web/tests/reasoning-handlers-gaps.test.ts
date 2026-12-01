import { describe, expect, it } from 'vitest'
import { CANONICAL_CONTRASTING_SETS } from '@learning-hub/core/contrasting'
import { POST as contrasting } from '../src/server/handlers/contrasting/route'
import { POST as inquiry } from '../src/server/handlers/inquiry/route'
import { POST as epistemic } from '../src/server/handlers/epistemic/route'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

const post = (handler: (r: Request) => Promise<Response>, body: unknown) =>
  handler(
    Req('http://localhost/api/x', {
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

describe('reasoning handlers: causal and model-inquiry validation', () => {
  it('causal: unknown variable ids are a 400 instead of a zero answer', async () => {
    const { POST: causal } = await import('../src/server/handlers/causal/route')
    const bad = [
      { action: 'simulate_intervention', interventions: { Nope: 5 } },
      { action: 'evaluate_counterfactual', targetVariableId: 'Nope' },
      { action: 'check_dsep', treatmentVar: 'Nope' },
      { action: 'check_dsep', conditioningSet: ['Nope'] },
      { action: 'grade_diagnostics', diagnosticResponses: { nope: 'a' } },
    ]
    for (const body of bad)
      expect((await post(causal, body)).status, JSON.stringify(body)).toBe(400)
    const ok = await post(causal, {
      action: 'simulate_intervention',
      interventions: { StudyHours: 10 },
    })
    expect(ok.status).toBe(200)
  })

  it('model-inquiry: deck and evaluate refuse an unknown scenario, perturb keeps valid false', async () => {
    const { POST: mi } = await import('../src/server/handlers/model-inquiry/route')
    expect((await post(mi, { action: 'deck', scenarioId: 'nope' })).status).toBe(404)
    const perturb = await post(mi, { action: 'perturb', scenarioId: 'nope', extremeCaseId: 'x' })
    expect(perturb.status).toBe(200)
    expect((await perturb.json()).result.valid).toBe(false)
  })
})
