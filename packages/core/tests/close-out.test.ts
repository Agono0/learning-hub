import { describe, expect, it } from 'vitest'
import {
  CLOSE_OUT_PROMPTS,
  MAX_ANSWER_LENGTH,
  mergeDaySnapshot,
  nextPrompt,
  parseCloseOutRecords,
  parseSnapshots,
  pendingCloseOut,
  recordCloseOut,
  studyDayKey,
  unfinishedMinutes,
  type CloseOutRecord,
  type DaySnapshot,
} from '../src/planner/close-out'

const snap = (dayKey: string, p = 60, d = 30, r = 10): DaySnapshot => ({
  dayKey,
  plannedMinutes: p,
  doneMinutes: d,
  reviewsDone: r,
})

describe('study day boundary', () => {
  it('a 02:00 session still belongs to the previous study day when the day starts at 04:00', () => {
    const t = new Date('2026-11-30T02:00:00Z')
    expect(studyDayKey(t, 0, 4)).toBe('2026-11-29')
    expect(studyDayKey(new Date('2026-11-30T04:00:00Z'), 0, 4)).toBe('2026-11-30')
  })
  it('reads the calendar day in the learner zone (Cairo is UTC+2, offset -120)', () => {
    // 22:30 UTC on the 29th is 00:30 on the 30th in Cairo, before a 04:00 boundary.
    expect(studyDayKey(new Date('2026-11-29T22:30:00Z'), -120, 4)).toBe('2026-11-29')
    expect(studyDayKey(new Date('2026-11-30T02:30:00Z'), -120, 4)).toBe('2026-11-30')
  })
})

describe('pending close-out (PLN-134)', () => {
  it('does not show for the current study day', () => {
    expect(pendingCloseOut([snap('2026-11-30')], [], '2026-11-30')).toBeNull()
  })
  it('shows the newest finished day with activity and no record', () => {
    const s = [snap('2026-11-27'), snap('2026-11-29'), snap('2026-11-28', 0, 0, 0)]
    expect(pendingCloseOut(s, [], '2026-11-30')?.dayKey).toBe('2026-11-29')
  })
  it('skips a day with no block and no review', () => {
    expect(pendingCloseOut([snap('2026-11-29', 0, 0, 0)], [], '2026-11-30')).toBeNull()
  })
  it('a day with only reviews counts', () => {
    expect(pendingCloseOut([snap('2026-11-29', 0, 0, 5)], [], '2026-11-30')?.dayKey).toBe(
      '2026-11-29',
    )
  })
  it('skips days already closed or skipped', () => {
    const rec: CloseOutRecord[] = [
      { dayKey: '2026-11-29', status: 'skipped', promptId: 'went-well', at: 'x' },
    ]
    expect(pendingCloseOut([snap('2026-11-29')], rec, '2026-11-30')).toBeNull()
  })
})

describe('numbers', () => {
  it('unfinished never goes negative', () => {
    expect(unfinishedMinutes(snap('d', 30, 45))).toBe(0)
    expect(unfinishedMinutes(snap('d', 60, 20))).toBe(40)
  })
  it('a snapshot never loses work within a day, and resets on a new day', () => {
    const a = snap('2026-11-29', 60, 40, 12)
    expect(mergeDaySnapshot(a, snap('2026-11-29', 60, 10, 3))).toEqual(a)
    expect(mergeDaySnapshot(a, snap('2026-11-30', 30, 0, 0)).dayKey).toBe('2026-11-30')
  })
})

describe('prompts and records', () => {
  it('rotates and never repeats back to back', () => {
    let recs: CloseOutRecord[] = []
    let last = ''
    for (let i = 0; i < 12; i++) {
      const p = nextPrompt(recs)
      expect(p).not.toBe(last)
      recs = recordCloseOut(recs, {
        dayKey: `2026-11-${10 + i}`,
        promptId: p,
        skipped: i % 2 === 0,
        at: new Date(2026, 10, 10 + i),
      })
      last = p
    }
    expect(new Set(CLOSE_OUT_PROMPTS).size).toBe(5)
  })
  it('a skip writes no answer, only the skip time', () => {
    const r = recordCloseOut([], {
      dayKey: 'd1',
      promptId: 'went-well',
      answer: 'ignored',
      skipped: true,
      at: new Date('2026-11-30T08:00:00Z'),
    })
    expect(r[0]).toEqual({
      dayKey: 'd1',
      status: 'skipped',
      promptId: 'went-well',
      at: '2026-11-30T08:00:00.000Z',
    })
  })
  it('trims and caps an answer, and never records one day twice', () => {
    const at = new Date('2026-11-30T08:00:00Z')
    const r = recordCloseOut([], {
      dayKey: 'd1',
      promptId: 'p',
      answer: `  ${'x'.repeat(MAX_ANSWER_LENGTH + 50)}  `,
      skipped: false,
      at,
    })
    expect(r[0]!.answer).toHaveLength(MAX_ANSWER_LENGTH)
    const again = recordCloseOut(r, { dayKey: 'd1', promptId: 'p', skipped: true, at })
    expect(again).toHaveLength(1)
    expect(again[0]!.status).toBe('closed')
  })
})

describe('tolerant parsing', () => {
  it('drops bad snapshot and record rows', () => {
    expect(
      parseSnapshots([
        snap('2026-11-29'),
        { dayKey: 'bad' },
        null,
        { ...snap('2026-11-28'), reviewsDone: -1 },
      ]),
    ).toHaveLength(1)
    expect(parseSnapshots('x')).toEqual([])
    expect(
      parseCloseOutRecords([
        { dayKey: 'd', status: 'closed', promptId: 'p', at: 't' },
        { dayKey: 'd', status: 'weird', promptId: 'p', at: 't' },
      ]),
    ).toHaveLength(1)
  })
})
