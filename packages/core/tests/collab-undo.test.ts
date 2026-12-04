import { describe, expect, it } from 'vitest'
import {
  CompositionBuffer,
  DivergenceTracker,
  UndoStack,
  type UndoEntry,
} from '../src/collaborative/undo'

function entry(id: string): UndoEntry {
  return { id, blockId: 'b1', before: 'a', after: 'b', at: 1 }
}

describe('UndoStack', () => {
  it('records a local entry and undoes it', () => {
    const stack = new UndoStack()
    expect(stack.record(entry('1'), 'local')).toBe(true)
    expect(stack.canUndo()).toBe(true)
    expect(stack.undo()?.id).toBe('1')
    expect(stack.canUndo()).toBe(false)
  })

  it('refuses a remote entry', () => {
    const stack = new UndoStack()
    expect(stack.record(entry('1'), 'remote')).toBe(false)
    expect(stack.size).toBe(0)
  })

  it('undoes the local edit after a remote edit', () => {
    const stack = new UndoStack()
    stack.record(entry('local'), 'local')
    stack.record(entry('remote'), 'remote')
    expect(stack.undo()?.id).toBe('local')
  })

  it('drops the oldest entry when the limit is reached', () => {
    const stack = new UndoStack(2)
    stack.record(entry('1'), 'local')
    stack.record(entry('2'), 'local')
    stack.record(entry('3'), 'local')
    expect(stack.size).toBe(2)
    expect(stack.undo()?.id).toBe('3')
    expect(stack.undo()?.id).toBe('2')
  })

  it('clears', () => {
    const stack = new UndoStack()
    stack.record(entry('1'), 'local')
    stack.clear()
    expect(stack.canUndo()).toBe(false)
  })
})

describe('CompositionBuffer', () => {
  it('passes an op straight through when not composing', () => {
    const buffer = new CompositionBuffer<string>()
    expect(buffer.push('a')).toEqual(['a'])
  })

  it('buffers while composing and returns the ops in order', () => {
    const buffer = new CompositionBuffer<string>()
    buffer.begin()
    expect(buffer.push('a')).toEqual([])
    expect(buffer.push('b')).toEqual([])
    expect(buffer.bufferedCount).toBe(2)
    expect(buffer.end()).toEqual(['a', 'b'])
    expect(buffer.isComposing).toBe(false)
  })
})

describe('DivergenceTracker', () => {
  it('does not diverge on equal hashes', () => {
    const tracker = new DivergenceTracker()
    expect(tracker.check('x', 'x')).toEqual({ diverged: false, counter: 0 })
  })

  it('counts a divergence', () => {
    const tracker = new DivergenceTracker()
    expect(tracker.check('x', 'y')).toEqual({ diverged: true, counter: 1 })
    expect(tracker.check('x', 'z')).toEqual({ diverged: true, counter: 2 })
    expect(tracker.counter).toBe(2)
  })
})

describe('UndoStack.list', () => {
  it('reads the stack oldest first and does not pop', () => {
    const stack = new UndoStack()
    stack.record({ id: '1', blockId: 'b1', before: '', after: 'a', at: 1 }, 'local')
    stack.record({ id: '2', blockId: 'b2', before: '', after: 'b', at: 2 }, 'local')
    expect(stack.list().map((e) => e.id)).toEqual(['1', '2'])
    expect(stack.size).toBe(2)
    expect(stack.undo()?.id).toBe('2')
  })

  it('never lists a remote entry, because a remote entry is never stored', () => {
    const stack = new UndoStack()
    expect(stack.record({ id: 'r', blockId: 'b1', before: '', after: 'x', at: 1 }, 'remote')).toBe(
      false,
    )
    expect(stack.list()).toEqual([])
  })
})
