import { describe, expect, it } from 'vitest'
import {
  clampMonth,
  localMonth,
  monthBounds,
  monthEntries,
  selectHistoryDay,
  stepMonth,
  validMonth,
  type HistoryEntry,
} from '../src/lib/journal-history'
const entry = (id: number, date: string, patch: Partial<HistoryEntry> = {}): HistoryEntry => ({
  id,
  date,
  mood: null,
  smallWins: null,
  gratitude: null,
  worryDump: null,
  ...patch,
})
describe('local Journal history month boundaries', () => {
  it.each([
    ['2024-02', '2024-02-29'],
    ['2025-02', '2025-02-28'],
    ['2000-02', '2000-02-29'],
    ['1900-02', '1900-02-28'],
    ['2026-04', '2026-04-30'],
    ['2026-12', '2026-12-31'],
  ])('bounds %s inclusively', (month, to) => {
    expect(monthBounds(month)).toEqual({ from: `${month}-01`, to })
  })
  it.each(['2026-00', '2026-13', '0000-01', '2026-2', 'today', '2026-02-01'])(
    'rejects invalid month %s',
    (month) => {
      expect(validMonth(month)).toBe(false)
      expect(() => monthBounds(month)).toThrow()
    },
  )
  it('uses local calendar fields even at end of month and near UTC boundaries', () => {
    const early = new Date(2026, 0, 1)
    early.setFullYear(9)
    expect(localMonth(early)).toBe('0009-01')
    expect(localMonth(new Date(2026, 0, 31, 23, 59))).toBe('2026-01')
    expect(localMonth(new Date(2026, 1, 1, 0, 1))).toBe('2026-02')
    expect(stepMonth('2026-12', 1, '2027-01')).toBe('2027-01')
    expect(stepMonth('2027-01', -1, '2027-01')).toBe('2026-12')
    expect(stepMonth('0001-01', -1, '2026-11')).toBe('0001-01')
  })
  it('clamps future/invalid navigation to current local month', () => {
    expect(clampMonth('2099-01', '2026-11')).toBe('2026-11')
    expect(clampMonth('', '2026-11')).toBe('2026-11')
    expect(stepMonth('2026-11', 1, '2026-11')).toBe('2026-11')
  })
  it('searches reflection fields only within the loaded month, never AI insight', () => {
    const rows = [
      entry(1, '2026-11-02', { smallWins: 'Literal %_ win' }),
      entry(2, '2026-11-03', { gratitude: 'Helpful friend' }),
      entry(3, '2026-11-04', { worryDump: 'Exam worry' }),
      entry(4, '2026-10-31', { smallWins: 'Exam outside month' }),
    ]
    expect(monthEntries(rows, '2026-11', 'exam').map((row) => row.id)).toEqual([3])
    expect(monthEntries(rows, '2026-11', '%_').map((row) => row.id)).toEqual([1])
    expect(monthEntries(rows, '2026-11', 'HELPFUL').map((row) => row.id)).toEqual([2])
    expect(monthEntries(rows, '2026-11', '').map((row) => row.id)).toEqual([3, 2, 1])
    expect(rows[0]?.mood).toBeNull()
  })
  it('selection cannot point outside month/search results', () => {
    const rows = [entry(1, '2026-11-02'), entry(2, '2026-10-31')]
    const current = monthEntries(rows, '2026-11', '')
    expect(selectHistoryDay(current, '2026-10-31')).toBeNull()
    expect(selectHistoryDay(current, '2026-11-02')?.id).toBe(1)
    expect(selectHistoryDay(current, null)).toBeNull()
  })
})
