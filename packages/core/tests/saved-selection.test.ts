/**
 * A saved custom selection (spec 10.111 FDK-001, FDK-002): the stored query is cleaned to the
 * builder's own parameters, and the description line is generated from that query and changes with it.
 */
import { describe, expect, it } from 'vitest'
import {
  cleanSelectionName,
  cleanSelectionQuery,
  describeSelection,
  isOpenQuery,
} from '../src/study-session/saved-selection'

describe('cleanSelectionQuery', () => {
  it('keeps the builder parameters and drops anything else', () => {
    const clean = cleanSelectionQuery({
      tags: 'verb, past',
      limit: '30',
      sort: 'lowest-recall',
      sneaky: 'drop me',
      empty: '',
    })
    expect(clean).toEqual({ tags: 'verb, past', limit: '30', sort: 'lowest-recall' })
  })

  it('is empty for anything that is not a query', () => {
    expect(cleanSelectionQuery(null)).toEqual({})
    expect(cleanSelectionQuery('tags=verb')).toEqual({})
  })
})

describe('cleanSelectionName', () => {
  it('trims, collapses spaces and refuses an empty name', () => {
    expect(cleanSelectionName('  Arabic   verbs ')).toBe('Arabic verbs')
    expect(cleanSelectionName('   ')).toBeNull()
    expect(cleanSelectionName(42)).toBeNull()
  })
})

describe('describeSelection', () => {
  it('names the states, tags, scope, size and order from the query (FDK-002.1)', () => {
    const parts = describeSelection({
      states: '0,2',
      tags: 'verb',
      limit: '30',
      sort: 'lowest-recall',
    })
    expect(parts.map((part) => part.key)).toEqual([
      'l11b.selection.part.states',
      'l11b.selection.part.tags',
      'l11b.selection.part.allDecks',
      'l11b.selection.part.limit',
      'l11b.selection.part.sort',
    ])
    expect(parts[0]!.values.states).toBe('new, review')
    expect(parts[1]!.values.tags).toBe('verb')
  })

  it('changes with the query in the same save (FDK-002.2)', () => {
    const before = describeSelection({ tags: 'verb', limit: '30' })
    const after = describeSelection({ tags: 'verb, noun', limit: '30' })
    expect(after[0]!.values.tags).toBe('verb, noun')
    expect(before[0]!.values.tags).toBe('verb')
  })
})

describe('isOpenQuery', () => {
  it('is true when the selection gathers everything', () => {
    expect(isOpenQuery({})).toBe(true)
    expect(isOpenQuery({ sort: 'most-overdue', limit: '20' })).toBe(true)
    expect(isOpenQuery({ tags: 'verb' })).toBe(false)
  })
})
