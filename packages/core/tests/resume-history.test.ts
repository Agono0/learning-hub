import { describe, expect, it } from 'vitest'
import * as history from '../src/resume/history'
import { clearHistory, exportHistory, recordOpen, searchHistory } from '../src/resume/history'

const ZONE = 'Africa/Cairo'
const AT = Date.parse('2026-12-01T21:30:00Z') // 23:30 in Cairo, still Dec 1

describe('reading history (RSM-003)', () => {
  it('records the reader local day, not the UTC day', () => {
    const state = recordOpen({ enabled: true, rows: [] }, { docId: 'd1', title: 'T', at: AT }, ZONE)
    expect(state.rows[0]!.dayKey).toBe('2026-12-01')
  })

  it('records nothing while the log is off', () => {
    const state = recordOpen(
      { enabled: false, rows: [] },
      { docId: 'd1', title: 'T', at: AT },
      ZONE,
    )
    expect(state.rows).toHaveLength(0)
  })

  it('clears everything', () => {
    const state = recordOpen({ enabled: true, rows: [] }, { docId: 'd1', title: 'T', at: AT }, ZONE)
    expect(clearHistory(state).rows).toHaveLength(0)
  })

  it('finds a title through Arabic spelling variants', () => {
    const state = recordOpen(
      { enabled: true, rows: [] },
      { docId: 'd1', title: 'أساسيات القراءة', at: AT },
      ZONE,
    )
    expect(searchHistory(state, 'اساسيات')).toHaveLength(1)
    expect(searchHistory(state, 'فيزياء')).toHaveLength(0)
  })

  it('exports the log columns only', () => {
    const state = recordOpen(
      { enabled: true, rows: [] },
      { docId: 'd1', title: 'A, B', at: AT },
      ZONE,
    )
    const csv = exportHistory(state)
    expect(csv.split('\n')[0]).toBe('doc_id,title,day,opened_at')
    expect(csv.split('\n')[1]).toContain('"A, B"')
  })

  it('offers no way to share the log', () => {
    const sharing = Object.keys(history).filter((name) => /share|publish|send|invite/i.test(name))
    expect(sharing).toEqual([])
  })
})
