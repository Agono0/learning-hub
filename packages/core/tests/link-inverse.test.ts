/**
 * Typed relations from the other side (spec 05 KNW-182): every type has an inverse, an unknown type
 * falls back to related, a mutual pair reads once in each panel, a contradiction shows on both rows,
 * and a prerequisite cycle is marked and never dropped.
 */
import { describe, expect, it } from 'vitest'
import {
  LINK_TYPES,
  contradictionPairs,
  inverseOf,
  mutualPairs,
  prereqCycles,
  relationRows,
  type TypedRelation,
} from '../src/knowledge-graph/link-inverse'

const rel = (from: string, to: string, type: TypedRelation['type']): TypedRelation => ({
  from,
  to,
  type,
})

describe('inverse table', () => {
  it('defines an inverse for every type', () => {
    const table = LINK_TYPES.map((type) => [type, inverseOf(type).fallback])
    expect(table).toEqual([
      ['related', 'related'],
      ['supports', 'supported by'],
      ['contradicts', 'contradicted by'],
      ['refines', 'refined by'],
      ['parent-of', 'child of'],
      ['prereq', 'requires before'],
    ])
    expect(inverseOf('supports').labelKey).toBe('link.inverse.supports')
    expect(inverseOf('supports').unknown).toBe(false)
  })

  it('falls back to related and says the type was unknown', () => {
    const fallback = inverseOf('depends-on')
    expect(fallback.type).toBe('related')
    expect(fallback.fallback).toBe('related')
    expect(fallback.unknown).toBe(true)
    expect(inverseOf(null).unknown).toBe(false)
  })
})

describe('pairs', () => {
  it('counts a mutual pair once', () => {
    expect(mutualPairs([rel('a', 'b', 'supports'), rel('b', 'a', 'supports')])).toBe(1)
    expect(mutualPairs([rel('a', 'b', 'supports'), rel('b', 'a', 'refines')])).toBe(0)
    expect(mutualPairs([rel('a', 'b', 'supports')])).toBe(0)
  })

  it('reports a contradiction pair once, with the contradicting side first', () => {
    expect(contradictionPairs([rel('a', 'b', 'supports'), rel('b', 'a', 'contradicts')])).toEqual([
      { a: 'b', b: 'a', types: ['contradicts', 'supports'] },
    ])
    expect(
      contradictionPairs([rel('a', 'b', 'contradicts'), rel('b', 'a', 'contradicts')]),
    ).toEqual([])
  })
})

describe('prerequisite cycles', () => {
  it('marks both pages of a two step cycle', () => {
    const cycles = prereqCycles([rel('a', 'b', 'prereq'), rel('b', 'a', 'prereq')])
    expect([...cycles].sort()).toEqual(['a', 'b'])
  })

  it('marks a longer cycle and leaves a plain chain alone', () => {
    const cycles = prereqCycles([
      rel('a', 'b', 'prereq'),
      rel('b', 'c', 'prereq'),
      rel('c', 'a', 'prereq'),
      rel('c', 'd', 'prereq'),
    ])
    expect([...cycles].sort()).toEqual(['a', 'b', 'c'])
    expect([...prereqCycles([rel('a', 'b', 'prereq'), rel('b', 'c', 'prereq')])]).toEqual([])
  })

  it('marks a self loop and ignores other types', () => {
    expect([...prereqCycles([rel('a', 'a', 'prereq')])]).toEqual(['a'])
    expect([...prereqCycles([rel('a', 'b', 'supports'), rel('b', 'a', 'supports')])]).toEqual([])
  })
})

describe('panel rows', () => {
  it('reads an outgoing relation as its own type and an incoming one as the inverse', () => {
    const rows = relationRows([rel('a', 'b', 'supports'), rel('c', 'a', 'refines')], 'a')
    expect(rows.map((row) => [row.otherId, row.direction, row.labelKey, row.fallback])).toEqual([
      ['b', 'out', 'link.type.supports', 'supports'],
      ['c', 'in', 'link.inverse.refines', 'refined by'],
    ])
  })

  it('marks a mutual pair on both rows', () => {
    const rows = relationRows([rel('a', 'b', 'supports'), rel('b', 'a', 'supports')], 'a')
    expect(rows).toHaveLength(1)
    expect(rows[0]!.mutual).toBe(true)
  })

  it('warns on both rows of a contradiction', () => {
    const relations = [rel('a', 'b', 'supports'), rel('b', 'a', 'contradicts')]
    expect(relationRows(relations, 'a')[0]!.warning).toBe('contradiction')
    expect(relationRows(relations, 'b')[0]!.warning).toBe('contradiction')
  })

  it('marks a prerequisite cycle on both sides and never drops the row', () => {
    const relations = [rel('a', 'b', 'prereq'), rel('b', 'a', 'prereq')]
    const a = relationRows(relations, 'a')
    const b = relationRows(relations, 'b')
    expect(a).toHaveLength(1)
    expect(a[0]!.cycle).toBe(true)
    expect(b[0]!.cycle).toBe(true)
  })

  it('leaves a page that is not in the relation out', () => {
    expect(relationRows([rel('a', 'b', 'supports')], 'z')).toEqual([])
  })
})
