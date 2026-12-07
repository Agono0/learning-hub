/**
 * @file pf-request-defaults.test.ts
 * @description The stand-in chain behind POST /api/productive-failure reports what it invented.
 */

import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PF_SCENARIO_ID,
  getCanonicalPFScenarios,
  resolvePFRequest,
  resolvePFScenario,
  resolveRepresentationInput,
} from '../src/productive-failure'

describe('resolvePFScenario', () => {
  it('finds a known scenario without a fallback flag', () => {
    const r = resolvePFScenario(DEFAULT_PF_SCENARIO_ID)
    expect(r.scenario.id).toBe(DEFAULT_PF_SCENARIO_ID)
    expect(r.scenarioFallback).toBe(false)
  })

  it('falls back to the first canonical scenario for an unknown id and says so', () => {
    const r = resolvePFScenario('no-such-scenario')
    expect(r.scenario.id).toBe(getCanonicalPFScenarios()[0].id)
    expect(r.scenarioFallback).toBe(true)
  })
})

describe('resolvePFRequest', () => {
  it('substitutes and reports all four inputs for a bare request', () => {
    const r = resolvePFRequest(DEFAULT_PF_SCENARIO_ID, {})
    expect(r.substituted).toEqual([
      'representations',
      'impasse',
      'consolidationRatings',
      'transferResults',
    ])
    expect(r.params.representations).toEqual(r.scenario.exemplarStudentRepresentations.slice(0, 2))
    expect(r.params.impasse.impasseDepthScore).toBe(75)
    expect(r.params.consolidationRatings.invariantGrasp).toBe(80)
    expect(r.params.transferResults).toEqual([
      { probeId: r.scenario.transferProbes[0].probeId, isCorrect: true, confidence: 4 },
    ])
  })

  it('treats an empty representations array as missing', () => {
    const r = resolvePFRequest(DEFAULT_PF_SCENARIO_ID, { representations: [] })
    expect(r.substituted).toContain('representations')
  })

  it('substitutes only the fields that are missing and passes the rest through untouched', () => {
    const ratings = { featureAlignment: 10, parameterMapping: 20, invariantGrasp: 30 }
    const results = [{ probeId: 'x', isCorrect: false, confidence: 2 }]
    const r = resolvePFRequest(DEFAULT_PF_SCENARIO_ID, {
      consolidationRatings: ratings,
      transferResults: results,
    })
    expect(r.substituted).toEqual(['representations', 'impasse'])
    expect(r.params.consolidationRatings).toBe(ratings)
    expect(r.params.transferResults).toBe(results)
  })

  it('reports nothing when the caller supplied everything', () => {
    const base = resolvePFRequest(DEFAULT_PF_SCENARIO_ID, {})
    const r = resolvePFRequest(DEFAULT_PF_SCENARIO_ID, base.params)
    expect(r.substituted).toEqual([])
  })
})

describe('resolveRepresentationInput', () => {
  it('passes a caller representation through and reports no substitution', () => {
    const draft = { title: 'Mine', description: 'd', mechanism: 'm', structuralFeatures: ['s'] }
    const r = resolveRepresentationInput(draft)
    expect(r.input).toBe(draft)
    expect(r.substituted).toBe(false)
  })

  it('scores a placeholder when none is sent, and says it did', () => {
    const r = resolveRepresentationInput(undefined)
    expect(r.substituted).toBe(true)
    expect(r.input.title).toBe('Intuitive Hypothesis')
    expect(r.input.description).toBe('')
  })
})
