import { describe, expect, it } from 'vitest'
import {
  addsDependency,
  DEFAULT_OVERSCAN,
  renderedRowCount,
  rowKey,
  supportsVariableRowHeights,
  windowRange,
} from '../src/platform-windowed-list'

const base = { rowHeight: 40, itemCount: 1200, viewportHeight: 600 }

describe('PLAT-995 dependency-free windowed list', () => {
  it('acceptance 1: 1200 rows mount only the visible rows plus overscan', () => {
    const range = windowRange({ ...base, scrollTop: 0 })
    expect(range.totalHeight).toBe(48_000)
    expect(range.startIndex).toBe(0)
    expect(renderedRowCount(range)).toBeLessThanOrEqual(600 / 40 + 1 + DEFAULT_OVERSCAN + 1)
    expect(renderedRowCount(range)).toBeLessThan(30)
  })

  it('rule 1: overscan sits above and below the visible rows', () => {
    const range = windowRange({ ...base, scrollTop: 4_000 })
    expect(range.startIndex).toBe(100 - DEFAULT_OVERSCAN)
    expect(range.offsetY).toBe(range.startIndex * base.rowHeight)
    expect(range.endIndex).toBeGreaterThan(100 + 600 / 40)
  })

  it('rule 1: a custom overscan widens the window', () => {
    const tight = windowRange({ ...base, scrollTop: 4_000, overscan: 0 })
    const loose = windowRange({ ...base, scrollTop: 4_000, overscan: 10 })
    expect(loose.startIndex).toBeLessThan(tight.startIndex)
    expect(loose.endIndex).toBeGreaterThan(tight.endIndex)
  })

  it('acceptance 2: scrolling to the bottom shows no blank gap', () => {
    const range = windowRange({ ...base, scrollTop: 48_000 - 600 })
    expect(range.endIndex).toBe(1_200)
    expect(range.startIndex * base.rowHeight).toBeLessThanOrEqual(48_000 - 600)
  })

  it('rule 3: rows are uniform height; variable heights are out of scope', () => {
    expect(supportsVariableRowHeights()).toBe(false)
  })

  it('rule 4: no dependency is added', () => {
    expect(addsDependency()).toBe(false)
  })

  it('rule 5: the slice keys by stable id, not window index', () => {
    expect(rowKey({ id: 'r-9' })).toBe('r-9')
    expect(rowKey({ id: 7 })).toBe(7)
  })

  it('degenerate inputs collapse to an empty window', () => {
    expect(windowRange({ ...base, itemCount: 0, scrollTop: 0 })).toEqual({
      startIndex: 0,
      endIndex: 0,
      offsetY: 0,
      totalHeight: 0,
    })
    expect(windowRange({ ...base, rowHeight: 0, scrollTop: 0 }).endIndex).toBe(0)
    expect(windowRange({ ...base, scrollTop: -50 }).startIndex).toBe(0)
  })
})
