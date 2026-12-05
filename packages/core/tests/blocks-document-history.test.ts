import { describe, expect, it } from 'vitest'
import {
  HISTORY_LIMIT,
  canRedo,
  canUndo,
  createHistory,
  currentEntry,
  pushHistory,
  redoHistory,
  replaceCurrent,
  undoHistory,
} from '../src/blocks/index'

describe('document history', () => {
  it('starts with the current document and nothing to undo', () => {
    const h = createHistory('a', 1)
    expect(currentEntry(h)).toEqual({ value: 'a', caret: 1 })
    expect(canUndo(h)).toBe(false)
    expect(canRedo(h)).toBe(false)
  })

  it('steps back and forward across two documents', () => {
    let h = createHistory('a', 1)
    h = pushHistory(h, { value: 'ab', caret: 2 })
    const back = undoHistory(h)
    expect(back).not.toBeNull()
    expect(back!.entry).toEqual({ value: 'a', caret: 1 })
    expect(redoHistory(back!.state)!.entry).toEqual({ value: 'ab', caret: 2 })
  })

  it('refuses to step past either end', () => {
    const h = createHistory('a', 0)
    expect(undoHistory(h)).toBeNull()
    expect(redoHistory(h)).toBeNull()
  })

  it('ignores a step that changes nothing', () => {
    const h = pushHistory(createHistory('a', 0), { value: 'a', caret: 3 })
    expect(h.entries).toHaveLength(1)
  })

  it('drops the redo tail when a new step arrives after an undo', () => {
    let h = createHistory('a', 0)
    h = pushHistory(h, { value: 'ab', caret: 0 })
    h = pushHistory(h, { value: 'abc', caret: 0 })
    h = undoHistory(h)!.state
    h = pushHistory(h, { value: 'abd', caret: 0 })
    expect(h.entries.map((e) => e.value)).toEqual(['a', 'ab', 'abd'])
    expect(canRedo(h)).toBe(false)
  })

  it('replaces the current step while a burst coalesces', () => {
    let h = createHistory('a', 0)
    h = pushHistory(h, { value: 'ab', caret: 2 })
    h = replaceCurrent(h, { value: 'abc', caret: 3 })
    expect(h.entries.map((e) => e.value)).toEqual(['a', 'abc'])
    expect(currentEntry(h).caret).toBe(3)
  })

  it('never replaces the first step, so undo always has a target', () => {
    const h = replaceCurrent(createHistory('a', 0), { value: 'ab', caret: 2 })
    expect(h.entries.map((e) => e.value)).toEqual(['a', 'ab'])
  })

  it('caps the list and keeps the newest steps', () => {
    let h = createHistory('0', 0)
    for (let i = 1; i <= HISTORY_LIMIT + 20; i++) h = pushHistory(h, { value: String(i), caret: 0 })
    expect(h.entries).toHaveLength(HISTORY_LIMIT)
    expect(currentEntry(h).value).toBe(String(HISTORY_LIMIT + 20))
  })
})
