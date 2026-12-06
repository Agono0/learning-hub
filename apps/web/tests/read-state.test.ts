import { describe, expect, it } from 'vitest'
import { readState } from '../src/lib/read-state'

describe('readState', () => {
  it('calls a failed read failed, not empty, when nothing is in hand', () => {
    expect(readState({ isLoading: false, error: new Error('500'), isEmpty: true })).toBe('failed')
  })

  it('keeps stale data visible after a failed refetch', () => {
    // The reader still has rows; the error is shown beside them, not instead of them.
    expect(readState({ isLoading: false, error: new Error('500'), isEmpty: false })).toBe('failed')
  })

  it('is loading before it is anything else', () => {
    expect(readState({ isLoading: true, error: null, isEmpty: true })).toBe('loading')
    expect(readState({ isLoading: true, error: null, isEmpty: false })).toBe('loading')
  })

  it('only reaches empty with no error in hand', () => {
    expect(readState({ isLoading: false, error: null, isEmpty: true })).toBe('empty')
  })

  it('is ready when a successful read returned rows', () => {
    expect(readState({ isLoading: false, error: null, isEmpty: false })).toBe('ready')
  })

  it('treats an undefined error the same as null, because a query hands back both shapes', () => {
    expect(readState({ isLoading: false, error: undefined, isEmpty: true })).toBe('empty')
  })
})
