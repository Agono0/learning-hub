/** The per-block composition gate (COL-006 rule 6): remote text waits out an IME composition. */
import { describe, expect, it } from 'vitest'
import { BlockCompositionGate } from '../src/components/collab/composition-gate'

describe('BlockCompositionGate', () => {
  it('applies remote text immediately when nobody is composing', () => {
    const gate = new BlockCompositionGate<string>()
    expect(gate.push('b1', 'remote')).toEqual(['remote'])
    expect(gate.isComposing('b1')).toBe(false)
  })

  it('holds remote text for the composing block and releases it in order on end', () => {
    const gate = new BlockCompositionGate<string>()
    gate.begin('b1')
    expect(gate.push('b1', 'first')).toEqual([])
    expect(gate.push('b1', 'second')).toEqual([])
    expect(gate.isComposing('b1')).toBe(true)
    expect(gate.end('b1')).toEqual(['first', 'second'])
    expect(gate.isComposing('b1')).toBe(false)
    expect(gate.push('b1', 'later')).toEqual(['later'])
  })

  it('holds only the composing block, not the rest of the page', () => {
    const gate = new BlockCompositionGate<string>()
    gate.begin('b1')
    expect(gate.push('b1', 'held')).toEqual([])
    expect(gate.push('b2', 'passes')).toEqual(['passes'])
    expect(gate.end('b2')).toEqual([])
  })

  it('releases nothing when composition ends with nothing held', () => {
    const gate = new BlockCompositionGate<string>()
    gate.begin('b1')
    expect(gate.end('b1')).toEqual([])
  })
})
