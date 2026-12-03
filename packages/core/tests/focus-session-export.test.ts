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
  CSV_COLUMNS,
  STREAM_THRESHOLD,
  csvField,
  defaultScope,
  exportExcludes,
  exportPlan,
  mergeImport,
  toCsv,
  toJson,
} from '../src/focus/session-export'
import type { SessionRow } from '../src/focus/session-export'

const row: SessionRow = {
  sessionId: 's-1',
  startedAtIso: '2026-12-01T19:00:00Z',
  localDate: '2026-12-01',
  minutes: 25,
  sceneName: 'مقهى تحت المطر',
  taskTitle: 'Read, chapter 4',
  endedEarly: false,
}

describe('exporting sessions and journal (AMB-906)', () => {
  it('escapes CSV fields and keeps a stable column set', () => {
    expect(CSV_COLUMNS[0]).toBe('session_id')
    expect(csvField('plain')).toBe('plain')
    expect(csvField('a,b')).toBe('"a,b"')
    expect(csvField('say "hi"')).toBe('"say ""hi"""')
    expect(csvField('two\nlines')).toBe('"two\nlines"')
  })

  it('writes UTF-8 with a BOM so Arabic opens correctly', () => {
    const csv = toCsv([row])
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain(
      'session_id,started_at_iso,local_date,minutes,scene_name,task_title,ended_early',
    )
    expect(csv).toContain('2026-12-01,25,مقهى تحت المطر,"Read, chapter 4",false')
  })

  it('backs everything up as JSON', () => {
    const json = toJson([row], [{ id: 'j-1', localDate: '2026-12-01', blockContent: 'Notes' }])
    expect(json.version).toBe(1)
    expect(json.sessions).toHaveLength(1)
    expect(json.journal[0].blockContent).toBe('Notes')
  })

  it('defaults to all time and streams a very large export with a warning', () => {
    expect(defaultScope()).toEqual({ kind: 'all-time' })
    expect(STREAM_THRESHOLD).toBe(50_000)
    expect(exportPlan(10)).toEqual({ stream: false, warnBeforeStarting: false, uploaded: false })
    expect(exportPlan(50_001)).toEqual({ stream: true, warnBeforeStarting: true, uploaded: false })
  })

  it('merges an import by session id without duplicating', () => {
    const existing = [row]
    const incoming = [row, { ...row, sessionId: 's-2' }]
    const result = mergeImport(existing, incoming)
    expect(result.merged).toHaveLength(2)
    expect(result.duplicates).toBe(1)
  })

  it('never exports another person data', () => {
    expect(exportExcludes()).toEqual({ roomHandles: false, otherPeoplesData: false })
  })
})
