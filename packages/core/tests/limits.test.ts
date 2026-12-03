/** History storage limits (VRS-007). */
import { describe, expect, it } from 'vitest'
import {
  HISTORY_CAP_BYTES,
  historyCapNotice,
  historyStats,
  planHistoryCap,
  resolveHistoryCapSetting,
  type HistoryLine,
} from '../src/history/limits'

const KB = 1024
const line = (id: string, at: number, bytes: number, pinned = false): HistoryLine => ({
  id,
  at,
  bytes,
  pinned,
})

describe('history cap (VRS-007)', () => {
  it('removes the oldest unpinned lines first', () => {
    const lines = [line('c', 3, 4 * KB), line('a', 1, 4 * KB), line('b', 2, 4 * KB)]
    const plan = planHistoryCap(lines, 8 * KB)
    expect(plan.removed.map((l) => l.id)).toEqual(['a'])
    expect(plan.kept.map((l) => l.id)).toEqual(['b', 'c'])
    expect(plan.withinCap).toBe(true)
  })

  it('keeps everything when the history is under the cap', () => {
    const plan = planHistoryCap([line('a', 1, 100), line('b', 2, 100)], HISTORY_CAP_BYTES)
    expect(plan.removed).toEqual([])
    expect(historyCapNotice(plan)).toBeNull()
  })

  it('never removes a pinned line, and removes the next oldest instead', () => {
    const lines = [line('a', 1, 4 * KB, true), line('b', 2, 4 * KB), line('c', 3, 4 * KB)]
    const plan = planHistoryCap(lines, 8 * KB)
    expect(plan.removed.map((l) => l.id)).toEqual(['b'])
    expect(plan.kept.map((l) => l.id)).toEqual(['a', 'c'])
  })

  it('reports not within cap when pinned lines alone exceed it', () => {
    const lines = [line('a', 1, 6 * KB, true), line('b', 2, 6 * KB, true), line('c', 3, 1 * KB)]
    const plan = planHistoryCap(lines, 8 * KB)
    expect(plan.removed.map((l) => l.id)).toEqual(['c'])
    expect(plan.withinCap).toBe(false)
  })

  it('states how many lines and bytes one notice covers', () => {
    const lines = [line('a', 1, 3 * KB), line('b', 2, 3 * KB), line('c', 3, 3 * KB)]
    const plan = planHistoryCap(lines, 4 * KB)
    expect(historyCapNotice(plan)).toEqual({ removedCount: 2, freedBytes: 6 * KB })
  })

  it('breaks ties on the same time by id, so two reads agree', () => {
    const lines = [line('y', 5, 4 * KB), line('x', 5, 4 * KB), line('z', 9, 4 * KB)]
    const first = planHistoryCap(lines, 8 * KB).removed.map((l) => l.id)
    const second = planHistoryCap([...lines].reverse(), 8 * KB).removed.map((l) => l.id)
    expect(first).toEqual(['x'])
    expect(second).toEqual(first)
  })

  it('treats a non-positive or non-finite cap as the 5 MB default', () => {
    expect(historyStats([line('a', 1, 10)], Number.NaN).capBytes).toBe(HISTORY_CAP_BYTES)
    expect(historyStats([line('a', 1, 10)], 0).capBytes).toBe(HISTORY_CAP_BYTES)
  })

  it('counts stats for the stats screen, including pins and percent used', () => {
    const lines = [line('a', 1, 2 * KB, true), line('b', 2, 2 * KB)]
    const stats = historyStats(lines, 8 * KB)
    expect(stats).toEqual({
      lineCount: 2,
      pinnedCount: 1,
      totalBytes: 4 * KB,
      capBytes: 8 * KB,
      percentUsed: 50,
    })
  })

  it('caps the percent used at 100 when over the cap', () => {
    expect(historyStats([line('a', 1, 20 * KB)], 8 * KB).percentUsed).toBe(100)
  })
})

describe('history cap setting (VRS-007 rule 1)', () => {
  it('accepts a cap between 1 MB and 100 MB', () => {
    expect(resolveHistoryCapSetting(5 * 1024 * 1024)).toEqual({
      ok: true,
      capBytes: 5 * 1024 * 1024,
    })
  })

  it('refuses a cap below 1 MB and above 100 MB, naming the reason', () => {
    expect(resolveHistoryCapSetting(KB)).toEqual({ ok: false, reason: 'below_minimum' })
    expect(resolveHistoryCapSetting(101 * 1024 * 1024)).toEqual({
      ok: false,
      reason: 'above_maximum',
    })
  })

  it('refuses a value that is not a number', () => {
    expect(resolveHistoryCapSetting('5MB')).toEqual({ ok: false, reason: 'not_a_number' })
    expect(resolveHistoryCapSetting(Number.NaN)).toEqual({ ok: false, reason: 'not_a_number' })
  })
})
