import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  addTutorWindow,
  findTutors,
  getTutorProfile,
  initDb,
  recordTutorDecline,
  removeTutorWindow,
  saveTutorProfile,
  setDb,
  tutorDeclines,
  tutorProfiles,
  tutorWindows,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-tutor-')), 't.db') })
  setDb(db)
})
beforeEach(() => {
  db.delete(tutorDeclines).run()
  db.delete(tutorWindows).run()
  db.delete(tutorProfiles).run()
})

// Monday 2026-01-12 00:00 UTC
const NOW = Date.UTC(2026, 0, 12)
const tutor = (alias: string, over: Partial<Parameters<typeof saveTutorProfile>[0]> = {}) =>
  saveTutorProfile({
    alias,
    zone: 'UTC',
    paused: false,
    courses: ['c1'],
    taughtBefore: [],
    now: NOW,
    ...over,
  })

describe('profile and windows', () => {
  it('rejects a bad zone and keeps taught courses inside the course list', () => {
    expect(tutor('t', { zone: 'Mars/Base' })).toEqual({ ok: false, error: { code: 'bad_zone' } })
    tutor('t', { taughtBefore: ['c1', 'zzz'] })
    expect(getTutorProfile('t')!.taughtBefore).toEqual(['c1'])
    expect(getTutorProfile('t')!.label).toBe('none_stated')
  })
  it('adds a valid window, refuses a short or overlapping one, and removes', () => {
    tutor('t')
    expect(
      addTutorWindow({ id: 'w1', alias: 't', weekday: 1, startMin: 600, endMin: 660 }).ok,
    ).toBe(true)
    expect(
      addTutorWindow({ id: 'w2', alias: 't', weekday: 1, startMin: 620, endMin: 700 }).ok,
    ).toBe(false)
    expect(
      addTutorWindow({ id: 'w3', alias: 't', weekday: 2, startMin: 600, endMin: 610 }).ok,
    ).toBe(false)
    expect(
      addTutorWindow({ id: 'w4', alias: 'ghost', weekday: 2, startMin: 600, endMin: 700 }),
    ).toEqual({
      ok: false,
      error: { code: 'no_profile' },
    })
    expect(getTutorProfile('t')!.label).toBe('available')
    expect(removeTutorWindow('w1', 'other')).toBe(false)
    expect(removeTutorWindow('w1', 't')).toBe(true)
  })
})

describe('finding a tutor', () => {
  const setup = () => {
    tutor('early')
    addTutorWindow({ id: 'a', alias: 'early', weekday: 2, startMin: 600, endMin: 660 })
    tutor('late', { taughtBefore: ['c1'] })
    addTutorWindow({ id: 'b', alias: 'late', weekday: 4, startMin: 600, endMin: 660 })
    tutor('paused', { paused: true })
    addTutorWindow({ id: 'c', alias: 'paused', weekday: 1, startMin: 600, endMin: 660 })
    tutor('other', { courses: ['c2'] })
    addTutorWindow({ id: 'd', alias: 'other', weekday: 1, startMin: 600, endMin: 660 })
  }
  it('orders by earliest time, skips paused tutors and other courses', () => {
    setup()
    const r = findTutors({ learnerId: 'me', courseId: 'c1' }, NOW)
    expect(r.shown.map((c) => c.tutorId)).toEqual(['early', 'late'])
    expect(r.shown[1]!.taughtBefore).toBe(true)
  })
  it('hides a tutor who declined this learner twice, and never the tutor themself', () => {
    setup()
    recordTutorDecline('early', 'me')
    expect(
      findTutors({ learnerId: 'me', courseId: 'c1' }, NOW).shown.map((c) => c.tutorId),
    ).toContain('early')
    recordTutorDecline('early', 'me')
    expect(
      findTutors({ learnerId: 'me', courseId: 'c1' }, NOW).shown.map((c) => c.tutorId),
    ).toEqual(['late'])
    expect(
      findTutors({ learnerId: 'late', courseId: 'c1' }, NOW).shown.map((c) => c.tutorId),
    ).not.toContain('late')
  })
  it('stores no price, rating or rank column', () => {
    const cols = Object.keys(tutorProfiles)
    expect(cols.join(' ')).not.toMatch(/price|rating|rank|score/i)
  })
})
