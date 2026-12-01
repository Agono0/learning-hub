/**
 * @file packages/core/tests/paging.test.ts
 * @description Load more, its status and its stop (LDG-002).
 */

import { describe, expect, it } from 'vitest'
import {
  MAX_AUTO_LOADS,
  canAutoLoad,
  focusAfterAppend,
  hasMore,
  pagingLabel,
  pagingState,
  retryAllowed,
} from '../src/large/paging'

describe('pagingState', () => {
  it('normalizes counts and a finished list', () => {
    expect(pagingState({ loaded: 40, total: 40 }).status).toBe('done')
    expect(pagingState({ loaded: -3, total: -1 })).toEqual({
      loaded: 0,
      total: 0,
      status: 'done',
      autoLoads: 0,
    })
    expect(pagingState({ loaded: 2.9, total: null }).loaded).toBe(2)
  })

  it('keeps an unknown total unknown', () => {
    expect(pagingState({ loaded: 20 }).total).toBeNull()
  })
})

describe('hasMore', () => {
  it('knows when the list is finished', () => {
    expect(hasMore(pagingState({ loaded: 10, total: 10 }))).toBe(false)
    expect(hasMore(pagingState({ loaded: 10, total: 30 }))).toBe(true)
    expect(hasMore(pagingState({ loaded: 10, total: null }))).toBe(true)
  })
})

describe('canAutoLoad', () => {
  it('stops automatic loading after the allowed pages', () => {
    expect(canAutoLoad(pagingState({ loaded: 0, total: 100, autoLoads: MAX_AUTO_LOADS - 1 }))).toBe(
      true,
    )
    expect(canAutoLoad(pagingState({ loaded: 0, total: 100, autoLoads: MAX_AUTO_LOADS }))).toBe(
      false,
    )
  })

  it('stops on an error and while a page is in flight', () => {
    expect(canAutoLoad(pagingState({ loaded: 0, total: 100, status: 'error' }))).toBe(false)
    expect(canAutoLoad(pagingState({ loaded: 0, total: 100, status: 'loading' }))).toBe(false)
  })

  it('stops when there is nothing left', () => {
    expect(canAutoLoad(pagingState({ loaded: 100, total: 100 }))).toBe(false)
  })
})

describe('pagingLabel', () => {
  it('always carries the loaded count', () => {
    expect(pagingLabel(pagingState({ loaded: 20, total: 100 }))).toEqual({
      key: 'a16.large.loadMore',
      params: { loaded: 20, total: 100 },
    })
    expect(pagingLabel(pagingState({ loaded: 20, total: 100, status: 'loading' }))).toEqual({
      key: 'a16.large.loading',
      params: { loaded: 20 },
    })
  })

  it('says a failed page failed rather than reading as no more results', () => {
    expect(pagingLabel(pagingState({ loaded: 20, total: 100, status: 'error' }))).toEqual({
      key: 'a16.large.retry',
      params: { loaded: 20 },
    })
    expect(retryAllowed(pagingState({ loaded: 20, total: 100, status: 'error' }))).toBe(true)
    expect(retryAllowed(pagingState({ loaded: 20, total: 100 }))).toBe(false)
  })

  it('says when everything is shown', () => {
    expect(pagingLabel(pagingState({ loaded: 100, total: 100 }))).toEqual({
      key: 'a16.large.done',
      params: { loaded: 100 },
    })
  })
})

describe('focusAfterAppend', () => {
  it('keeps focus on the control while pages remain', () => {
    expect(focusAfterAppend(pagingState({ loaded: 20, total: 100 }))).toBe('load-more')
    expect(focusAfterAppend(pagingState({ loaded: 100, total: 100 }))).toBeNull()
  })
})
