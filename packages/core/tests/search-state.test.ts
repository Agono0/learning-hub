import { describe, expect, it } from 'vitest'
import {
  MIN_QUERY_LENGTH,
  noMatchActions,
  saveOutcome,
  searchState,
  stateKey,
  worksWithoutIndex,
  type SearchSituation,
} from '../src/search/state'

function situation(over: Partial<SearchSituation> = {}): SearchSituation {
  return { queryText: 'neural', hitCount: 3, indexState: 'ready', ...over }
}

describe('search states (LSR-007)', () => {
  it('the states are distinct and worded differently', () => {
    const states = [
      searchState(situation({ queryText: '' })),
      searchState(situation({ queryText: 'ne' })),
      searchState(situation({ indexState: 'building' })),
      searchState(situation({ pendingKinds: ['ink'] })),
      searchState(situation({ timedOut: true })),
      searchState(situation({ hitCount: 0 })),
      searchState(situation()),
    ]
    expect(states).toEqual([
      'idle',
      'too-short',
      'building',
      'partial',
      'timeout',
      'no-match',
      'results',
    ])
    expect(new Set(states.map(stateKey)).size).toBe(7)
  })

  it('a query under three characters is a hint, not a scan', () => {
    expect(MIN_QUERY_LENGTH).toBe(3)
    expect(searchState(situation({ queryText: 'ab' }))).toBe('too-short')
    expect(searchState(situation({ queryText: 'abc' }))).toBe('results')
  })

  it('a missing index says so and names what still works', () => {
    expect(searchState(situation({ indexState: 'missing' }))).toBe('building')
    expect(worksWithoutIndex()).toEqual(['title', 'author', 'addedAt'])
  })

  it('a timeout keeps the partial results and a no-match offers two actions', () => {
    expect(searchState(situation({ timedOut: true, hitCount: 5 }))).toBe('timeout')
    expect(noMatchActions()).toEqual([
      'l6.search.action.titlesOnly',
      'l6.search.action.insideDocument',
    ])
  })

  it('a failed index write never fails the save', () => {
    expect(saveOutcome('failed')).toEqual({ saved: true, retryIndexInBackground: true })
    expect(saveOutcome('ok')).toEqual({ saved: true, retryIndexInBackground: false })
  })
})
