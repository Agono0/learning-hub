import { describe, expect, it } from 'vitest'
import {
  dashboardView,
  dataAgeLabel,
  groupWidgetRows,
  rowClassName,
  rowKey,
} from '../src/components/dashboard/layout'
import { MAX_QUICK_RESETS, canOfferRetry, shouldResetOnKeyChange } from '../src/ui/ErrorBoundary'

const w = (id: string, span: 'full' | 'half') => ({ id, span })

describe('groupWidgetRows', () => {
  it('pairs half widgets in reading order and keeps full widgets alone', () => {
    const rows = groupWidgetRows([w('a', 'full'), w('b', 'half'), w('c', 'half'), w('d', 'full')])
    expect(rows.map((r) => r.map((c) => c.id))).toEqual([['a'], ['b', 'c'], ['d']])
  })

  it('closes an open half row when a full widget arrives', () => {
    const rows = groupWidgetRows([w('b', 'half'), w('a', 'full'), w('c', 'half')])
    expect(rows.map((r) => r.map((c) => c.id))).toEqual([['b'], ['a'], ['c']])
  })

  it('returns no rows for no widgets', () => {
    expect(groupWidgetRows([])).toEqual([])
  })
})

describe('rowKey and rowClassName', () => {
  it('keys a row by position so a reorder that changes the pairs does not remount it', () => {
    const before = groupWidgetRows([w('a', 'half'), w('b', 'half'), w('c', 'half'), w('d', 'half')])
    const after = groupWidgetRows([w('b', 'half'), w('c', 'half'), w('a', 'half'), w('d', 'half')])
    const keys = (rows: unknown[][]) => rows.map((_, i) => rowKey(i))
    expect(keys(after)).toEqual(keys(before))
  })

  it('keeps the two column grid for a lone half widget', () => {
    expect(rowClassName([w('q', 'half')])).toBe('grid gap-3 md:grid-cols-2')
    expect(rowClassName([w('q', 'half'), w('r', 'half')])).toBe('grid gap-3 md:grid-cols-2')
  })

  it('uses no grid for a full widget row', () => {
    expect(rowClassName([w('s', 'full')])).toBe('')
  })
})

describe('dashboardView', () => {
  it('shows the error callout only when there is no data', () => {
    expect(dashboardView({ hasData: false, isError: true })).toBe('error')
    expect(dashboardView({ hasData: false, isError: false })).toBe('loading')
  })

  it('keeps the page when a refresh fails after a successful load', () => {
    expect(dashboardView({ hasData: true, isError: true })).toBe('ready-stale')
    expect(dashboardView({ hasData: true, isError: false })).toBe('ready')
  })
})

describe('dataAgeLabel', () => {
  const now = 1_000_000_000_000
  it('rounds to a readable age', () => {
    expect(dataAgeLabel(now - 10_000, now)).toBe('just now')
    expect(dataAgeLabel(now - 60_000, now)).toBe('1 minute ago')
    expect(dataAgeLabel(now - 5 * 60_000, now)).toBe('5 minutes ago')
    expect(dataAgeLabel(now - 3 * 3_600_000, now)).toBe('3 hours ago')
    expect(dataAgeLabel(now - 72 * 3_600_000, now)).toBe('3 days ago')
  })

  it('never goes negative when the clock is behind the update time', () => {
    expect(dataAgeLabel(now + 5_000, now)).toBe('just now')
  })
})

describe('error boundary retry rules', () => {
  it('offers retry only below the quick reset limit and when the error can be retried', () => {
    expect(canOfferRetry(0, true)).toBe(true)
    expect(canOfferRetry(MAX_QUICK_RESETS - 1, true)).toBe(true)
    expect(canOfferRetry(MAX_QUICK_RESETS, true)).toBe(false)
    expect(canOfferRetry(0, false)).toBe(false)
  })

  it('resets on a key change only while a crash is showing', () => {
    expect(shouldResetOnKeyChange(1, 2, true)).toBe(true)
    expect(shouldResetOnKeyChange(1, 1, true)).toBe(false)
    expect(shouldResetOnKeyChange(1, 2, false)).toBe(false)
  })
})
