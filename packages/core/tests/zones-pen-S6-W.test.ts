/** ZNE-007 pen handles, grid snap and palm rejection (section 6 slice S6-W; INK zones decision in PR #2088). */
import { describe, expect, it } from 'vitest'
import {
  PALM_CONTACT_PX,
  PALM_IDLE,
  PALM_WINDOW_MS,
  gridStep,
  handleDiameter,
  notePointer,
  rejectsPalm,
  snapRect,
  snapValue,
  type PointerSample,
} from '../src/zones/index'

const s = (over: Partial<PointerSample>): PointerSample => ({
  kind: 'touch',
  type: 'down',
  at: 0,
  contact: 0,
  ...over,
})

describe('handle size (rule 1)', () => {
  it('sizes for the pointer, and large is bigger and never under 44', () => {
    expect(handleDiameter('mouse', 'normal')).toBe(24)
    expect(handleDiameter('pen', 'normal')).toBe(32)
    expect(handleDiameter('touch', 'normal')).toBe(44)
    expect(handleDiameter('mouse', 'large')).toBe(44)
    expect(handleDiameter('touch', 'large')).toBe(66)
  })
})

describe('grid snap (rule 2)', () => {
  it('is off by default and leaves values alone', () => {
    expect(gridStep('off')).toBeNull()
    expect(snapValue(0.123, 'off')).toBe(0.123)
    const r = { x: 0.123, y: 0.2, w: 0.3, h: 0.1 }
    expect(snapRect(r, 'off')).toBe(r)
  })
  it('moves every edge to the nearest line', () => {
    const r = snapRect({ x: 0.12, y: 0.21, w: 0.31, h: 0.12 }, 'coarse')
    expect(r.x).toBeCloseTo(0.1)
    expect(r.y).toBeCloseTo(0.2)
    expect(r.x + r.w).toBeCloseTo(0.45)
    expect(r.y + r.h).toBeCloseTo(0.35)
  })
  it('keeps one step of size and stays inside the page', () => {
    const tiny = snapRect({ x: 0.51, y: 0.51, w: 0.001, h: 0.001 }, 'coarse')
    expect(tiny.w).toBeCloseTo(0.05)
    const edge = snapRect({ x: 0.97, y: 0.97, w: 0.2, h: 0.2 }, 'coarse')
    expect(edge.x + edge.w).toBeLessThanOrEqual(1)
  })
})

describe('palm rejection (rule 3)', () => {
  it('refuses a touch while the pen is down and shortly after', () => {
    let st = notePointer(PALM_IDLE, s({ kind: 'pen', type: 'down', at: 100 }))
    expect(rejectsPalm(st, s({ at: 150 }), true)).toBe(true)
    st = notePointer(st, s({ kind: 'pen', type: 'up', at: 200 }))
    expect(rejectsPalm(st, s({ at: 200 + PALM_WINDOW_MS - 1 }), true)).toBe(true)
    expect(rejectsPalm(st, s({ at: 200 + PALM_WINDOW_MS }), true)).toBe(false)
  })
  it('refuses a wide contact even with no pen, and never refuses pen or mouse', () => {
    expect(rejectsPalm(PALM_IDLE, s({ contact: PALM_CONTACT_PX + 1 }), true)).toBe(true)
    expect(rejectsPalm(PALM_IDLE, s({ contact: 10 }), true)).toBe(false)
    const st = notePointer(PALM_IDLE, s({ kind: 'pen', at: 1 }))
    expect(rejectsPalm(st, s({ kind: 'pen', at: 2 }), true)).toBe(false)
    expect(rejectsPalm(st, s({ kind: 'mouse', at: 2 }), true)).toBe(false)
  })
  it('does nothing when switched off', () => {
    const st = notePointer(PALM_IDLE, s({ kind: 'pen', at: 1 }))
    expect(rejectsPalm(st, s({ at: 2, contact: 99 }), false)).toBe(false)
  })
})
