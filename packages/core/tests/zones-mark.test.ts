import { describe, expect, it } from 'vitest'
import {
  NUDGE_STEP,
  clampRect,
  deleteRegion,
  fromPixels,
  nudgeRegion,
  restoreRegion,
  saveRegion,
  sameRect,
  toPixels,
  type Region,
} from '../src/zones'

const region = (over: Partial<Region> = {}): Region => ({
  id: 'r1',
  page: 1,
  label: 'Diagram',
  kind: 'diagram',
  rect: { x: 0.1, y: 0.2, w: 0.3, h: 0.1 },
  text: '',
  noteIds: [],
  ...over,
})

describe('ZNE-008 region marking', () => {
  it('stores a region in page fractions with its label and type', () => {
    const result = saveRegion([], {
      id: 'r1',
      page: 1,
      label: 'Diagram',
      kind: 'diagram',
      rect: { x: 0.1, y: 0.2, w: 0.3, h: 0.1 },
    })
    expect(result.error).toBeUndefined()
    expect(result.regions).toHaveLength(1)
    expect(result.region!.rect).toEqual({ x: 0.1, y: 0.2, w: 0.3, h: 0.1 })
    expect(result.region!.kind).toBe('diagram')
  })

  it('rejects an empty label with label_required', () => {
    const result = saveRegion([], {
      id: 'r1',
      page: 1,
      label: '   ',
      rect: { x: 0, y: 0, w: 0.2, h: 0.2 },
    })
    expect(result.error).toBe('label_required')
    expect(result.regions).toHaveLength(0)
  })

  it('rejects a zero width region with empty_region', () => {
    const result = saveRegion([], {
      id: 'r1',
      page: 1,
      label: 'Diagram',
      rect: { x: 0.1, y: 0.1, w: 0, h: 0.2 },
    })
    expect(result.error).toBe('empty_region')
  })

  it('gives the same region in pixels on two page sizes and round trips to the same fractions', () => {
    const rect = { x: 0.1, y: 0.2, w: 0.3, h: 0.1 }
    const big = toPixels(rect, { width: 1000, height: 1400 })
    const small = toPixels(rect, { width: 500, height: 700 })
    expect(big).toEqual({ left: 100, top: 280, right: 400, bottom: 420 })
    expect(small).toEqual({ left: 50, top: 140, right: 200, bottom: 210 })
    expect(sameRect(fromPixels(big, { width: 1000, height: 1400 }), rect)).toBe(true)
    expect(sameRect(fromPixels(small, { width: 500, height: 700 }), rect)).toBe(true)
  })

  it('clamps x to 1 minus w when a drag runs past the right edge', () => {
    const clamped = clampRect({ x: 0.9, y: 0.2, w: 0.3, h: 0.1 })
    expect(clamped.x).toBeCloseTo(0.7, 10)
    expect(clamped.w).toBeCloseTo(0.3, 10)
  })

  it('moves and resizes by the keyboard step', () => {
    const moved = nudgeRegion([region()], 'r1', 'right')
    expect(moved[0]!.rect.x).toBeCloseTo(0.1 + NUDGE_STEP, 10)
    const resized = nudgeRegion([region()], 'r1', 'right', true)
    expect(resized[0]!.rect.w).toBeCloseTo(0.3 + NUDGE_STEP, 10)
    expect(resized[0]!.rect.x).toBeCloseTo(0.1, 10)
  })

  it('undo restores the same id and label after a delete', () => {
    const start = [region()]
    const { regions, removed } = deleteRegion(start, 'r1')
    expect(regions).toHaveLength(0)
    const restored = restoreRegion(regions, removed!)
    expect(restored[0]!.id).toBe('r1')
    expect(restored[0]!.label).toBe('Diagram')
  })

  it('does not restore a region twice', () => {
    const start = [region()]
    expect(restoreRegion(start, start[0]!)).toHaveLength(1)
  })
})
