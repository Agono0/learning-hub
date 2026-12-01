/** Performance budgets and degradation (DSG-406). */
import { describe, expect, it } from 'vitest'
import {
  DEGRADE_FPS,
  LAZY_PRELOAD_PX,
  LIVE_REFRESH_MIN_MS,
  PERF_BUDGETS,
  PERF_MARKS_CAP,
  degradation,
  heavyWidgetState,
  nextRefreshDelay,
  recordMark,
  shouldMount,
  slowestWidgets,
  withinBudget,
} from '../src/designer/perf-budget'

describe('budgets', () => {
  it('holds a 30 widget layout to the stated numbers', () => {
    expect(PERF_BUDGETS.laptop.interactiveMs).toBe(1500)
    expect(PERF_BUDGETS.midRangePhone.interactiveMs).toBe(3000)
    expect(
      withinBudget(PERF_BUDGETS.laptop, { interactiveMs: 1400, fps: 58, longestTaskMs: 80 }),
    ).toBe(true)
    expect(
      withinBudget(PERF_BUDGETS.laptop, { interactiveMs: 1600, fps: 58, longestTaskMs: 80 }),
    ).toBe(false)
    expect(
      withinBudget(PERF_BUDGETS.laptop, { interactiveMs: 1000, fps: 50, longestTaskMs: 80 }),
    ).toBe(false)
  })
})

describe('lazy mount and refresh', () => {
  it('mounts within the preload margin and keeps the reserved height', () => {
    expect(LAZY_PRELOAD_PX).toBe(200)
    expect(
      shouldMount({ distanceBelowFoldPx: 150, mounted: false, reservedHeightPx: 240 }),
    ).toEqual({ mount: true, reservedHeightPx: 240 })
    expect(
      shouldMount({ distanceBelowFoldPx: 400, mounted: false, reservedHeightPx: 240 }).mount,
    ).toBe(false)
    expect(
      shouldMount({ distanceBelowFoldPx: 900, mounted: true, reservedHeightPx: 240 }).mount,
    ).toBe(true)
  })

  it('refreshes no faster than five seconds and not at all when hidden', () => {
    expect(LIVE_REFRESH_MIN_MS).toBe(5000)
    expect(
      nextRefreshDelay({ visible: false, sinceLastRefreshMs: 9000, intervalMs: 1000 }),
    ).toBeNull()
    expect(nextRefreshDelay({ visible: true, sinceLastRefreshMs: 0, intervalMs: 1000 })).toBe(5000)
    expect(nextRefreshDelay({ visible: true, sinceLastRefreshMs: 4000, intervalMs: 5000 })).toBe(
      1000,
    )
  })
})

describe('degradation', () => {
  it('needs sustained low frame rate, not a dip', () => {
    expect(degradation({ samples: [30, 30, 30], windowMs: 3000, alreadyDegraded: false })).toEqual({
      degrade: true,
      announceOnce: true,
    })
    expect(
      degradation({ samples: [30, 60, 30], windowMs: 3000, alreadyDegraded: false }).degrade,
    ).toBe(false)
    expect(degradation({ samples: [30, 30], windowMs: 1500, alreadyDegraded: false }).degrade).toBe(
      false,
    )
    expect(
      degradation({ samples: [DEGRADE_FPS - 1], windowMs: 3000, alreadyDegraded: true }),
    ).toEqual({ degrade: true, announceOnce: false })
  })

  it('shows a static preview for heavy widgets until interaction', () => {
    expect(heavyWidgetState({ heavy: true, interacted: false })).toBe('static-preview')
    expect(heavyWidgetState({ heavy: true, interacted: true })).toBe('live')
    expect(heavyWidgetState({ heavy: false, interacted: false })).toBe('live')
  })
})

describe('marks', () => {
  it('keeps a capped local ring buffer and ranks the slowest widgets', () => {
    let marks = recordMark([], { surface: 'dash', widgetId: 'w1', renderMs: 40, at: 1 })
    marks = recordMark(marks, { surface: 'dash', widgetId: 'w2', renderMs: 90, at: 2 })
    expect(slowestWidgets(marks)[0]).toEqual({ widgetId: 'w2', renderMs: 90 })
    for (let i = 0; i < PERF_MARKS_CAP + 5; i += 1)
      marks = recordMark(marks, { surface: 'dash', widgetId: 'w3', renderMs: 10, at: i })
    expect(marks).toHaveLength(PERF_MARKS_CAP)
  })
})
