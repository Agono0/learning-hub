/**
 * A failed read is not an empty answer, and the state machine that keeps them apart.
 *
 * These are the decisions every surface used to make for itself, and the ones that were wrong on
 * the pages this class covers: `catch { setRows([]) }` (a failure written as the empty value),
 * `?? []` on a field the payload never carried, and `if (!data) return null` (a failure drawn as
 * nothing at all). `readResultOf` makes the decision once, and `ReadResult` carries the payload
 * only when there is one, so a render cannot reach the empty branch with an error in hand.
 */
import { describe, expect, it } from 'vitest'
import { failedResult, loadingResult, readResultOf, readyResult } from '@/lib/read-state'

describe('readResultOf', () => {
  it('a read that has not answered yet is loading, not empty', () => {
    expect(readResultOf({}).status).toBe('loading')
    expect(readResultOf({ isLoading: true }).status).toBe('loading')
  })

  it('a read that failed is failed, and keeps the error', () => {
    const error = new Error('boom')
    const state = readResultOf({ error, isLoading: false })
    expect(state.status).toBe('failed')
    expect(state.status === 'failed' && state.error).toBe(error)
  })

  it('an answer that is empty is ready, because the read did answer', () => {
    const state = readResultOf({ data: [] as number[] })
    expect(state.status).toBe('ready')
    expect(state.status === 'ready' && state.data).toEqual([])
  })

  it('an answer that is present wins over a failed refetch behind it', () => {
    const state = readResultOf({ data: { rows: [1] }, error: new Error('stale') })
    expect(state.status).toBe('ready')
  })

  it('a falsy answer is still an answer', () => {
    expect(readResultOf({ data: 0 }).status).toBe('ready')
    expect(readResultOf({ data: '' }).status).toBe('ready')
  })

  it('constructors are the only way to reach each state', () => {
    expect(loadingResult()).toEqual({ status: 'loading' })
    expect(failedResult('nope')).toEqual({ status: 'failed', error: 'nope' })
    expect(readyResult([])).toEqual({ status: 'ready', data: [] })
  })
})
