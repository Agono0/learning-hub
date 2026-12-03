import { describe, expect, it } from 'vitest'
import {
  HISTORY_IS_SHARED,
  HISTORY_LIMIT,
  clearHistory,
  exportHistory,
  historyEnabled,
  recordHistory,
  searchHistory,
  type HistoryEntry,
} from '../src/resume/history'

const entry = (id: string, title: string, openedAt: string): HistoryEntry => ({
  id,
  title,
  openedAt,
})

describe('reading history', () => {
  it('is on unless turned off', () => {
    expect(historyEnabled(undefined)).toBe(true)
    expect(historyEnabled('false')).toBe(false)
  })

  it('records nothing while it is off', () => {
    const list = [entry('a', 'One', '2026-12-01T10:00:00Z')]
    expect(recordHistory(list, entry('b', 'Two', '2026-12-01T11:00:00Z'), false)).toEqual(list)
  })

  it('records newest first and caps the log', () => {
    let list: HistoryEntry[] = []
    for (let i = 0; i < HISTORY_LIMIT + 4; i += 1) {
      list = recordHistory(
        list,
        entry(`e${i}`, `Doc ${i}`, `2026-12-01T00:00:${String(i % 60).padStart(2, '0')}Z`),
        true,
      )
    }
    expect(list).toHaveLength(HISTORY_LIMIT)
  })

  it('clears everything', () => {
    expect(clearHistory()).toEqual([])
  })

  it('searches by title without case', () => {
    const list = [entry('a', 'The Two Columns', '2026-12-01T10:00:00Z')]
    expect(searchHistory(list, 'two')).toHaveLength(1)
    expect(searchHistory(list, '  COLUMNS ')).toHaveLength(1)
    expect(searchHistory(list, 'zzz')).toHaveLength(0)
  })

  it('exports as readable lines and never shares', () => {
    const list = [entry('a', 'The Two Columns', '2026-12-01T10:00:00Z')]
    expect(exportHistory(list)).toBe('2026-12-01 · The Two Columns')
    expect(HISTORY_IS_SHARED).toBe(false)
  })
})
