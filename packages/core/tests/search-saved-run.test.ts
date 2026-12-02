import { describe, expect, it } from 'vitest'
import {
  MAX_SAVED_SEARCHES_PER_MEMBER,
  planSavedSearchRun,
  savedSearchQuota,
  sortOrRelevance,
} from '../src/search/saved-run'

/**
 * COL-435 rules 1 to 5, without a database. The rules are about what a saved search IS and what
 * running it does when the workspace has moved on, so they are tested on their own.
 */
describe('planSavedSearchRun', () => {
  it('runs as the runner and never carries results (rules 1 and 2)', () => {
    const run = planSavedSearchRun({ query: 'fractions' }, ['nour'])
    expect(run.runsAs).toBe('runner')
    expect(run.query).toBe('fractions')
    expect(Object.keys(run)).not.toContain('hits')
    expect(Object.keys(run)).not.toContain('results')
  })

  it('drops a filter naming a member who left and keeps running (rule 4)', () => {
    const run = planSavedSearchRun(
      {
        query: 'fractions',
        filters: [
          { key: 'member', value: 'departed' },
          { key: 'tag', value: 'math' },
        ],
      },
      ['nour', 'sam'],
    )
    expect(run.filters).toEqual([{ key: 'tag', value: 'math' }])
    expect(run.dropped).toEqual([{ key: 'member', value: 'departed' }])
    expect(run.droppedMessageKey).toBe('collab.search.saved.filter.dropped')
    // The link it runs is the surviving query, so opening it cannot re-apply the stale value.
    expect(run.link).toContain('q=fractions')
    expect(run.link).toContain('filter=tag%3Amath')
    expect(run.link).not.toContain('departed')
  })

  it('keeps a filter on someone who is still a member', () => {
    const run = planSavedSearchRun({ query: 'q', filters: [{ key: 'owner', value: 'nour' }] }, [
      'nour',
    ])
    expect(run.filters).toHaveLength(1)
    expect(run.dropped).toEqual([])
    expect(run.droppedMessageKey).toBeNull()
  })

  it('drops a member filter it cannot vouch for, which is the safe direction', () => {
    const run = planSavedSearchRun({ query: 'q', filters: [{ key: 'author', value: 'ghost' }] }, [])
    expect(run.filters).toEqual([])
    expect(run.dropped).toHaveLength(1)
  })

  it('leaves non-member filters alone even when their value matches nobody', () => {
    const run = planSavedSearchRun({ query: 'q', filters: [{ key: 'tag', value: 'gone' }] }, [])
    expect(run.filters).toEqual([{ key: 'tag', value: 'gone' }])
    expect(run.dropped).toEqual([])
  })

  it('reads an unknown sort as relevance and keeps a known one', () => {
    expect(planSavedSearchRun({ query: 'q', sort: 'newest' }, []).sort).toBe('newest')
    expect(planSavedSearchRun({ query: 'q', sort: 'sideways' }, []).sort).toBe('relevance')
    expect(planSavedSearchRun({ query: 'q' }, []).sort).toBe('relevance')
    expect(sortOrRelevance(undefined)).toBe('relevance')
    expect(sortOrRelevance('oldest')).toBe('oldest')
  })
})

describe('savedSearchQuota', () => {
  it('allows the 50th and refuses the 51st (rule 5)', () => {
    const at49 = savedSearchQuota(49)
    expect(at49.allowed).toBe(true)
    expect(at49.remaining).toBe(1)
    expect(at49.messageKey).toBeNull()

    const at50 = savedSearchQuota(50)
    expect(at50.allowed).toBe(false)
    expect(at50.remaining).toBe(0)
    expect(at50.messageKey).toBe('collab.search.saved.cap')
    expect(at50.limit).toBe(MAX_SAVED_SEARCHES_PER_MEMBER)
  })

  it('never reports a negative remainder, even if the count is already over', () => {
    expect(savedSearchQuota(80).remaining).toBe(0)
  })
})
