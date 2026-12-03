import { describe, expect, it } from 'vitest'
import {
  CSV_COLUMNS,
  STREAM_THRESHOLD,
  csvField,
  defaultScope,
  exportExcludes,
  exportPlan,
  mergeImport,
  toCsv,
  toJson,
} from '../src/focus/session-journal-export'
import type { SessionRow } from '../src/focus/session-journal-export'

const row: SessionRow = {
  sessionId: 's-1',
  startedAtIso: '2026-12-01T19:00:00Z',
  localDate: '2026-12-01',
  minutes: 25,
  sceneName: 'مقهى تحت المطر',
  taskTitle: 'Read, chapter 4',
  endedEarly: false,
}

describe('journal export (AMB-906)', () => {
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
