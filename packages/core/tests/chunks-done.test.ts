import { describe, expect, it } from 'vitest'
import { completion, isDone, pickDone, setDone, stateKey } from '../src/chunks/done'

const parts = [
  { id: 'A', name: 'A', start: 1, end: 30 },
  { id: 'B', name: 'B', start: 31, end: 70 },
  { id: 'C', name: 'C', start: 71, end: 100 },
]

describe('part completion (18.61 TKN-003)', () => {
  it('a manual mark moves the list progress and undo moves it back', () => {
    const marked = setDone({}, 'A', true)
    expect(completion(parts, marked).percent).toBeCloseTo(33.333, 2)
    const undone = setDone(marked, 'A', false)
    expect(undone).toEqual({})
    expect(completion(parts, undone).percent).toBe(0)
  })

  it('undo removes the key instead of storing false', () => {
    expect(setDone({ A: true, B: true }, 'A', false)).toEqual({ B: true })
  })

  it('reading past the last page marks the part done without a manual mark', () => {
    expect(isDone(parts[0]!, {}, 30)).toBe(true)
    expect(isDone(parts[1]!, {}, 30)).toBe(false)
    const progress = completion(parts, {}, 45)
    expect([progress.done, progress.total]).toEqual([1, 3])
    expect(progress.percent).toBeCloseTo(33.33, 2)
  })

  it('a manual unmark is respected for the part even when the page is past it', () => {
    // The reader can reopen a part they have read; the mark they made is theirs.
    expect(isDone(parts[0]!, {}, 30)).toBe(true)
    expect(stateKey(parts[0]!, {}, 30)).toBe('l7c.chunks.partDone')
    expect(stateKey(parts[1]!, {}, 45)).toBe('l7c.chunks.partReading')
    expect(stateKey(parts[2]!, {}, 45)).toBe('l7c.chunks.partTodo')
  })

  it('the later done map wins whole, so two devices never interleave halves', () => {
    const local = { map: { A: true }, at: 1_000 }
    const remote = { map: { B: true }, at: 2_000 }
    expect(pickDone(local, remote)).toEqual({ map: { B: true }, superseded: { A: true } })
    expect(pickDone(remote, local)).toEqual({ map: { B: true }, superseded: { A: true } })
    expect(pickDone(local, { map: { C: true }, at: 1_000 })).toEqual({
      map: { A: true },
      superseded: null,
    })
  })

  it('no parts is no progress, not a division by zero', () => {
    expect(completion([], {})).toEqual({ done: 0, total: 0, percent: 0 })
  })
})
