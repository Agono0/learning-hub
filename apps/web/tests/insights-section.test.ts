import { describe, expect, it } from 'vitest'
import { insightsUrl, splitInsights } from '../src/components/InsightsSection'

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
