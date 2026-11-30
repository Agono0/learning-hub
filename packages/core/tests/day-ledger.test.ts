import { describe, expect, it } from 'vitest'
import { buildLedger, type StoredDay } from '../src/planner/day-ledger'

const base = {
  today: '2026-12-02', // Wednesday
  focusByDay: {},
  reviewsByDay: {},
  plannedByWeekday: [0, 30, 30, 30, 30, 30, 0],
  restDay: 0,
}
const row = (over: Partial<StoredDay>): StoredDay => ({
  day: '2026-11-30',
  plannedMinutes: 0,
  doneMinutes: 0,
  reviewsDone: 0,
  closeStatus: null,
  closePrompt: null,
  closeAnswer: null,
  closedAt: null,
  ...over,
})

describe('buildLedger', () => {
  it('counts days nobody opened the planner from the weekly template', () => {
    const l = buildLedger({ ...base, trackingSince: '2026-11-28', stored: [] })
    // Sat 28 (0 in template), Sun 29 (rest), Mon 30, Tue Dec 1, Wed Dec 2.
    expect(l.snapshots.map((s) => [s.dayKey, s.plannedMinutes])).toEqual([
      ['2026-11-28', 0],
      ['2026-11-29', 0],
      ['2026-11-30', 30],
      ['2026-12-01', 30],
      ['2026-12-02', 30],
    ])
  })
  it('uses recomputed totals, so an undone review lowers the day even if a higher number was stored', () => {
    const l = buildLedger({
      ...base,
      trackingSince: '2026-11-30',
      stored: [row({ plannedMinutes: 45, doneMinutes: 50 })],
      focusByDay: { '2026-11-30': 20 },
      reviewsByDay: { '2026-11-30': 7 },
    })
    expect(l.snapshots[0]).toEqual({
      dayKey: '2026-11-30',
      plannedMinutes: 45,
      doneMinutes: 20,
      reviewsDone: 7,
    })
  })
  it('does not invent days before tracking started', () => {
    const l = buildLedger({ ...base, trackingSince: '2026-12-02', stored: [] })
    expect(l.snapshots).toHaveLength(1)
  })
  it('returns close records newest first and skips unclosed rows', () => {
    const l = buildLedger({
      ...base,
      trackingSince: '2026-11-30',
      stored: [
        row({
          day: '2026-11-30',
          closeStatus: 'closed',
          closePrompt: 'a',
          closeAnswer: 'ok',
          closedAt: 'x',
        }),
        row({ day: '2026-12-01', closeStatus: 'skipped', closePrompt: 'b', closedAt: 'y' }),
        row({ day: '2026-12-02' }),
      ],
    })
    expect(l.records.map((r) => r.dayKey)).toEqual(['2026-12-01', '2026-11-30'])
    expect(l.records[1]?.answer).toBe('ok')
  })
})

import { mergeStudyDay, type StudyDayRecord } from '../src/planner/day-ledger'

const rec = (over: Partial<StudyDayRecord>): StudyDayRecord => ({
  day: '2026-12-01',
  planned_minutes: 60,
  done_minutes: 0,
  reviews_done: 0,
  close_status: null,
  close_prompt: null,
  close_answer: null,
  closed_at: null,
  created_at: '2026-12-01T10:00:00.000Z',
  updated_at: '2026-12-01T10:00:00.000Z',
  ...over,
})
const closed = rec({
  close_status: 'closed',
  close_prompt: 'a',
  close_answer: 'kept',
  closed_at: '2026-12-02T07:00:00.000Z',
  updated_at: '2026-12-02T07:00:00.000Z',
})

describe('mergeStudyDay', () => {
  it('a newer numbers-only copy raises totals and does not erase the close', () => {
    const newer = rec({ done_minutes: 50, reviews_done: 9, updated_at: '2026-12-03T09:00:00.000Z' })
    const m = mergeStudyDay(closed, newer)
    expect(m).toMatchObject({
      done_minutes: 50,
      reviews_done: 9,
      close_status: 'closed',
      close_answer: 'kept',
    })
    expect(m.updated_at).toBe('2026-12-03T09:00:00.000Z')
  })
  it('converges in both directions and is idempotent', () => {
    const newer = rec({ done_minutes: 50, updated_at: '2026-12-03T09:00:00.000Z' })
    expect(mergeStudyDay(closed, newer)).toEqual(mergeStudyDay(newer, closed))
    const once = mergeStudyDay(closed, newer)
    expect(mergeStudyDay(once, newer)).toEqual(once)
    expect(mergeStudyDay(once, closed)).toEqual(once)
  })
  it('two closes: the earlier close wins whatever the order, with all its fields', () => {
    const later = rec({
      close_status: 'skipped',
      close_prompt: 'b',
      closed_at: '2026-12-02T09:00:00.000Z',
      updated_at: '2026-12-02T09:00:00.000Z',
    })
    expect(mergeStudyDay(closed, later)).toEqual(mergeStudyDay(later, closed))
    expect(mergeStudyDay(closed, later)).toMatchObject({
      close_status: 'closed',
      close_answer: 'kept',
    })
  })
  it('keeps numbers from the stale copy that is larger', () => {
    const stale = rec({ done_minutes: 80, updated_at: '2026-11-30T00:00:00.000Z' })
    expect(mergeStudyDay(rec({ done_minutes: 10 }), stale).done_minutes).toBe(80)
  })
})

describe('mergeStudyDay ties', () => {
  it('two different closes with the same closed_at pick the same winner in both orders', () => {
    const at = '2026-12-02T07:00:00.000Z'
    const a = rec({ close_status: 'closed', close_prompt: 'a', close_answer: 'x', closed_at: at })
    const b = rec({ close_status: 'skipped', close_prompt: 'b', closed_at: at })
    expect(mergeStudyDay(a, b)).toEqual(mergeStudyDay(b, a))
    const c = rec({ close_status: 'closed', close_prompt: 'a', close_answer: 'y', closed_at: at })
    expect(mergeStudyDay(a, c)).toEqual(mergeStudyDay(c, a))
  })
  it('a skipped close never becomes answered by a later answered copy of another device', () => {
    const skipped = rec({
      close_status: 'skipped',
      close_prompt: 'a',
      closed_at: '2026-12-02T07:00:00.000Z',
    })
    const answered = rec({
      close_status: 'closed',
      close_prompt: 'a',
      close_answer: 'late',
      closed_at: '2026-12-02T09:00:00.000Z',
    })
    expect(mergeStudyDay(skipped, answered)).toMatchObject({
      close_status: 'skipped',
      close_answer: null,
    })
    expect(mergeStudyDay(answered, skipped)).toMatchObject({
      close_status: 'skipped',
      close_answer: null,
    })
  })
})
