/**
 * What may resurface (spec 05.42 KNW-552): daily notes and done notes are out by default, spaces and
 * tags can be included or excluded, and the filters run before the picks.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_RESURFACE_FILTERS,
  RESURFACE_EMPTY_POOL_MESSAGE,
  checkResurfaceFilters,
  filterResurfaceCandidates,
  isDoneStatus,
  parseStoredResurfaceFilters,
  resurfaceFilterReason,
  type ResurfaceFilterContext,
} from '../src/knowledge/resurface-filter'

const ctx = (over: Partial<ResurfaceFilterContext> = {}): ResurfaceFilterContext => ({
  spaceId: 'space-1',
  tags: ['alpha'],
  daily: false,
  status: null,
  ...over,
})

describe('defaults', () => {
  it('keeps daily notes and done notes out of the pool', () => {
    expect(resurfaceFilterReason(ctx({ daily: true }))).toBe('daily')
    expect(resurfaceFilterReason(ctx({ status: 'done' }))).toBe('done')
    expect(resurfaceFilterReason(ctx({ status: 'DONE' }))).toBe('done')
    expect(resurfaceFilterReason(ctx())).toBeNull()
  })

  it('lets the person opt back in', () => {
    const filters = {
      ...DEFAULT_RESURFACE_FILTERS,
      includeDailyNotes: true,
      includeDoneNotes: true,
    }
    expect(resurfaceFilterReason(ctx({ daily: true }), filters)).toBeNull()
    expect(resurfaceFilterReason(ctx({ status: 'done' }), filters)).toBeNull()
  })
})

describe('spaces and tags', () => {
  it('excludes a space and includes only listed spaces', () => {
    expect(
      resurfaceFilterReason(ctx(), { ...DEFAULT_RESURFACE_FILTERS, excludeSpaces: ['space-1'] }),
    ).toBe('space')
    expect(
      resurfaceFilterReason(ctx(), { ...DEFAULT_RESURFACE_FILTERS, includeSpaces: ['space-2'] }),
    ).toBe('space')
    expect(
      resurfaceFilterReason(ctx(), { ...DEFAULT_RESURFACE_FILTERS, includeSpaces: ['space-1'] }),
    ).toBeNull()
  })

  it('excludes and includes tags on the tag key, so case does not matter', () => {
    expect(
      resurfaceFilterReason(ctx(), { ...DEFAULT_RESURFACE_FILTERS, excludeTags: ['alpha'] }),
    ).toBe('tag')
    expect(
      resurfaceFilterReason(ctx({ tags: ['Alpha'] }), {
        ...DEFAULT_RESURFACE_FILTERS,
        excludeTags: ['alpha'],
      }),
    ).toBe('tag')
    expect(
      resurfaceFilterReason(ctx(), { ...DEFAULT_RESURFACE_FILTERS, includeTags: ['beta'] }),
    ).toBe('tag')
    expect(
      resurfaceFilterReason(ctx(), { ...DEFAULT_RESURFACE_FILTERS, includeTags: ['alpha'] }),
    ).toBeNull()
  })
})

describe('stored filters', () => {
  it('refuses a wrong type and falls back to the defaults on junk', () => {
    expect(checkResurfaceFilters({ excludeTags: 'alpha' }).ok).toBe(false)
    expect(checkResurfaceFilters({ includeDailyNotes: 'yes' }).ok).toBe(false)
    expect(checkResurfaceFilters(null).ok).toBe(false)
    expect(parseStoredResurfaceFilters('not json')).toEqual(DEFAULT_RESURFACE_FILTERS)
    expect(parseStoredResurfaceFilters('{"includeDailyNotes":true}')).toEqual({
      ...DEFAULT_RESURFACE_FILTERS,
      includeDailyNotes: true,
    })
  })

  it('reads a done status in any case', () => {
    expect(isDoneStatus('Done')).toBe(true)
    expect(isDoneStatus('in progress')).toBe(false)
    expect(isDoneStatus(null)).toBe(false)
  })
})

describe('pool', () => {
  it('filters before the picks and keeps the order of what is left', () => {
    const candidates = [
      { id: 'a', filterContext: ctx() },
      { id: 'b', filterContext: ctx({ daily: true }) },
      { id: 'c', filterContext: ctx({ tags: ['beta'] }) },
    ]
    expect(filterResurfaceCandidates(candidates).map((c) => c.id)).toEqual(['a', 'c'])
    expect(
      filterResurfaceCandidates(candidates, {
        ...DEFAULT_RESURFACE_FILTERS,
        excludeTags: ['beta'],
      }).map((c) => c.id),
    ).toEqual(['a'])
  })

  it('has a message key for an empty pool', () => {
    expect(RESURFACE_EMPTY_POOL_MESSAGE).toBe('resurface.emptyPool')
    expect(filterResurfaceCandidates([])).toEqual([])
  })
})
