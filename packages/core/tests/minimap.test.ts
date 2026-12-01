import { describe, expect, it } from 'vitest'
import {
  KIND_PATTERNS,
  MAX_SLOTS,
  buildMinimap,
  jumpTargetFor,
  stepSlot,
  visibleOn,
  type Mark,
} from '../src/reading/minimap'

describe('annotation minimap (PRG-007)', () => {
  it('bins marks into slots and keeps the total', () => {
    const marks: Mark[] = [
      { at: 0.05, kind: 'highlight' },
      { at: 0.06, kind: 'highlight' },
      { at: 0.07, kind: 'note' },
      { at: 0.95, kind: 'ink' },
    ]
    const map = buildMinimap(marks, { slots: 10 })
    expect(map.slots).toHaveLength(10)
    expect(map.total).toBe(4)
    expect(map.slots[0]).toMatchObject({ count: 3, dominant: 'highlight' })
    expect(map.slots[9]).toMatchObject({ count: 1, dominant: 'ink' })
    expect(map.slots.reduce((sum, slot) => sum + slot.count, 0)).toBe(4)
  })

  it('ten thousand marks still fit, and the counts add up', () => {
    const marks: Mark[] = Array.from({ length: 10_000 }, (_, i) => ({
      at: i / 10_000,
      kind: i % 3 === 0 ? 'ink' : 'highlight',
    }))
    const map = buildMinimap(marks, { slots: 120 })
    expect(map.slots).toHaveLength(120)
    expect(map.slots.reduce((sum, slot) => sum + slot.count, 0)).toBe(10_000)
    expect(buildMinimap(marks, { slots: 99_999 }).slots).toHaveLength(MAX_SLOTS)
  })

  it('kinds differ by pattern, not only by colour', () => {
    expect(KIND_PATTERNS.highlight).not.toBe(KIND_PATTERNS.note)
    expect(new Set(Object.values(KIND_PATTERNS)).size).toBe(3)
  })

  it('a tap jumps, the keyboard walks, and the ends stop', () => {
    const map = buildMinimap([], { slots: 4 })
    expect(jumpTargetFor(map, 0)).toBeCloseTo(0.125)
    expect(jumpTargetFor(map, 4)).toBeNull()
    expect(jumpTargetFor(map, -1)).toBeNull()
    expect(stepSlot(0, 'ArrowUp', 4)).toBe(0)
    expect(stepSlot(3, 'ArrowDown', 4)).toBe(3)
    expect(stepSlot(1, 'ArrowDown', 4)).toBe(2)
  })

  it('the strip is on the trailing side, and hidden on compact widths', () => {
    expect(buildMinimap([], { direction: 'rtl' }).side).toBe('end')
    expect(buildMinimap([], { direction: 'ltr' }).side).toBe('start')
    expect(visibleOn(true)).toBe(false)
    expect(visibleOn(false)).toBe(true)
  })
})
