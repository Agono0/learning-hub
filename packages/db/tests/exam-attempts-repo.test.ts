/** Exam attempts on a migrated database: every attempt kept, labels, retake rules, review (LMS-224 to 226). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Repo from '../src/repos/exam-attempts'
import type * as Schema from '../src/schema'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { en as wholeEn } from '@learning-hub/core/i18n/catalogs/en'
import { registerWholeEnglish } from '@learning-hub/core/i18n/catalogs/registry'

// The repo returns its notice as English prose, so the test compares it with the catalog sentence.
// A bare translator knows only the eager core keys and would answer with the key itself (what this
// test used to compare against); apps/web/tests/setup/i18n-catalogs.ts registers the whole English
// catalog the same way for the web suite, and this package has no such setup file.
registerWholeEnglish(wholeEn)
const en = createTranslator('en').t

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-')), 'r.db')

const DAY = 86_400_000
const T0 = Date.parse('2026-06-01T10:00:00.000Z')
let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let repo: typeof Repo
let courseId = 0
let noExamId = 0
const ids: number[] = []

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  schema = await import('../src/schema')
  repo = await import('../src/repos/exam-attempts')
  const track = db.insert(schema.tracks).values({ title: 'Art' }).returning().all()[0]!
  const spec = {
    finalExam: { passScore: 0.8, exercises: [{}, {}, {}] },
  } as unknown as typeof schema.courses.$inferInsert.spec
  courseId = db
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Drawing', spec })
    .returning()
    .all()[0]!.id
  noExamId = db
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Plain' })
    .returning()
    .all()[0]!.id
  const rows = [
    { score: 0.5, results: [1, 0, 0.5], at: T0 },
    { score: 0.9, results: [1, 1, 0.7], at: T0 + DAY },
    { score: 0.7, results: [1, 0.5, 0.6, 0], at: T0 + 2 * DAY },
  ]
  for (const r of rows) {
    ids.push(
      db
        .insert(schema.courseExamAttempts)
        .values({
          courseId,
          score: r.score,
          passed: r.score >= 0.8,
          results: r.results,
          takenAt: new Date(r.at).toISOString(),
        })
        .returning()
        .all()[0]!.id,
    )
  }
})

describe('exam attempts', () => {
  it('keeps three attempts and labels best and latest, newest first', () => {
    const v = repo.getExamAttempts(courseId, T0 + 3 * DAY, db)!
    expect(v.attempts).toHaveLength(3)
    expect(v.attempts.map((a) => a.label)).toEqual(['latest', 'best', null])
    expect(v.passMark).toBe(0.8)
    // The limit is stated by the panel from these numbers and the l9.exam.limit.* catalog keys, so
    // the view carries no English sentence of its own (LMS-224, issue 3831).
    expect(v.policy).toEqual({ cooldownMinutes: null, maxAttempts: null })
    expect(v).not.toHaveProperty('limitNotice')
    expect(v.retake.allowed).toBe(true)
  })

  it('reads a course with no exam as having none', () => {
    expect(repo.getExamAttempts(noExamId, T0, db)!.hasExam).toBe(false)
    expect(repo.getExamAttempts(9999, T0, db)).toBeNull()
  })

  it('enforces the limit and the cooldown, and states them in words', () => {
    expect(
      repo.setRetakeRules(courseId, { cooldownMinutes: 120, maxAttempts: null }, 'o', T0, db).ok,
    ).toBe(true)
    const now = T0 + 2 * DAY + 30 * 60_000
    const wait = repo.getExamAttempts(courseId, now, db)!.retake
    expect(wait).toMatchObject({ allowed: false, reason: 'cooldown' })
    expect(repo.getExamAttempts(courseId, T0 + 3 * DAY, db)!.retake.allowed).toBe(true)
    repo.setRetakeRules(courseId, { cooldownMinutes: null, maxAttempts: 3 }, 'o', T0, db)
    const limited = repo.getExamAttempts(courseId, T0 + 3 * DAY, db)!
    expect(limited.retake).toMatchObject({ allowed: false, reason: 'limit' })
    expect(limited.policy.maxAttempts).toBe(3)
    expect(limited).not.toHaveProperty('limitNotice')
  })

  it('refuses a bad rule and an unknown course', () => {
    expect(
      repo.setRetakeRules(courseId, { cooldownMinutes: 0, maxAttempts: null }, 'o', T0, db).ok,
    ).toBe(false)
    expect(
      repo.setRetakeRules(courseId, { cooldownMinutes: null, maxAttempts: 101 }, 'o', T0, db).ok,
    ).toBe(false)
    expect(
      repo.setRetakeRules(9999, { cooldownMinutes: null, maxAttempts: null }, 'o', T0, db).ok,
    ).toBe(false)
  })

  it('reviews an attempt with partial scores and a question removed since', () => {
    const res = repo.reviewExamAttempt(courseId, ids[2]!, T0 + 3 * DAY, db)
    if (!res.ok) throw new Error('expected a review')
    expect(res.lines.map((l) => l.status)).toEqual(['correct', 'partial', 'partial', 'removed'])
  })

  it('does not review after 90 days or through another course', () => {
    expect(repo.reviewExamAttempt(courseId, ids[0]!, T0 + 100 * DAY, db)).toEqual({
      ok: false,
      error: 'review_expired',
    })
    expect(repo.reviewExamAttempt(noExamId, ids[0]!, T0, db)).toEqual({
      ok: false,
      error: 'not_found',
    })
    expect(
      repo.getExamAttempts(courseId, T0 + 100 * DAY, db)!.attempts.every((a) => !a.reviewAvailable),
    ).toBe(true)
  })

  it('never rewrites a stored pass state when settings change', () => {
    const rows = db.select().from(schema.courseExamAttempts).all()
    expect(rows.map((r) => r.passed)).toEqual([false, true, false])
  })
})

/**
 * A bank-graded attempt reviews by the item's own stable key (LMS-226 rule 4). The keys are the ones
 * the exam screen hands out as `itemKeys`, so a review line and a wrong-answer report name the same
 * item instead of an invented `q<n>`.
 */
describe('a review of an attempt graded from a question bank', () => {
  const mcq = (answer: number) => ({ type: 'mcq', prompt: 'Pick one', options: ['a', 'b'], answer })

  it('names each line by the bank item key, in the order the exam drew them', async () => {
    const R = await import('../src/repos')
    const bank = R.createBank(
      { workspaceId: null },
      { ownerId: 'author-review', title: 'Review bank' },
    )
    const first = R.addBankItem({ workspaceId: null }, bank.id, mcq(1), 'author-review', 1_000)
    const second = R.addBankItem({ workspaceId: null }, bank.id, mcq(0), 'author-review', 2_000)
    // A placement item is tagged with a unit and never graded (LMS-081 rule 7), so it must not
    // occupy a position in the review either, or every later line shifts by one.
    const placement = R.addBankItem(
      { workspaceId: null },
      bank.id,
      { ...mcq(1), placementUnit: 'unit-1' },
      'author-review',
      3_000,
    )
    expect(first.ok && second.ok && placement.ok).toBe(true)
    if (!first.ok || !second.ok) throw new Error('bank items were refused')

    const track = db.insert(schema.tracks).values({ title: 'Review track' }).returning().all()[0]!
    const bankedCourse = db
      .insert(schema.courses)
      .values({ trackId: track.id, title: 'Banked course' })
      .returning()
      .all()[0]!.id
    expect(
      R.pinCourseBank(
        { workspaceId: null },
        { courseId: bankedCourse, bankId: bank.id, by: 'author-review' },
      ).ok,
    ).toBe(true)

    const pinned = R.examItemsForCourse({ workspaceId: null }, bankedCourse)!
    expect(pinned.items.map((i) => i.key)).toEqual([first.key, second.key, placement.key])

    R.recordExamAttempt({ workspaceId: null }, bankedCourse, [1, 0], 0.5, {
      questionCount: 2,
      bank: { bankId: pinned.bankId, bankVersion: pinned.bankVersion },
    })
    const attemptId = db
      .select()
      .from(schema.courseExamAttempts)
      .all()
      .filter((r) => r.courseId === bankedCourse)[0]!.id

    const review = repo.reviewExamAttempt(bankedCourse, attemptId, T0, db)
    if (!review.ok) throw new Error('expected a review')
    expect(review.lines.map((l) => [l.status, l.questionId])).toEqual([
      ['correct', first.key],
      ['missed', second.key],
    ])
    // The unit link an item carries is its placement unit, and a graded item has none by rule 7.
    expect(review.lines[1]!.unitId).toBeNull()
  })
})

describe('a row written before attempts named a learner (#3837)', () => {
  const owner = 'u-owner-3837'
  const second = 'u-second-3837'

  it('stays in the owner view marked pre-learner, and leaves every other learner view', () => {
    db.insert(schema.ownerIdentity)
      .values({
        id: 'o-3837',
        singleton: 1,
        actorId: owner,
        ownerMode: 'fresh',
        pairingId: 'p-3837',
        createdAt: '2026-01-01T00:00:00.000Z',
      })
      .run()
    const secondAttempt = db
      .insert(schema.courseExamAttempts)
      .values({
        courseId,
        score: 0.3,
        passed: false,
        results: [0, 0, 0],
        takenAt: new Date(T0 + 4 * DAY).toISOString(),
        learnerId: second,
      })
      .returning()
      .all()[0]!.id

    // The owner keeps the three pre-column attempts as their own history, marked so a label can name
    // them, and does not see the second learner's attempt.
    const ownerView = repo.getExamAttempts(courseId, T0 + 5 * DAY, db, owner)!
    expect(ownerView.attempts).toHaveLength(3)
    expect(ownerView.attempts.every((a) => a.preLearner)).toBe(true)

    // The second learner sees their own attempt only: no old score of anyone else's, and no review of
    // one either.
    const secondView = repo.getExamAttempts(courseId, T0 + 5 * DAY, db, second)!
    expect(secondView.attempts.map((a) => [a.id, a.preLearner])).toEqual([[secondAttempt, false]])
    const legacy = ownerView.attempts[0]!.id
    expect(repo.reviewExamAttempt(courseId, legacy, T0 + 5 * DAY, db, second)).toEqual({
      ok: false,
      error: 'not_found',
    })

    // The staff read names no learner, so the course's record still has them all, the old ones marked.
    const staff = repo.getExamAttempts(courseId, T0 + 5 * DAY, db)!
    expect(staff.attempts).toHaveLength(4)
    expect(staff.attempts.filter((a) => a.preLearner)).toHaveLength(3)
  })
})
