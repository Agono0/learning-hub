import { describe, expect, it } from 'vitest'
import {
  ANNOTATION_LOG_MAX_LINES,
  appendLogLine,
  buildLogLine,
  capNotice,
  trimToCap,
  type AnnotationLogLine,
} from '../src/history/annotation-log'
import {
  canRestore,
  decideRestore,
  expiredIds,
  highlightTombstoneKey,
  trashExpiry,
} from '../src/history/highlight-trash'

const T0 = new Date('2026-12-01T10:00:00.000Z')
const note = (n: number): AnnotationLogLine =>
  buildLogLine({ annotationId: 1, at: T0, field: 'note', before: `b${n}`, after: `a${n}` })!

describe('annotation log', () => {
  it('writes a line only when the note changed, and keeps no content for other events', () => {
    expect(
      buildLogLine({ annotationId: 1, at: T0, field: 'note', before: 'x', after: 'x' }),
    ).toBeNull()
    const created = buildLogLine({ annotationId: 1, at: T0, field: 'created', textLength: 42 })!
    expect(created).toMatchObject({ before: null, after: null, size: 42 })
  })

  it('cuts the note before text to 2000 characters', () => {
    const long = 'x'.repeat(2500)
    const l = buildLogLine({ annotationId: 1, at: T0, field: 'note', before: long, after: 'y' })!
    expect(l.before?.length).toBe(2000)
  })

  it('the 51st edit drops the oldest line', () => {
    let lines: AnnotationLogLine[] = []
    let dropped = 0
    for (let i = 0; i < 51; i++) {
      const r = appendLogLine(lines, note(i))
      lines = r.lines
      dropped += r.dropped
    }
    expect(lines.length).toBe(ANNOTATION_LOG_MAX_LINES)
    expect(dropped).toBe(1)
    expect(lines[0].before).toBe('b1')
  })

  it('removes the oldest lines over the cap and reports the count once', () => {
    const lines = [note(0), note(1), note(2), note(3)]
    const one = JSON.stringify(lines[0]).length
    const { kept, removed } = trimToCap(lines, one * 2 + 5)
    expect(removed).toBe(2)
    expect(kept.map((l) => l.before)).toEqual(['b2', 'b3'])
    expect(capNotice(removed)).toEqual({ key: 'history.capRemoved', count: 2 })
    expect(capNotice(0)).toBeNull()
  })
})

describe('highlight trash', () => {
  const deleted = new Date('2026-11-01T00:00:00.000Z')
  const entry = { id: 1, expiresAt: trashExpiry(deleted) }

  it('restores on day 29 and not on day 31', () => {
    expect(canRestore(entry, new Date('2026-11-30T00:00:00.000Z'))).toBe(true)
    expect(canRestore(entry, new Date('2026-12-02T00:00:00.000Z'))).toBe(false)
    expect(expiredIds([entry], new Date('2026-12-02T00:00:00.000Z'))).toEqual([1])
    expect(expiredIds([entry], new Date('2026-11-30T00:00:00.000Z'))).toEqual([])
  })

  it('names the tombstone key the sync merge uses', () => {
    expect(highlightTombstoneKey(3, 'abc')).toBe('src:3:txt:abc')
  })

  it('refuses a restore with a named reason', () => {
    const now = new Date('2026-11-10T00:00:00.000Z')
    const ok = { entry, now, sourceExists: true, duplicateExists: false }
    expect(decideRestore(ok)).toEqual({ ok: true })
    expect(decideRestore({ ...ok, entry: null })).toEqual({ ok: false, reason: 'not-found' })
    expect(decideRestore({ ...ok, now: new Date('2027-01-01T00:00:00.000Z') })).toEqual({
      ok: false,
      reason: 'expired',
    })
    expect(decideRestore({ ...ok, sourceExists: false })).toEqual({
      ok: false,
      reason: 'source-gone',
    })
    expect(decideRestore({ ...ok, duplicateExists: true })).toEqual({
      ok: false,
      reason: 'duplicate',
    })
  })
})
