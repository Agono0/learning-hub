import { describe, expect, it } from 'vitest'
import {
  SESSION_EDIT_WINDOW_DAYS,
  applySessionEdit,
  buildSessionRecord,
  focusedSecondsFromSegments,
  shouldDiscardSession,
} from '../src/focus/session-record'

const SEG = (startMin: number, endMin: number) => ({
  startedAt: `2026-11-20T10:${String(startMin).padStart(2, '0')}:00Z`,
  endedAt: `2026-11-20T10:${String(endMin).padStart(2, '0')}:00Z`,
})

describe('focused seconds (AMB-900 rule 2)', () => {
  it('sums running segments only; paused gaps never count', () => {
    // 10 min running, 20 min pause, 15 min running.
    const segs = [SEG(0, 10), SEG(30, 45)]
    expect(focusedSecondsFromSegments(segs)).toBe(25 * 60)
  })
})

describe('discard rule (AMB-900 rule 3)', () => {
  it('discards sessions under one minute', () => {
    expect(shouldDiscardSession(59)).toBe(true)
    expect(shouldDiscardSession(60)).toBe(false)
    expect(
      buildSessionRecord({
        id: 's1',
        segments: [{ startedAt: '2026-11-20T10:00:00Z', endedAt: '2026-11-20T10:00:30Z' }],
        plannedMinutes: 25,
        breaks: 0,
        localDate: '2026-11-20',
      }),
    ).toBeNull()
  })

  it('builds a record with the fixed field set', () => {
    const rec = buildSessionRecord({
      id: 's1',
      segments: [SEG(0, 25)],
      plannedMinutes: 25,
      breaks: 1,
      localDate: '2026-11-20',
      taskId: 't1',
      taskLabel: 'Read chapter 4',
      rating: 4,
    })!
    expect(rec).toMatchObject({
      id: 's1',
      localDate: '2026-11-20',
      plannedMinutes: 25,
      focusedSeconds: 25 * 60,
      breaks: 1,
      taskId: 't1',
      taskLabel: 'Read chapter 4',
      rating: 4,
    })
    // Privacy: no content fields exist on the record (rule 5).
    expect(Object.keys(rec).sort()).toEqual(
      [
        'breaks',
        'endedAt',
        'focusedSeconds',
        'id',
        'localDate',
        'plannedMinutes',
        'rating',
        'startedAt',
        'taskId',
        'taskLabel',
      ].sort(),
    )
  })

  it('rejects invalid ratings', () => {
    expect(() =>
      buildSessionRecord({
        id: 's',
        segments: [SEG(0, 5)],
        plannedMinutes: 5,
        breaks: 0,
        localDate: '2026-11-20',
        rating: 6,
      }),
    ).toThrow()
  })
})

describe('edit window (AMB-900 rule 4)', () => {
  const rec = buildSessionRecord({
    id: 's1',
    segments: [SEG(0, 25)],
    plannedMinutes: 25,
    breaks: 0,
    localDate: '2026-11-20',
  })!

  it('edits within 7 days apply directly', () => {
    const now = new Date('2026-11-25T12:00:00Z')
    const res = applySessionEdit(rec, { rating: 5 }, now)
    expect(res.correction).toBe(false)
    expect(res.record.rating).toBe(5)
    expect(res.record.correctedAt).toBeUndefined()
  })

  it('edits after 7 days are marked as corrections', () => {
    const now = new Date('2026-11-20T10:00:00Z')
    now.setUTCDate(now.getUTCDate() + SESSION_EDIT_WINDOW_DAYS + 1)
    const res = applySessionEdit(rec, { focusedSeconds: 30 * 60 }, now)
    expect(res.correction).toBe(true)
    expect(res.record.focusedSeconds).toBe(30 * 60)
    expect(res.record.correctedAt).toBe(now.toISOString())
  })

  it('links and unlinks a wrap-up note (AMB-1601)', () => {
    const now = new Date('2026-11-25T12:00:00Z')
    const linked = applySessionEdit(rec, { noteId: 'note-1' }, now)
    expect(linked.record.noteId).toBe('note-1')
    expect(linked.correction).toBe(false)
    const unlinked = applySessionEdit(linked.record, { noteId: null }, now)
    expect(unlinked.record.noteId).toBeUndefined()
  })

  it('rejects bad edits', () => {
    expect(() => applySessionEdit(rec, { focusedSeconds: -5 }, new Date())).toThrow()
    expect(() => applySessionEdit(rec, { rating: 0 }, new Date())).toThrow()
    expect(applySessionEdit(rec, { rating: null }, new Date()).record.rating).toBeUndefined()
  })
})

describe('endedAt edit (SPR-801)', () => {
  const rec = buildSessionRecord({
    id: 's2',
    segments: [SEG(0, 25)],
    plannedMinutes: 25,
    breaks: 0,
    localDate: '2026-11-20',
  })!
  const now = new Date('2026-11-21T12:00:00Z')

  it('rejects an end before the start', () => {
    expect(() => applySessionEdit(rec, { endedAt: '2026-11-20T09:59:59Z' }, now)).toThrow(
      'endedAt must not be before startedAt',
    )
  })
  it('accepts an end equal to or after the start', () => {
    expect(applySessionEdit(rec, { endedAt: rec.startedAt }, now).record.endedAt).toBe(
      rec.startedAt,
    )
    expect(applySessionEdit(rec, { endedAt: '2026-11-20T11:00:00Z' }, now).record.endedAt).toBe(
      '2026-11-20T11:00:00Z',
    )
  })
})
