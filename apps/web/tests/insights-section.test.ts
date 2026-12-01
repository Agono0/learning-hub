import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { METHOD_NOTE, SAME_DAY_PAIRING_NOTE } from '@learning-hub/core'
import {
  evidenceLine,
  InsightsMethodNote,
  insightsUrl,
  splitInsights,
} from '../src/components/InsightsSection'

type In = Parameters<typeof splitInsights>[0][number]

const ins = (id: string, r: number | null, n: number, reliable: boolean): In => ({
  id,
  label: id,
  r,
  n,
  direction: r == null || Math.abs(r) <= 0.05 ? 'none' : r > 0 ? 'positive' : 'negative',
  statement: id,
  caveat: '',
  reliable,
  pValue: null,
  confidence: reliable ? 'moderate' : 'low',
  rankR: r,
  outlierSensitive: false,
  lagDays: 0,
})

describe('insightsUrl', () => {
  it('carries the browser timezone offset', () => {
    expect(insightsUrl(-120)).toBe('/api/insights?tzOffset=-120')
    expect(insightsUrl(0)).toBe('/api/insights?tzOffset=0')
  })
})

describe('splitInsights', () => {
  it('keeps a high r from a tiny sample in the folded list', () => {
    const { cards, rest } = splitInsights([ins('tiny', 0.9, 3, false)])
    expect(cards).toHaveLength(0)
    expect(rest.map((i) => i.id)).toEqual(['tiny'])
  })

  it('promotes a reliable r of 0.31 and folds 0.29', () => {
    const { cards, rest } = splitInsights([ins('a', 0.31, 12, true), ins('b', 0.29, 12, true)])
    expect(cards.map((i) => i.id)).toEqual(['a'])
    expect(rest.map((i) => i.id)).toEqual(['b'])
  })

  it('folds null r and preserves order', () => {
    const { cards, rest } = splitInsights([
      ins('x', -0.5, 20, true),
      ins('y', null, 1, false),
      ins('z', 0.4, 15, true),
    ])
    expect(cards.map((i) => i.id)).toEqual(['x', 'z'])
    expect(rest.map((i) => i.id)).toEqual(['y'])
  })
})

describe('evidenceLine', () => {
  it('says how many days the r rests on, so n=12 and n=55 do not read alike', () => {
    expect(evidenceLine({ n: 12, pValue: 0.04, rankR: null })).toBe('n=12 \u00b7 p=0.040')
    expect(evidenceLine({ n: 55, pValue: 0.04, rankR: null })).toBe('n=55 \u00b7 p=0.040')
  })

  it('drops the p value when r is null and keeps a tiny p readable', () => {
    expect(evidenceLine({ n: 3, pValue: null, rankR: null })).toBe('n=3')
    expect(evidenceLine({ n: 40, pValue: 0.0004, rankR: null })).toBe('n=40 \u00b7 p=<0.001')
  })

  it('shows the rank correlation beside r, so one extreme day is visible', () => {
    expect(evidenceLine({ n: 40, pValue: 0.01, rankR: 0.51 })).toBe(
      'n=40 \u00b7 p=0.010 \u00b7 rho=0.51',
    )
  })
})

describe('InsightsMethodNote', () => {
  it('renders the fixed sentences verbatim, in an LTR block', () => {
    const html = renderToStaticMarkup(
      React.createElement(InsightsMethodNote, {
        report: { pairingNote: SAME_DAY_PAIRING_NOTE, methodNote: METHOD_NOTE },
      }),
    )
    // React escapes apostrophes in text nodes; undo that before comparing the sentence.
    const text = html.replace(/&#x27;/g, "'")
    expect(text).toContain(SAME_DAY_PAIRING_NOTE)
    expect(text).toContain(METHOD_NOTE)
    expect(html).toContain('dir="ltr"')
  })

  it('does not paraphrase: whatever core sends is what renders', () => {
    const html = renderToStaticMarkup(
      React.createElement(InsightsMethodNote, { report: { pairingNote: 'A.', methodNote: 'B.' } }),
    )
    expect(html).toContain('>A.<')
    expect(html).toContain('>B.<')
  })
})
