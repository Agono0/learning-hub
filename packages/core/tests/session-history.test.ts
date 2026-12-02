import { describe, expect, it } from 'vitest'
import { deleteHistory, exportHistoryCsv, sessionHistory } from '../src/sessions/history'

const sessions = [
  { id: 's1', docId: 'd1', dayKey: '2026-11-30', activeMs: 600_000, pagesRead: 4 },
  { id: 's2', docId: 'd1', dayKey: '2026-12-01', activeMs: 300_000, pagesRead: 2 },
  { id: 's3', docId: 'd2', dayKey: '2026-12-01', activeMs: 900_000, pagesRead: 9 },
]

describe('session history (FCL-007)', () => {
  it('filters by document and by an inclusive day range, newest first', () => {
    const { sessions: kept, totals } = sessionHistory(sessions, { docId: 'd1' })
    expect(kept.map((s) => s.id)).toEqual(['s2', 's1'])
    expect(totals).toEqual({ sessions: 2, minutes: 15, pages: 6 })
  })

  it('includes both ends of the day range', () => {
    expect(
      sessionHistory(sessions, { fromDayKey: '2026-12-01', toDayKey: '2026-12-01' }).sessions.map(
        (s) => s.id,
      ),
    ).toEqual(['s2', 's3'])
  })

  it('deletes only the sessions it is given', () => {
    expect(deleteHistory(sessions, ['s1']).map((s) => s.id)).toEqual(['s2', 's3'])
  })

  it('exports without any ranking column', () => {
    const csv = exportHistoryCsv(sessions)
    expect(csv.split('\n')[0]).toBe('day,doc_id,minutes,pages')
    expect(csv).not.toMatch(/rank|score|leader/i)
  })
})
