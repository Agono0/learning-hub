/** Bounded undo stack for canvas editors (VRS-006). */
import { describe, expect, it } from 'vitest'
import {
  UNDO_DEPTH,
  canUndo,
  createUndoStack,
  currentUndoState,
  pushUndoState,
  snapshotBytes,
  undoState,
} from '../src/history/undo'

describe('undo stack (VRS-006)', () => {
  it('starts at the initial state with nothing to undo', () => {
    const stack = createUndoStack('blank')
    expect(currentUndoState(stack)).toBe('blank')
    expect(canUndo(stack)).toBe(false)
  })

  it('does not undo past the starting state', () => {
    const stack = createUndoStack('blank')
    const same = undoState(stack)
    expect(same).toBe(stack)
    expect(currentUndoState(same)).toBe('blank')
  })

  it('restores the previous state after a stroke', () => {
    let stack = createUndoStack('blank')
    stack = pushUndoState(stack, 'stroke-1')
    stack = pushUndoState(stack, 'stroke-2')
    expect(canUndo(stack)).toBe(true)
    stack = undoState(stack)
    expect(currentUndoState(stack)).toBe('stroke-1')
    stack = undoState(stack)
    expect(currentUndoState(stack)).toBe('blank')
    expect(canUndo(stack)).toBe(false)
  })

  it('keeps at most 20 undo steps plus the current state', () => {
    let stack = createUndoStack(0)
    for (let i = 1; i <= 50; i++) stack = pushUndoState(stack, i)
    expect(stack.entries.length).toBe(UNDO_DEPTH + 1)
    expect(currentUndoState(stack)).toBe(50)
    let steps = 0
    while (canUndo(stack)) {
      stack = undoState(stack)
      steps++
    }
    expect(steps).toBe(UNDO_DEPTH)
    expect(currentUndoState(stack)).toBe(30)
  })

  it('drops the oldest states first when the cap is reached', () => {
    let stack = createUndoStack('s0', 2)
    stack = pushUndoState(stack, 's1')
    stack = pushUndoState(stack, 's2')
    stack = pushUndoState(stack, 's3')
    expect(stack.entries).toEqual(['s1', 's2', 's3'])
  })

  it('treats a clear as a new snapshot that can be undone', () => {
    let stack = createUndoStack('blank')
    stack = pushUndoState(stack, 'drawing')
    stack = pushUndoState(stack, 'blank-after-clear')
    expect(currentUndoState(stack)).toBe('blank-after-clear')
    stack = undoState(stack)
    expect(currentUndoState(stack)).toBe('drawing')
    stack = undoState(stack)
    expect(currentUndoState(stack)).toBe('blank')
  })

  it('does not change the input stack when pushing or undoing', () => {
    const before = createUndoStack('a', 3)
    const pushed = pushUndoState(before, 'b')
    const undone = undoState(pushed)
    expect(before.entries).toEqual(['a'])
    expect(pushed.entries).toEqual(['a', 'b'])
    expect(undone.entries).toEqual(['a'])
  })

  it('falls back to the default depth for a non-finite depth', () => {
    let stack = createUndoStack(0, Number.NaN)
    for (let i = 1; i <= 30; i++) stack = pushUndoState(stack, i)
    expect(stack.entries.length).toBe(UNDO_DEPTH + 1)
  })
})

describe('undo rules for the ink pad (VRS-006)', () => {
  it('undo is unavailable at the initial state, so the button stays disabled', () => {
    const stack = createUndoStack('blank')
    expect(canUndo(stack)).toBe(false)
    expect(canUndo(pushUndoState(stack, 'stroke'))).toBe(true)
  })

  it('after 25 strokes exactly 20 undos work and the 21st does nothing', () => {
    let stack = createUndoStack(0)
    for (let i = 1; i <= 25; i++) stack = pushUndoState(stack, i)
    let undos = 0
    for (let i = 0; i < 21; i++) {
      const next = undoState(stack)
      if (next !== stack) undos++
      stack = next
    }
    expect(undos).toBe(20)
    expect(currentUndoState(stack)).toBe(5)
  })

  it('clear followed by undo brings the strokes back', () => {
    let stack = createUndoStack<string>('blank')
    stack = pushUndoState(stack, 'stroke-a')
    stack = pushUndoState(stack, 'stroke-b')
    stack = pushUndoState(stack, 'blank-after-clear')
    stack = undoState(stack)
    expect(currentUndoState(stack)).toBe('stroke-b')
  })

  it('estimates a snapshot at device pixel ratio 3 as about 6 MB', () => {
    expect(snapshotBytes(600, 280, 3)).toBe(1800 * 840 * 4)
    expect(snapshotBytes(600, 280, 3)).toBe(6_048_000)
    expect(snapshotBytes(600, 280, 3) * 21).toBe(127_008_000)
  })

  it('treats a missing or invalid device pixel ratio as 1', () => {
    expect(snapshotBytes(600, 280, 0)).toBe(600 * 280 * 4)
    expect(snapshotBytes(600, 280, Number.NaN)).toBe(600 * 280 * 4)
  })
})
