/**
 * An attempt that was never attributed to a learner must not make someone eligible for a
 * certificate.
 *
 * Migration 717 added a nullable `learner_id` to exam attempts. Rows written before it carry no
 * learner, and they cannot be attributed to anyone after the fact. The eligibility read used to keep
 * them visible to every learner, so a pre-column pass counted for whoever asked next: a learner who
 * never sat the exam became eligible on someone else's score.
 *
 * The rule here is the opposite: unattributed attempts are excluded from eligibility. The history
 * reads still show them, because there they are a record of a learner rather than a score that can
 * be claimed.
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { parseCurriculum } from '@learning-hub/core/curriculum'
import { initDb, getRawDb, type LearningHubDB } from '../src/index'
import {
  completeLesson,
  getCourseOverview,
  getExamAttempts,
  importCurriculum,
  issueCertificate,
  recordExamAttempt,
  setRetakeRules,
  setStageChecks,
} from '../src/repos'

let dir: string | null = null

async function setup(): Promise<{ db: LearningHubDB; courseId: number }> {
  dir = mkdtempSync(join(tmpdir(), 'lh-unattributed-'))
  const db = await initDb({ path: join(dir, 'test.db') })
  const file = resolve(__dirname, '../../../curricula/examples/sql-essentials.yaml')
  const parsed = parseCurriculum(readFileSync(file, 'utf8'), { filename: file })
  if (!parsed.ok) throw new Error('fixture invalid')
  return { db, courseId: importCurriculum({ workspaceId: null }, parsed.course, db).courseId }
}

afterEach(() => {
  getRawDb().close()
  if (dir) rmSync(dir, { recursive: true, force: true })
  dir = null
})

/** Everything a certificate needs except the final exam, for one learner. */
function finishCourseWork(db: LearningHubDB, courseId: number, learner: string): void {
  const overview = getCourseOverview({ workspaceId: null }, courseId, learner, db)!
  for (const m of overview.modules)
    for (const l of m.lessons) completeLesson({ workspaceId: null }, l.id, learner, {}, db)
  for (const p of overview.projects)
    for (const s of p.stages)
      setStageChecks(
        { workspaceId: null },
        s.id,
        learner,
        s.checklist.map(() => true),
        db,
      )
}

describe('an unattributed exam attempt and certificate eligibility', () => {
  it('does not make a learner eligible for a certificate they did not earn', async () => {
    const { db, courseId } = await setup()
    finishCourseWork(db, courseId, 'learner-b')

    // Written with no learner, the way a row from before the column existed reads.
    expect(
      recordExamAttempt({ workspaceId: null }, courseId, [1, 1, 1], 0.75, {
        database: db,
        questionCount: 3,
      }),
    ).toMatchObject({ ok: true, passed: true })

    const { issued, missing } = issueCertificate({ workspaceId: null }, courseId, 'learner-b', db)
    expect(issued).toBeNull()
    expect(missing).toEqual(['Take the final exam'])
  })

  it('does make the learner eligible from an attempt that carries their learner id', async () => {
    const { db, courseId } = await setup()
    finishCourseWork(db, courseId, 'learner-b')

    expect(
      recordExamAttempt({ workspaceId: null }, courseId, [1, 1, 1], 0.75, {
        database: db,
        questionCount: 3,
        learner: 'learner-b',
      }),
    ).toMatchObject({ ok: true, passed: true })

    const { issued, missing } = issueCertificate({ workspaceId: null }, courseId, 'learner-b', db)
    expect(missing).toEqual([])
    expect(issued?.code).toMatch(/^LH-/)
  })
})

describe('an unattributed exam attempt and the retake allowance', () => {
  it('does not use up a retake a learner never took', async () => {
    const { db, courseId } = await setup()
    setRetakeRules(courseId, { cooldownMinutes: null, maxAttempts: 1 }, 'author', Date.now(), db)

    // A row from before the column existed: it belongs to nobody.
    expect(
      recordExamAttempt({ workspaceId: null }, courseId, [0, 0, 0], 0.75, {
        database: db,
        questionCount: 3,
      }),
    ).toMatchObject({ ok: true, passed: false })

    const view = getExamAttempts(courseId, Date.now(), db, 'learner-c')!
    expect(view.retake).toMatchObject({ allowed: true, attemptsLeft: 1 })
    // It is not one of this learner's attempts either, so their overview counts none.
    expect(
      getCourseOverview({ workspaceId: null }, courseId, 'learner-c', db)!.exam?.attempts,
    ).toBe(0)
  })

  it('does count an attempt that carries the learner id against the same allowance', async () => {
    const { db, courseId } = await setup()
    setRetakeRules(courseId, { cooldownMinutes: null, maxAttempts: 1 }, 'author', Date.now(), db)

    expect(
      recordExamAttempt({ workspaceId: null }, courseId, [0, 0, 0], 0.75, {
        database: db,
        questionCount: 3,
        learner: 'learner-c',
      }),
    ).toMatchObject({ ok: true, passed: false })

    const view = getExamAttempts(courseId, Date.now(), db, 'learner-c')!
    expect(view.retake).toMatchObject({ allowed: false, reason: 'limit' })
    expect(
      getCourseOverview({ workspaceId: null }, courseId, 'learner-c', db)!.exam?.attempts,
    ).toBe(1)
  })
})
