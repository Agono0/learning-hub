/**
 * Progress belongs to a learner (LMS-206 follow-up to migration 503).
 *
 * Three things, each of which was false before this change:
 *   1. two learners with progress on one lesson each read their own status, and neither reads the
 *      other's;
 *   2. the sync row identity of two learners' progress on one lesson differs, so syncing cannot
 *      collapse them onto one row;
 *   3. a write records its learner, so no new row is unattributed.
 *
 * Before this change, on the same fixture: `getLessonView(lessonId)` returned learner-a's row when
 * learner-b asked, and `computeRecordNaturalKey('lesson_progress', ...)` returned the identical
 * string `lesson:1` for both learners.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-reads-')), 'r.db')

const NOW = Date.UTC(2026, 11, 1, 9, 0)
const A = 'learner-a'
const B = 'learner-b'

let db: import('../src/index').LearningHubDB
let S: typeof import('../src/schema')
let L: typeof import('../src/repos/learning')
let sync: typeof import('../src/sync')
let courseId = 0
let lessonId = 0

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  S = await import('../src/schema')
  L = await import('../src/repos/learning')
  sync = await import('../src/sync')
  const track = db.insert(S.tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = db
    .insert(S.courses)
    .values({ trackId: track.id, title: 'Drawing', language: 'en', publishedAt: NOW })
    .returning()
    .all()[0]!.id
  const unit = db.insert(S.units).values({ courseId, title: 'Line' }).returning().all()[0]!
  lessonId = db
    .insert(S.lessons)
    .values({ unitId: unit.id, title: 'First mark', type: 'reading' })
    .returning()
    .all()[0]!.id
  for (const user of [A, B])
    db.insert(S.enrollments)
      .values({ courseId, userId: user, state: 'active', enrolledAt: NOW })
      .run()
  // learner-a finishes the lesson; learner-b only opens it.
  L.completeLesson({ workspaceId: null }, lessonId, A, {}, db)
  L.startLesson({ workspaceId: null }, lessonId, B, db)
})

describe('two learners on one lesson', () => {
  it('each read their own status and never the other learner', () => {
    const a = L.getLessonView({ workspaceId: null }, lessonId, A, db)!
    const b = L.getLessonView({ workspaceId: null }, lessonId, B, db)!
    expect(a.status).toBe('completed')
    expect(b.status).toBe('in_progress')
    expect(a.progress?.userId).toBe(A)
    expect(b.progress?.userId).toBe(B)
    expect(a.progress?.completedAt).toBeTruthy()
    expect(b.progress?.completedAt).toBeNull()
  })

  it('each see their own count in the catalog and the course page', () => {
    expect(
      L.listCourses({ workspaceId: null }, A, db).find((c) => c.id === courseId)!.progress
        .completed,
    ).toBe(1)
    expect(
      L.listCourses({ workspaceId: null }, B, db).find((c) => c.id === courseId)!.progress
        .completed,
    ).toBe(0)
    const overview = L.getCourseOverview({ workspaceId: null }, courseId, B, db)!
    expect(overview.modules[0]!.lessons[0]!.status).toBe('in_progress')
  })

  it('sync their progress as two different rows', () => {
    const rows = db.select().from(S.lessonProgress).all()
    // computeRecordNaturalKey works on raw rows (snake_case), the shape the sync layer reads.
    const keyOf = (userId: string) => {
      const row = rows.find((r) => r.userId === userId)!
      return sync.computeRecordNaturalKey('lesson_progress', {
        lesson_id: row.lessonId,
        user_id: row.userId,
      })
    }
    expect(keyOf(A)).not.toBe(keyOf(B))
    expect(keyOf(A)).toBe(`lesson:${lessonId}:learner:${A}`)
  })

  it('write a learner on every row, so nothing new is unattributed', () => {
    const rows = db.select().from(S.lessonProgress).all()
    expect(rows.length).toBeGreaterThan(1)
    expect(rows.filter((r) => r.userId === null)).toHaveLength(0)
  })
})
