/** Completion audits on a migrated database: recompute from records, name the row, stay stable (LMS-130). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Repo from '../src/repos/completion-audits'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-audit-')), 'r.db')

let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let repo: typeof Repo
let courseId = 0
let emptyId = 0
const lessonIds: number[] = []
const me = { id: 'owner', role: 'publisher' }
const RULE = {
  minLessonCompletion: 1,
  requireFinalExam: false,
  examPassScore: 0.7,
  requireProjects: false,
}

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  schema = await import('../src/schema')
  repo = await import('../src/repos/completion-audits')
  const track = db.insert(schema.tracks).values({ title: 'Art' }).returning().all()[0]!
  const make = (title: string) =>
    db.insert(schema.courses).values({ trackId: track.id, title }).returning().all()[0]!.id
  courseId = make('Drawing')
  emptyId = make('Empty')
  const unit = db.insert(schema.units).values({ courseId, title: 'U' }).returning().all()[0]!
  for (const title of ['One', 'Two']) {
    lessonIds.push(
      db.insert(schema.lessons).values({ unitId: unit.id, title }).returning().all()[0]!.id,
    )
  }
  db.insert(schema.enrollments).values({ courseId, userId: 'owner', state: 'active' }).run()
  db.insert(schema.lessonProgress)
    .values({
      userId: 'owner',
      lessonId: lessonIds[0]!,
      status: 'completed',
      startedAt: 'x',
      updatedAt: 'x',
      completedAt: 'x',
    })
    .run()
})

describe('completion audits', () => {
  it('refuses to declare complete when no rule is set', () => {
    const res = repo.runAudit(courseId, me, 1000, db)
    expect(res.ok && res.audit.result.status).toBe('no_rule')
  })

  it('names the deciding records and finds the unmet lesson', () => {
    repo.setCompletionRule(courseId, RULE, me, 2000, db)
    const res = repo.runAudit(courseId, me, 3000, db)
    if (!res.ok || res.audit.result.status !== 'done') throw new Error('expected done')
    expect(res.audit.result.complete).toBe(false)
    const item = res.audit.result.items[0]!
    expect(item.decidedBy).toEqual([`lesson:${lessonIds[0]}`])
    expect(item.detail).toContain('1 of 2')
  })

  it('returns an identical result for two runs on unchanged records', () => {
    const a = repo.runAudit(courseId, me, 4000, db)
    const b = repo.runAudit(courseId, me, 4000, db)
    if (!a.ok || !b.ok) throw new Error('expected ok')
    expect(JSON.stringify(a.audit.result)).toBe(JSON.stringify(b.audit.result))
  })

  it('reads a course with no enrolled learner as empty, with a reason', () => {
    repo.setCompletionRule(emptyId, RULE, me, 2000, db)
    const res = repo.runAudit(emptyId, me, 3000, db)
    expect(res.ok && res.audit.result.status).toBe('no_learners')
  })

  it('marks an older result out of date after the rule or lessons change', () => {
    const before = repo.latestAudit(courseId, db)!
    expect(before.stale).toBe(false)
    repo.setCompletionRule(courseId, { ...RULE, minLessonCompletion: 0.5 }, me, 5000, db)
    expect(repo.getAudit(courseId, before.id, db)!.stale).toBe(true)
    const again = repo.runAudit(courseId, me, 6000, db)
    if (!again.ok || again.audit.result.status !== 'done') throw new Error('expected done')
    expect(again.audit.result.complete).toBe(true)
    expect(again.audit.stale).toBe(false)
  })

  it('does not write learner state and logs every run', () => {
    const progress = db.select().from(schema.lessonProgress).all()
    expect(progress).toHaveLength(1)
    const log = repo.listAuditLog(courseId, 50, db)
    expect(log.filter((l) => l.action === 'audit.ran').length).toBeGreaterThanOrEqual(5)
    expect(log.some((l) => l.action === 'rule.set')).toBe(true)
  })

  it('rejects a rule fraction outside 0 to 1', () => {
    const res = repo.setCompletionRule(courseId, { ...RULE, examPassScore: 2 }, me, 7000, db)
    expect(res.ok).toBe(false)
  })

  it("does not let another learner's pass satisfy this learner's exam item", () => {
    const track = db.insert(schema.tracks).values({ title: 'Exam track' }).returning().all()[0]!
    const examCourse = db
      .insert(schema.courses)
      .values({
        trackId: track.id,
        title: 'Exam course',
        spec: { finalExam: { passScore: 0.7, exercises: [] } } as never,
      })
      .returning()
      .all()[0]!.id
    db.insert(schema.enrollments)
      .values({ courseId: examCourse, userId: me.id, state: 'active' })
      .run()
    repo.setCompletionRule(
      examCourse,
      { ...RULE, minLessonCompletion: 0, requireFinalExam: true },
      me,
      8000,
      db,
    )
    // Another learner sits the exam and passes it.
    db.insert(schema.courseExamAttempts)
      .values({
        courseId: examCourse,
        score: 1,
        passed: true,
        results: [],
        takenAt: new Date(8000).toISOString(),
        learnerId: 'someone-else',
      })
      .run()
    const mine = repo.runAudit(examCourse, me, 8100, db)
    if (!mine.ok || mine.audit.result.status !== 'done') throw new Error('expected done')
    const examItem = mine.audit.result.items.find((i) => i.key === 'exam')!
    expect(examItem.met).toBe(false)
    expect(examItem.decidedBy).toEqual([])
    // The learner's own attempt is the one that decides it.
    const own = db
      .insert(schema.courseExamAttempts)
      .values({
        courseId: examCourse,
        score: 0.8,
        passed: true,
        results: [],
        takenAt: new Date(8200).toISOString(),
        learnerId: me.id,
      })
      .returning()
      .all()[0]!
    const after = repo.runAudit(examCourse, me, 8300, db)
    if (!after.ok || after.audit.result.status !== 'done') throw new Error('expected done')
    const met = after.audit.result.items.find((i) => i.key === 'exam')!
    expect(met.met).toBe(true)
    expect(met.decidedBy).toEqual([`attempt:${own.id}`])
  })

  it('does not find an audit through another course', () => {
    const a = repo.latestAudit(courseId, db)!
    expect(repo.getAudit(emptyId, a.id, db)).toBeNull()
  })
})
