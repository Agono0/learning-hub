/**
 * Session history rules (spec 08 file 42): record facts, weekly total,
 * paging, filter, range delete cap, export shape and no judging copy.
 */
import { describe, expect, it } from 'vitest'
import {
  EXPORT_FIELDS,
  HISTORY_PAGE_SIZE,
  MAX_RANGE_DELETE,
  checkRangeDelete,
  endedEarly,
  exportHistoryTable,
  hasJudgementWord,
  historyPage,
  sceneOptions,
  weekStartOf,
  weeklyTotal,
} from '../src/focus/session-history'
import { buildSessionRecord } from '../src/focus/session-record'
import { en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'

interface TestRec {
  id: string
  startedAt: string
  endedAt: string
  localDate: string
  plannedMinutes: number
  focusedSeconds: number
  breaks: number
  sceneName?: string
}

const rec = (i: number, over: Partial<TestRec> = {}): TestRec => ({
  id: `r${i}`,
  startedAt: `2026-11-${String(10 + (i % 18)).padStart(2, '0')}T08:00:00.000Z`,
  endedAt: '2026-11-10T08:25:00.000Z',
  localDate: `2026-11-${String(10 + (i % 18)).padStart(2, '0')}`,
  plannedMinutes: 25,
  focusedSeconds: 1500,
  breaks: 0,
  ...over,
})

describe('record facts (AMB-4000)', () => {
  it('ended early is never rounded up and has timer slack', () => {
    expect(endedEarly(1500, 25)).toBe(false)
    expect(endedEarly(1480, 25)).toBe(false)
    expect(endedEarly(1300, 25)).toBe(true)
  })
  it('the built record carries scene name and the early flag only when true', () => {
    const base = {
      id: 'x',
      segments: [{ startedAt: '2026-11-29T08:00:00.000Z', endedAt: '2026-11-29T08:10:00.000Z' }],
      plannedMinutes: 25,
      breaks: 0,
      localDate: '2026-11-29',
    }
    const r = buildSessionRecord({ ...base, sceneName: 'Rain' })
    expect(r?.sceneName).toBe('Rain')
    expect(r?.endedEarly).toBe(true)
    const done = buildSessionRecord({
      ...base,
      segments: [{ startedAt: '2026-11-29T08:00:00.000Z', endedAt: '2026-11-29T08:25:00.000Z' }],
    })
    expect(done && 'endedEarly' in done).toBe(false)
  })
  it('no field exists for audio, screenshots or usage data', () => {
    const r = buildSessionRecord({
      id: 'x',
      segments: [{ startedAt: '2026-11-29T08:00:00.000Z', endedAt: '2026-11-29T08:30:00.000Z' }],
      plannedMinutes: 30,
      breaks: 1,
      localDate: '2026-11-29',
      sceneName: 'Rain',
    })
    const keys = Object.keys(r!).join(' ')
    expect(keys).not.toMatch(/audio|screenshot|keystroke|app|window|usage/i)
  })
})

describe('weekly total (AMB-4001)', () => {
  it('weeks start on Monday', () => {
    expect(weekStartOf('2026-11-29')).toBe('2026-11-23')
    expect(weekStartOf('2026-11-23')).toBe('2026-11-23')
  })
  it('equals the sum of the week records focused seconds', () => {
    const rows = [
      rec(1, { localDate: '2026-11-23', focusedSeconds: 600 }),
      rec(2, { localDate: '2026-11-29', focusedSeconds: 900 }),
      rec(3, { localDate: '2026-11-22', focusedSeconds: 5000 }),
    ]
    const w = weeklyTotal(rows, '2026-11-26')
    expect(w.focusedSeconds).toBe(1500)
    expect(w.sessions).toBe(2)
  })
  it('an empty week is zero sessions', () => {
    expect(weeklyTotal([], '2026-11-26').sessions).toBe(0)
  })
})

describe('list (AMB-4001)', () => {
  const rows = Array.from({ length: 65 }, (_, i) =>
    rec(i, {
      startedAt: `2026-10-${String((i % 28) + 1).padStart(2, '0')}T${String(i % 24).padStart(2, '0')}:00:00.000Z`,
      sceneName: i % 2 ? 'Rain' : 'Cafe',
    }),
  )
  it('is newest first, 30 per page', () => {
    const p = historyPage(rows, { page: 1 })
    expect(p.rows).toHaveLength(HISTORY_PAGE_SIZE)
    expect(p.pageCount).toBe(3)
    expect(p.rows[0]!.startedAt >= p.rows[29]!.startedAt).toBe(true)
    expect(historyPage(rows, { page: 3 }).rows).toHaveLength(5)
    expect(historyPage(rows, { page: 99 }).page).toBe(3)
  })
  it('filters by scene', () => {
    expect(historyPage(rows, { scene: 'Rain' }).total).toBe(32)
    expect(sceneOptions(rows)).toEqual(['Cafe', 'Rain'])
  })
})

describe('range delete (AMB-4002)', () => {
  it('needs the stated count to match and stay within the cap', () => {
    expect(checkRangeDelete(3, 3)).toBeNull()
    expect(checkRangeDelete(3, 2)).toMatch(/changed/)
    expect(checkRangeDelete(MAX_RANGE_DELETE + 1, MAX_RANGE_DELETE + 1)).toMatch(/at most/)
    expect(checkRangeDelete(3, -1)).toMatch(/count/)
  })
})

describe('export (AMB-4004)', () => {
  it('has exactly the record fields and states the time zone', () => {
    const text = exportHistoryTable([rec(1, { sceneName: 'Rain\tX' })], 'Africa/Cairo')
    const lines = text.trim().split('\n')
    expect(lines[0]).toContain('Africa/Cairo')
    expect(lines[1]!.split('\t')).toEqual([...EXPORT_FIELDS])
    expect(lines[2]!.split('\t')).toHaveLength(EXPORT_FIELDS.length)
    expect(lines[2]).toContain('Rain X')
  })
})

describe('no judging copy (AMB-4005)', () => {
  it('no focus.history string in en or ar has a judgement word', () => {
    for (const cat of [en, ar] as Record<string, string>[]) {
      for (const [k, v] of Object.entries(cat)) {
        if (k.startsWith('focus.history.')) expect(hasJudgementWord(v), k).toBe(false)
      }
    }
  })
  it('the detector catches real judgement', () => {
    expect(hasJudgementWord('A good session')).toBe(true)
    expect(hasJudgementWord('Keep the streak')).toBe(true)
    expect(hasJudgementWord('A record of what happened')).toBe(false)
  })
})
