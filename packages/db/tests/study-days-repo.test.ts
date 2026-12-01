/** Migration 186, the study_days repository and its cross-device merge. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { initDb, mergeBackup, setDb, studyDaysRepo, type LearningHubDB } from '../src/index'

let db: LearningHubDB
const now = new Date('2026-12-02T08:00:00Z')

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'sd-')), 'db.sqlite') })
  setDb(db)
})

const num = (day: string, p = 60, d = 0, r = 0) => ({
  day,
  plannedMinutes: p,
  doneMinutes: d,
  reviewsDone: r,
})
const rowFor = (day: string) => studyDaysRepo.listStudyDays(day, { db }).find((r) => r.day === day)

it('186 is registered once, in order, after the existing ids', () => {
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  expect(MIGRATIONS.filter((m) => m.id === 186)).toHaveLength(1)
  // 186 must sit after every pre-186 id, but newer migrations may follow it.
  const at = MIGRATIONS.findIndex((m) => m.id === 186)
  expect(at).toBeGreaterThanOrEqual(0)
  expect(MIGRATIONS.slice(0, at).every((m) => m.id < 186)).toBe(true)
})

describe('numbers', () => {
  it('one row per day key, and numbers only go up', () => {
    studyDaysRepo.upsertDayNumbers(num('2026-12-01', 60, 20, 5), { db, now })
    studyDaysRepo.upsertDayNumbers(num('2026-12-01', 40, 10, 9), { db, now })
    const all = studyDaysRepo.listStudyDays('2026-12-01', { db })
    expect(all).toHaveLength(1)
    expect(all[0]).toMatchObject({ plannedMinutes: 60, doneMinutes: 20, reviewsDone: 9 })
  })
  it('a different learner boundary produces a different day key, so a separate row', () => {
    // 01:30 on Dec 2 is study day Dec 1 with a 04:00 boundary and Dec 2 with a 00:00 boundary.
    studyDaysRepo.upsertDayNumbers(num('2026-12-01'), { db, now })
    studyDaysRepo.upsertDayNumbers(num('2026-12-02'), { db, now })
    expect(studyDaysRepo.listStudyDays('2026-12-01', { db }).map((r) => r.day)).toEqual([
      '2026-12-01',
      '2026-12-02',
    ])
  })
})

describe('close-out', () => {
  it('writes once: a second close keeps the first answer', () => {
    const first = studyDaysRepo.closeStudyDay(
      { ...num('2026-12-01'), status: 'closed', promptId: 'a', answer: '  went well ' },
      { db, now },
    )
    const second = studyDaysRepo.closeStudyDay(
      { ...num('2026-12-01'), status: 'skipped', promptId: 'b', answer: 'other' },
      { db, now },
    )
    expect(first.written).toBe(true)
    expect(second.written).toBe(false)
    expect(rowFor('2026-12-01')).toMatchObject({ closeStatus: 'closed', closeAnswer: 'went well' })
  })
  it('a skip keeps no answer and the answer is capped at 500', () => {
    studyDaysRepo.closeStudyDay(
      { ...num('2026-12-01'), status: 'skipped', promptId: 'a', answer: 'secret' },
      { db, now },
    )
    expect(rowFor('2026-12-01')?.closeAnswer).toBeNull()
    studyDaysRepo.closeStudyDay(
      { ...num('2026-11-30'), status: 'closed', promptId: 'a', answer: 'x'.repeat(900) },
      { db, now },
    )
    expect(rowFor('2026-11-30')?.closeAnswer).toHaveLength(500)
  })
  it('closing does not lower or touch the numbers', () => {
    studyDaysRepo.upsertDayNumbers(num('2026-12-01', 60, 45, 12), { db, now })
    studyDaysRepo.closeStudyDay(
      { ...num('2026-12-01', 10, 0, 0), status: 'closed', promptId: 'a' },
      { db, now },
    )
    expect(rowFor('2026-12-01')).toMatchObject({
      plannedMinutes: 60,
      doneMinutes: 45,
      reviewsDone: 12,
    })
  })
})

describe('cross-device merge', () => {
  const incoming = (over: Record<string, unknown>) => ({
    id: 900,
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
  const merge = (rows: Record<string, unknown>[]) =>
    mergeBackup({
      version: 1,
      exportedAt: '2026-12-03T00:00:00.000Z',
      tables: { study_days: rows },
    })

  it('the same day from another device matches by day, not by id, and does not duplicate', async () => {
    studyDaysRepo.upsertDayNumbers(num('2026-12-01', 60, 10, 0), {
      db,
      now: new Date('2026-12-01T09:00:00Z'),
    })
    await merge([incoming({ id: 7, done_minutes: 30 })])
    expect(studyDaysRepo.listStudyDays('2026-12-01', { db })).toHaveLength(1)
  })
  it('a newer close from the other device wins and carries its answer; an older one does not', async () => {
    studyDaysRepo.upsertDayNumbers(num('2026-12-01'), { db, now: new Date('2026-12-01T09:00:00Z') })
    await merge([
      incoming({
        close_status: 'closed',
        close_prompt: 'a',
        close_answer: 'from phone',
        closed_at: '2026-12-02T07:00:00.000Z',
        updated_at: '2026-12-02T07:00:00.000Z',
      }),
    ])
    expect(rowFor('2026-12-01')).toMatchObject({ closeStatus: 'closed', closeAnswer: 'from phone' })
    // An older snapshot of the same day (no close yet) must not erase the close.
    await merge([incoming({ updated_at: '2026-12-01T12:00:00.000Z' })])
    expect(rowFor('2026-12-01')).toMatchObject({ closeStatus: 'closed', closeAnswer: 'from phone' })
  })
  it('a NEWER numbers-only copy raises totals and keeps the local close, in both directions', async () => {
    studyDaysRepo.closeStudyDay(
      { ...num('2026-12-01'), status: 'closed', promptId: 'a', answer: 'mine' },
      { db, now: new Date('2026-12-02T07:00:00Z') },
    )
    await merge([
      incoming({ done_minutes: 50, reviews_done: 9, updated_at: '2026-12-03T09:00:00.000Z' }),
    ])
    expect(rowFor('2026-12-01')).toMatchObject({
      doneMinutes: 50,
      reviewsDone: 9,
      closeStatus: 'closed',
      closeAnswer: 'mine',
    })
    // Applying the same snapshot again changes nothing (idempotent).
    await merge([
      incoming({ done_minutes: 50, reviews_done: 9, updated_at: '2026-12-03T09:00:00.000Z' }),
    ])
    expect(studyDaysRepo.listStudyDays('2026-12-01', { db })).toHaveLength(1)
  })
  it('a close arriving after newer local numbers also keeps those numbers', async () => {
    studyDaysRepo.upsertDayNumbers(num('2026-12-01', 60, 70, 4), {
      db,
      now: new Date('2026-12-03T09:00:00Z'),
    })
    await merge([
      incoming({
        close_status: 'skipped',
        close_prompt: 'a',
        closed_at: '2026-12-02T07:00:00.000Z',
        updated_at: '2026-12-02T07:00:00.000Z',
      }),
    ])
    expect(rowFor('2026-12-01')).toMatchObject({
      doneMinutes: 70,
      reviewsDone: 4,
      closeStatus: 'skipped',
    })
  })
  it('a merged close is not rewritten by a later local close attempt', async () => {
    await merge([
      incoming({
        close_status: 'skipped',
        close_prompt: 'a',
        closed_at: '2026-12-02T07:00:00.000Z',
        updated_at: '2026-12-02T07:00:00.000Z',
      }),
    ])
    const res = studyDaysRepo.closeStudyDay(
      { ...num('2026-12-01'), status: 'closed', promptId: 'b', answer: 'late' },
      { db, now },
    )
    expect(res.written).toBe(false)
    expect(rowFor('2026-12-01')?.closeStatus).toBe('skipped')
  })
})
