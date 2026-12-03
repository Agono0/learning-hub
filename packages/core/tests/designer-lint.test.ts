/** Layout linting (DSG-905). */
import { describe, expect, it } from 'vitest'
import { AUTO_REPAIRS, LINT_CHECKS, lintLayout, repairAll } from '../src/designer/lint'
import type { SizeConstraint } from '../src/designer/constraints'

const registry: Record<string, SizeConstraint> = {
  chart: { minW: 3, minH: 2, maxW: 12, maxH: 6 },
  text: { minW: 1, minH: 1, maxW: 12, maxH: 12 },
}

const base = { widgetType: 'text', w: 2, h: 2, breakpoint: 'lg' as const }

describe('checks', () => {
  it('has a fixture for every listed check', () => {
    expect(LINT_CHECKS).toHaveLength(7)
    expect(AUTO_REPAIRS).toEqual(['overlap', 'below-minimum'])
    const report = lintLayout({
      placements: [
        { ...base, id: 'a', x: 0, y: 0 },
        { ...base, id: 'b', x: 1, y: 1 },
        { ...base, id: 'c', x: 4, y: 0, widgetType: 'chart', w: 1, h: 1 },
        { ...base, id: 'd', x: 6, y: 0, widgetType: 'chart', w: 13, h: 3 },
        { ...base, id: 'e', x: 8, y: 0, widgetType: 'gone' },
        { ...base, id: 'f', x: 10, y: 0, widgetType: 'chart' },
      ],
      registry,
      missingBindings: ['chart'],
      pinned: ['a', 'a'],
      visibility: { layoutHidden: ['a'], deviceHidden: {} },
    })
    expect(new Set(report.issues.map((i) => i.check))).toEqual(new Set(LINT_CHECKS))
    expect(report.exportBlocked).toBe(true)
  })

  it('keeps a removed widget type as a placeholder instead of dropping it', () => {
    const report = lintLayout({
      placements: [{ ...base, id: 'e', x: 0, y: 0, widgetType: 'gone' }],
      registry,
    })
    expect(report.placeholders).toEqual(['e'])
    expect(report.issues[0]).toMatchObject({ check: 'unknown-widget', severity: 'error' })
  })

  it('treats a hidden pinned widget as a warning, not an error', () => {
    const report = lintLayout({
      placements: [{ ...base, id: 'a', x: 0, y: 0 }],
      registry,
      pinned: ['a'],
      visibility: { layoutHidden: ['a'], deviceHidden: {} },
    })
    expect(report.issues[0]).toMatchObject({ check: 'unreachable', severity: 'warning' })
    expect(report.exportBlocked).toBe(false)
  })

  it('does not report an overlap across two breakpoints', () => {
    const report = lintLayout({
      placements: [
        { ...base, id: 'a', x: 0, y: 0, breakpoint: 'lg' },
        { ...base, id: 'b', x: 0, y: 0, breakpoint: 'xs' },
      ],
      registry,
    })
    expect(report.issues).toEqual([])
  })
})

describe('repairs', () => {
  it('repairs only overlap and below minimum, and reports each change', () => {
    const result = repairAll({
      placements: [
        { ...base, id: 'a', x: 0, y: 0 },
        { ...base, id: 'b', x: 1, y: 0 },
        { ...base, id: 'c', x: 6, y: 0, widgetType: 'chart', w: 1, h: 1 },
        { ...base, id: 'd', x: 9, y: 0, widgetType: 'chart', w: 13, h: 3 },
      ],
      registry,
    })
    expect(result.repaired.map((r) => r.check).sort()).toEqual(['below-minimum', 'overlap'])
    const fixed = result.placements.find((p) => p.id === 'b')
    expect(fixed?.y).toBeGreaterThan(0)
    expect(result.placements.find((p) => p.id === 'd')?.w).toBe(13)
  })
})
