/**
 * @file packages/core/tests/filters.test.ts
 * @description Filter and sort state a reader can hear and undo (LDG-004).
 */

import { describe, expect, it } from 'vitest'
import {
  FILTERS_STORAGE_KEY,
  clearFilters,
  filterChips,
  parseFilters,
  removeFilter,
  serializeFilters,
  summaryLine,
  type ActiveFilter,
} from '../src/large/filters'

const tag: ActiveFilter = { key: 'tag', value: 'math', label: 'Math' }
const due: ActiveFilter = { key: 'status', value: 'due', label: 'Due today' }

describe('filterChips', () => {
  it('gives every filter a chip with its own remove label', () => {
    expect(filterChips([tag, due])).toEqual([
      {
        id: 'tag:math',
        label: 'Math',
        removeLabelKey: 'a16.large.removeFilter',
        params: { filter: 'Math' },
      },
      {
        id: 'status:due',
        label: 'Due today',
        removeLabelKey: 'a16.large.removeFilter',
        params: { filter: 'Due today' },
      },
    ])
  })

  it('has no chips for no filters', () => {
    expect(filterChips([])).toEqual([])
  })
})

describe('summaryLine', () => {
  it('names the sort even with no filters', () => {
    expect(summaryLine({ filters: [], sort: null }).key).toBe('a16.large.summaryPlain')
    expect(summaryLine({ filters: [], sort: 'newest' })).toEqual({
      key: 'a16.large.summarySortOnly',
      params: { sort: 'newest' },
    })
  })

  it('counts the filters and names the sort', () => {
    expect(summaryLine({ filters: [tag], sort: null })).toEqual({
      key: 'a16.large.summaryFilters',
      params: { count: 1 },
    })
    expect(summaryLine({ filters: [tag, due], sort: 'due' })).toEqual({
      key: 'a16.large.summaryFiltersSort',
      params: { count: 2, sort: 'due' },
    })
  })
})

describe('removing filters', () => {
  it('removes one and keeps the order of the rest', () => {
    expect(removeFilter([tag, due], 'tag', 'math')).toEqual([due])
    expect(removeFilter([tag, due], 'tag', 'other')).toEqual([tag, due])
  })

  it('clears them all', () => {
    expect(clearFilters()).toEqual([])
  })
})

describe('storing the filter set', () => {
  it('round trips', () => {
    expect(parseFilters(serializeFilters([tag, due]))).toEqual([tag, due])
  })

  it('reads nothing from nothing', () => {
    expect(parseFilters(null)).toEqual([])
    expect(parseFilters('')).toEqual([])
    expect(parseFilters('{not json')).toEqual([])
    expect(parseFilters('{"a":1}')).toEqual([])
  })

  it('drops a malformed entry and keeps the rest', () => {
    const raw = JSON.stringify([
      { k: 'tag', v: 'math', l: 'Math' },
      { k: 'status' },
      { k: '', v: 'x', l: 'X' },
      { k: 'status', v: 'due', l: 'Due today' },
    ])
    expect(parseFilters(raw)).toEqual([tag, due])
  })

  it('has a stable storage key', () => {
    expect(FILTERS_STORAGE_KEY).toBe('lh.large.filters')
  })
})
