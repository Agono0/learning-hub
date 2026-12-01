import { describe, expect, it } from 'vitest'
import {
  CSV_BOM,
  CSV_COLUMNS,
  isLargeExport,
  mergeImport,
  parseExport,
  scopeSessions,
  sessionsToCsv,
  sessionsToJson,
  type ExportSession,
} from '../src/focus/session-export'

const s = (id: string, localDate: string, extra: Partial<ExportSession> = {}): ExportSession => ({
  id,
  startedAt: `${localDate}T08:00:00Z`,
  localDate,
  seconds: 1500,
  ...extra,
})

describe('csv', () => {
  it('starts with a BOM and the stable columns', () => {
    const csv = sessionsToCsv([s('a', '2026-12-01')])
    expect(csv.startsWith(CSV_BOM)).toBe(true)
    expect(csv.slice(1).split('\r\n')[0]).toBe(CSV_COLUMNS.join(','))
  })

  it('keeps Arabic text intact and escapes commas, quotes and newlines', () => {
    const csv = sessionsToCsv([s('a', '2026-12-01', { note: 'مراجعة, "الفصل"\nالثاني' })])
    expect(csv).toContain('"مراجعة, ""الفصل""\nالثاني"')
  })

  it('writes one row per session', () => {
    const csv = sessionsToCsv([s('a', '2026-12-01'), s('b', '2026-12-02')])
    expect(csv.trim().split('\r\n')).toHaveLength(3)
  })
})

describe('scope', () => {
  const all = [
    s('a', '2026-11-01', { courseId: 'c1' }),
    s('b', '2026-12-01', { courseId: 'c2' }),
    s('c', '2026-12-05'),
  ]

  it('defaults to all time', () => {
    expect(scopeSessions(all)).toHaveLength(3)
  })

  it('limits by inclusive date range and by course', () => {
    expect(scopeSessions(all, { from: '2026-12-01', to: '2026-12-05' }).map((x) => x.id)).toEqual([
      'b',
      'c',
    ])
    expect(scopeSessions(all, { courseId: 'c1' }).map((x) => x.id)).toEqual(['a'])
  })
})

describe('json and import', () => {
  it('drops fields that are not declared, such as participant handles', () => {
    const risky = { ...s('a', '2026-12-01'), participantHandle: '@someone' } as ExportSession
    expect(sessionsToJson([risky])).not.toContain('someone')
  })

  it('round trips without duplicating on re-import', () => {
    const sessions = [s('a', '2026-12-01', { rating: 4 }), s('b', '2026-12-02')]
    const parsed = parseExport(sessionsToJson(sessions))
    expect(parsed).toEqual(sessions)
    const merged = mergeImport(sessions, parsed ?? [])
    expect(merged.sessions).toHaveLength(2)
    expect(merged.added).toBe(0)
    expect(merged.updated).toBe(2)
  })

  it('adds only the sessions it does not have', () => {
    const merged = mergeImport([s('a', '2026-12-01')], [s('a', '2026-12-01'), s('b', '2026-12-02')])
    expect(merged.sessions.map((x) => x.id)).toEqual(['a', 'b'])
    expect(merged.added).toBe(1)
  })

  it('refuses text that is not a version 1 export', () => {
    expect(parseExport('not json')).toBeNull()
    expect(parseExport('{"version":2,"sessions":[]}')).toBeNull()
  })

  it('warns above fifty thousand sessions', () => {
    expect(isLargeExport(50_000)).toBe(false)
    expect(isLargeExport(50_001)).toBe(true)
  })
})
