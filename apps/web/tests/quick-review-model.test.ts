import { describe, expect, it } from 'vitest'
import { backOf, elapsedMs, pickCurrent, progressOf } from '../src/components/quick-review-model'

describe('backOf', () => {
  it('reads the back the audio repo returns', () => {
    expect(backOf({ id: 1, back: 'Paris' })).toBe('Paris')
  })
  it('falls back to content shapes', () => {
    expect(backOf({ id: 1, content: { basic: { front: 'q', back: 'a' } } })).toBe('a')
    expect(backOf({ id: 1, content: { back: 'b' } })).toBe('b')
  })
  it('returns an empty string when there is no answer text', () => {
    expect(backOf({ id: 1, back: '  ' })).toBe('')
    expect(backOf({ id: 1 })).toBe('')
  })
})

describe('pickCurrent and progressOf', () => {
  const cards = [{ id: 1 }, { id: 2 }, { id: 3 }]
  it('shows the first card not yet graded', () => {
    expect(pickCurrent(cards, new Set())?.id).toBe(1)
    expect(pickCurrent(cards, new Set([1]))?.id).toBe(2)
  })

  it('does not skip a card when the refetch drops the graded one', () => {
    // After grading 1 the server returns [2, 3, 4]. An index cursor would land on 3.
    const refetched = [{ id: 2 }, { id: 3 }, { id: 4 }]
    expect(pickCurrent(refetched, new Set([1]))?.id).toBe(2)
  })

  it('returns undefined when everything shown is graded', () => {
    expect(pickCurrent(cards, new Set([1, 2, 3]))).toBeUndefined()
  })

  it('counts progress from graded ids plus what remains', () => {
    expect(progressOf(cards, new Set())).toEqual({ position: 1, total: 3 })
    expect(progressOf([{ id: 2 }, { id: 3 }, { id: 4 }], new Set([1]))).toEqual({
      position: 2,
      total: 4,
    })
    expect(progressOf([], new Set([1, 2]))).toEqual({ position: 2, total: 2 })
  })
})

describe('elapsedMs', () => {
  it('measures real time and clamps it', () => {
    expect(elapsedMs(1000, 4200)).toBe(3200)
    expect(elapsedMs(1000, 1100)).toBe(500)
    expect(elapsedMs(0, 10_000_000)).toBe(120_000)
    expect(elapsedMs(5000, 1000)).toBe(500)
  })
})
