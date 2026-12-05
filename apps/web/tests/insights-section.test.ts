import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { LANE_EN } from '../../../packages/core/src/i18n/catalogs/lanes'
import { LANE_AR } from '../../../packages/core/src/i18n/catalogs/lanes/ar'
import { LANE_FILES } from '../../../packages/core/src/i18n/catalogs/lanes/files'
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
  // The lane must be registered for a reader to see these sentences, so the tests read the catalog
  // through LANE_FILES and the merged catalogs: a lane that never reaches LANE_FILES fails here
  // instead of passing on a private import.
  const lane = LANE_FILES['insights-method']
  const en = LANE_EN
  const ar = LANE_AR

  const note = (locale: 'en' | 'ar', includesNightBeforePair: boolean) =>
    renderToStaticMarkup(
      React.createElement(InsightsMethodNote, {
        report: { includesNightBeforePair },
        t: createTranslator(locale, { en: LANE_EN, ar: LANE_AR }).t,
      }),
    ).replace(/&#x27;/g, "'")

  it('is registered as a lane, so its keys reach a translator', () => {
    expect(lane).toBeDefined()
    for (const key of [
      'insights.method.pairing',
      'insights.method.pairing.nightBefore',
      'insights.method.checks',
    ]) {
      expect(lane.en[key]).toBeDefined()
      expect(lane.ar[key]).toBeDefined()
      expect(LANE_EN[key]).toBe(lane.en[key])
      expect(LANE_AR[key]).toBe(lane.ar[key])
    }
  })

  it('renders the three sentences from the catalog, not from the response', () => {
    const html = note('en', false)
    expect(html).toContain(en['insights.method.pairing'])
    expect(html).toContain(en['insights.method.checks'])
    expect(html).not.toContain(en['insights.method.pairing.nightBefore'])
  })

  it('shows the night-before exception only when the report carries that pair', () => {
    expect(note('en', true)).toContain(en['insights.method.pairing.nightBefore'])
  })

  it('reads in Arabic on an Arabic page, and leaks no key', () => {
    const html = note('ar', true)
    expect(html).toContain(ar['insights.method.pairing'])
    expect(html).toContain(ar['insights.method.pairing.nightBefore'])
    expect(html).toContain(ar['insights.method.checks'])
    expect(html).not.toContain('insights.method.')
    expect(html).not.toContain(en['insights.method.pairing'])
  })

  it('takes its direction from the page instead of forcing a container', () => {
    const html = note('ar', false)
    // Translated text does not need a container direction; each paragraph asks for its own.
    expect(html).not.toContain('dir="ltr"')
    expect((html.match(/dir="auto"/g) ?? []).length).toBe(2)
  })
})
