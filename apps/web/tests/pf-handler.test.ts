/**
 * @file pf-handler.test.ts
 * @description POST /api/productive-failure: schema defaults, scenario fallback, per-field
 * substitution and the response that tells a caller what was invented (PFM-101, PFM-102).
 */

import { describe, expect, it } from 'vitest'
import { POST } from '../src/server/handlers/productive-failure/route'
import { OwnerRequest as Request } from './helpers/principal'

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/productive-failure', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('POST /api/productive-failure defaults', () => {
  it('computes metrics for the default scenario with no action and reports every stand-in', async () => {
    const res = await post({})
    expect(res.status).toBe(200)
    const d = await res.json()
    expect(d.action).toBe('calculate_metrics')
    expect(d.scenarioId).toBe('pf-variance-dispersion')
    expect(d.scenarioFallback).toBe(false)
    expect(d.substituted).toEqual([
      'representations',
      'impasse',
      'consolidationRatings',
      'transferResults',
    ])
    expect(d.metrics.productiveFailureIndex).toBeGreaterThan(0)
    expect(d.deck).toBeUndefined()
  })

  it('flags an unknown scenarioId as a fallback to the first scenario', async () => {
    const d = await (await post({ scenarioId: 'nope' })).json()
    expect(d.scenarioFallback).toBe(true)
    expect(d.scenarioId).not.toBe('nope')
  })

  it('substitutes only the missing inputs', async () => {
    const d = await (
      await post({
        consolidationRatings: { featureAlignment: 90, parameterMapping: 90, invariantGrasp: 90 },
      })
    ).json()
    expect(d.substituted).toEqual(['representations', 'impasse', 'transferResults'])
  })

  it('fills a partial consolidationRatings object from the schema defaults, not a substitution', async () => {
    const d = await (await post({ consolidationRatings: { featureAlignment: 50 } })).json()
    expect(d.substituted).not.toContain('consolidationRatings')
  })

  it('returns metrics and deck together for generate_deck, with the same record', async () => {
    const d = await (await post({ action: 'generate_deck' })).json()
    expect(d.metrics.productiveFailureIndex).toBeGreaterThan(0)
    expect(d.deck.length).toBeGreaterThanOrEqual(3)
    expect(d.substituted).toHaveLength(4)
    expect(d.scenarioFallback).toBe(false)
  })

  it('scores the placeholder representation when none is sent, and says it did', async () => {
    const d = await (await post({ action: 'evaluate_representation' })).json()
    expect(d.representation.title).toBe('Intuitive Hypothesis')
    expect(d.metrics).toBeUndefined()
    expect(d.scenarioFallback).toBe(false)
    expect(d.substituted).toEqual(['representationInput'])
  })

  it('reports nothing substituted when the caller sends its own representation', async () => {
    const d = await (
      await post({
        action: 'evaluate_representation',
        representationInput: {
          title: 'My own model',
          description: 'spread and outliers',
          mechanism: 'variance',
          structuralFeatures: ['spread'],
        },
      })
    ).json()
    expect(d.substituted).toEqual([])
    expect(d.representation.title).toBe('My own model')
  })

  it('names the scenario it actually scored when the id is unknown', async () => {
    const d = await (await post({ action: 'evaluate_representation', scenarioId: 'nope' })).json()
    expect(d.scenarioFallback).toBe(true)
    expect(typeof d.scenarioId).toBe('string')
    expect(d.scenarioId).not.toBe('nope')
  })

  it('rejects an unknown action with 400', async () => {
    const res = await post({ action: 'drop_tables' })
    expect(res.status).toBe(400)
  })
})
