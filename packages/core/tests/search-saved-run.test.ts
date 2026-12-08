import { describe, expect, it } from 'vitest'
import { decideSavedSearchRun, planSavedSearchRun, sortOrRelevance } from '../src/search/saved-run'

/**
 * COL-435 rules 1 to 4, and the run cap, without a database. The rules are about what a saved search
 * IS and what running it does when the workspace has moved on, so they are tested on their own.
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

describe('decideSavedSearchRun', () => {
  it('allows the run under the cap and counts it', () => {
    const decision = decideSavedSearchRun({ limit: 200, unreadable: false, used: 0 })
    expect(decision.allowed).toBe(true)
    expect(decision.reason).toBe('ok')
    expect(decision.counts).toBe(true)
    expect(decision.remaining).toBe(199)
  })

  it('refuses the run at the cap, and a refused run does not move the counter', () => {
    const decision = decideSavedSearchRun({ limit: 200, unreadable: false, used: 200 })
    expect(decision.allowed).toBe(false)
    expect(decision.reason).toBe('over-cap')
    expect(decision.messageKey).toBe('collab.search.saved.runsCap')
    expect(decision.remaining).toBe(0)
    expect(decision.counts).toBe(false)
  })

  it('never reports a negative remainder when the count is already over', () => {
    expect(decideSavedSearchRun({ limit: 200, unreadable: false, used: 260 }).remaining).toBe(0)
  })

  it('refuses when the cap cannot be read, rather than reading as unlimited', () => {
    const decision = decideSavedSearchRun({ limit: 200, unreadable: true, used: 0 })
    expect(decision.allowed).toBe(false)
    expect(decision.reason).toBe('unreadable')
    expect(decision.counts).toBe(false)
  })

  it('allows an uncapped plan without counting anything', () => {
    const decision = decideSavedSearchRun({ limit: null, unreadable: false, used: 9_999 })
    expect(decision.allowed).toBe(true)
    expect(decision.remaining).toBeNull()
    expect(decision.counts).toBe(false)
  })
})
