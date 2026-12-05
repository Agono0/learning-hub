/** Print and PDF planning for a designed page (DSG-407). */
import { describe, expect, it } from 'vitest'
import {
  PRINT_PAGE_HEIGHT_PX,
  paginate,
  printPlan,
  printWidget,
} from '../src/designer/print-layout'

const widgets = [
  { id: 'title', title: 'Today', kind: 'text' as const, values: 'Hello', asOf: 100 },
  {
    id: 'chart',
    title: 'Cards due',
    kind: 'chart' as const,
    values: '12',
    asOf: 100,
    hasTableFallback: true,
  },
  { id: 'empty', title: 'Streak', kind: 'text' as const, values: '   ' },
  { id: 'buttons', title: 'Actions', kind: 'control' as const },
]

describe('print plan', () => {
  it('is single column, static, and drops interactive controls', () => {
    const plan = printPlan({ widgets, title: 'Dashboard', date: '2026-12-01' })
    expect(plan.widgets.map((w) => w.id)).toEqual(['title', 'chart', 'empty'])
    expect(plan.uploads).toBe(false)
  })

  it('prints values with an as-of time and "no data" for empty widgets', () => {
    const plan = printPlan({ widgets, title: 'Dashboard', date: '2026-12-01' })
    expect(plan.widgets[0]).toMatchObject({ values: 'Hello', asOf: 100 })
    expect(plan.widgets[2].values).toBe('no data')
  })

  it('gives a chart a caption and its table alternative', () => {
    const plan = printPlan({ widgets, title: 'Dashboard', date: '2026-12-01' })
    expect(plan.widgets[1]).toMatchObject({ caption: 'Cards due', table: true })
    expect(
      printPlan({ widgets, title: 'D', date: '2026-12-01', options: { includeTables: false } })
        .widgets[1].table,
    ).toBe(false)
  })

  it('forces a light background for a dark theme and writes a footer', () => {
    expect(
      printPlan({ widgets, title: 'D', date: '2026-12-01', theme: 'dark' }).lightBackground,
    ).toBe(true)
    expect(printPlan({ widgets, title: 'D', date: '2026-12-01' }).lightBackground).toBe(false)
    expect(printPlan({ widgets, title: 'D', date: '2026-12-01' }).footer).toContain('2026-12-01')
    expect(
      printPlan({ widgets, title: 'D', date: '2026-12-01', options: { includeFooter: false } })
        .footer,
    ).toBeNull()
  })

  it('omits controls from a single widget render', () => {
    expect(printWidget({ id: 'c', title: 'Actions', kind: 'control' })).toBeNull()
  })
})

describe('page breaks', () => {
  it('does not split a widget that fits on one page', () => {
    const plan = paginate([
      { id: 'a', title: 'A', kind: 'text', heightPx: 600 },
      { id: 'b', title: 'B', kind: 'text', heightPx: 600 },
      { id: 'c', title: 'C', kind: 'text', heightPx: 300 },
    ])
    expect(plan.pages).toEqual([['a'], ['b', 'c']])
    expect(plan.split).toEqual([])
  })

  it('reports a widget taller than a page', () => {
    const plan = paginate([
      { id: 'tall', title: 'Tall', kind: 'table', heightPx: PRINT_PAGE_HEIGHT_PX + 1 },
    ])
    expect(plan.split).toEqual(['tall'])
    expect(plan.pages).toEqual([['tall']])
  })
})
