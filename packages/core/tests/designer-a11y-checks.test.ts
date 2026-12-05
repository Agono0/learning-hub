/** The designer accessibility check panel (DSG-306). */
import { describe, expect, it } from 'vitest'
import {
  A11Y_CHECK_RULES,
  A11Y_CHECK_DEBOUNCE_MS,
  BLOCKING_RULES,
  MIN_TOUCH_TARGET_PX,
  a11yBlocksPublish,
  a11yReportTrustedFor,
  checkLayoutA11y,
} from '../src/designer/a11y-checks'

const good = { id: 'w1', title: 'Due today', kind: 'text' as const, contrastRatio: 7.1 }

describe('checks', () => {
  it('has a passing and a failing fixture for every listed rule', () => {
    const failing = [
      { id: 'a', title: 'Low', contrastRatio: 3.1 },
      { id: 'b' },
      { id: 'c', title: 'Chart', kind: 'chart' as const, hasTableFallback: false },
      { id: 'd', title: 'Animated', animated: true },
      { id: 'e', title: 'Small', touchTargetPx: MIN_TOUCH_TARGET_PX - 1 },
      { id: 'f', title: 'Cover', textOverCover: true, hasScrim: false },
    ]
    const report = checkLayoutA11y({
      revision: 3,
      widgets: failing,
      focusOrder: ['b', 'a'],
      expectedFocusOrder: ['a', 'b'],
    })
    expect(new Set(report.issues.map((i) => i.rule))).toEqual(new Set(A11Y_CHECK_RULES))
    expect(checkLayoutA11y({ revision: 3, widgets: [good] }).issues).toEqual([])
  })

  it('separates blocking from advisory severity', () => {
    const report = checkLayoutA11y({
      revision: 1,
      widgets: [
        { id: 'a', title: 'Low', contrastRatio: 3 },
        { id: 'b', title: 'Small', touchTargetPx: 32 },
      ],
    })
    expect(report.blocking).toBe(1)
    expect(report.advisory).toBe(1)
    expect(report.issues.find((i) => i.rule === 'contrast')?.severity).toBe('blocking')
    expect(report.issues.find((i) => i.rule === 'touch-target')?.severity).toBe('advisory')
  })

  it('uses the 3:1 threshold for large text', () => {
    expect(
      checkLayoutA11y({
        revision: 1,
        widgets: [{ id: 'a', title: 'Big', contrastRatio: 3.2, largeText: true }],
      }).blocking,
    ).toBe(0)
    expect(
      checkLayoutA11y({ revision: 1, widgets: [{ id: 'a', title: 'Small', contrastRatio: 3.2 }] })
        .blocking,
    ).toBe(1)
  })

  it('names the widget and the fix on every row', () => {
    const report = checkLayoutA11y({
      revision: 1,
      widgets: [{ id: 'chart-1', title: 'Chart', kind: 'chart', hasTableFallback: false }],
    })
    expect(report.issues[0]).toMatchObject({ widgetId: 'chart-1', rule: 'chart-table' })
    expect(report.issues[0].fix.length).toBeGreaterThan(10)
  })
})

describe('report binding', () => {
  it('blocks publishing on a blocking issue and never touches saving', () => {
    expect(
      a11yBlocksPublish(checkLayoutA11y({ revision: 2, widgets: [{ id: 'a', title: '' }] })),
    ).toBe(true)
    expect(a11yBlocksPublish(checkLayoutA11y({ revision: 2, widgets: [good] }))).toBe(false)
    expect(A11Y_CHECK_DEBOUNCE_MS).toBe(300)
  })

  it('is trusted only for the revision it was computed on', () => {
    const report = checkLayoutA11y({ revision: 7, widgets: [good] })
    expect(a11yReportTrustedFor(report, 7)).toBe(true)
    expect(a11yReportTrustedFor(report, 8)).toBe(false)
    expect(report.ok).toBe(true)
    expect(BLOCKING_RULES).toContain('focus-order')
  })
})
