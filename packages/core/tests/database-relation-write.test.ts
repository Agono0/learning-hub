/**
 * The write side of a relation (DBS-120 rules 4 to 6): the reverse lookup, the repair of a
 * dangling reference, and the relation filter. The read-side helpers keep their own suite.
 */
import { describe, expect, it } from 'vitest'
import { relationMatches, repairRelation, reverseRelations, type CellValue } from '../src/databases'

const rows = (...pairs: [string, CellValue][]) => pairs.map(([id, value]) => ({ id, value }))

describe('reverseRelations', () => {
  it('names the rows that point at the target, in row order', () => {
    const projection = rows(['a', ['target']], ['b', []], ['c', ['other', 'target']])
    expect(reverseRelations({ rows: projection, targetId: 'target' })).toEqual(['a', 'c'])
  })

  it('never counts a row as pointing at itself', () => {
    expect(reverseRelations({ rows: rows(['target', ['target']]), targetId: 'target' })).toEqual([])
  })

  it('answers nothing for an empty target or a cell that is not a relation', () => {
    expect(reverseRelations({ rows: rows(['a', ['target']]), targetId: '' })).toEqual([])
    expect(reverseRelations({ rows: rows(['a', 'target']), targetId: 'target' })).toEqual([])
  })
})

describe('repairRelation', () => {
  it('drops the dangling id and keeps every other target in order', () => {
    expect(repairRelation(['gone', 'live', 'gone2'], 'gone', null)).toEqual(['live', 'gone2'])
  })

  it('points the cell at a live row instead of dropping the reference', () => {
    expect(repairRelation(['gone', 'live'], 'gone', 'replacement')).toEqual(['live', 'replacement'])
  })

  it('deduplicates a replacement the cell already holds', () => {
    expect(repairRelation(['gone', 'live'], 'gone', 'live')).toEqual(['live'])
  })

  it('leaves the cell alone when the id is not in it', () => {
    expect(repairRelation(['live'], 'gone', null)).toEqual(['live'])
  })
})

describe('relationMatches', () => {
  it('any: a single shared target is enough', () => {
    expect(relationMatches(['a', 'b'], ['b', 'c'])).toBe(true)
    expect(relationMatches(['a'], ['c'])).toBe(false)
  })

  it('all: every wanted target has to be there', () => {
    expect(relationMatches(['a', 'b'], ['a', 'b'], 'all')).toBe(true)
    expect(relationMatches(['a'], ['a', 'b'], 'all')).toBe(false)
  })

  it('an empty filter matches the rows with no relation at all', () => {
    expect(relationMatches([], [])).toBe(true)
    expect(relationMatches(['a'], [])).toBe(false)
  })
})
