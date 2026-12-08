/**
 * What a course never keeps about a learner (LMS-206), checked against the rows the app really
 * writes: a lesson completion, an enrolment and the learner's own record. A new field that starts
 * tracking a learner fails here by name instead of shipping quietly.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { carriesTracking, trackingFieldOf } from '@learning-hub/core/courses'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-keeps-')), 'r.db')

const NOW = Date.UTC(2026, 11, 1, 9, 0)
let db: import('../src/index').LearningHubDB
let S: typeof import('../src/schema')
let R: typeof import('../src/repos/learner-record')
let courseId = 0
let lessonId = 0

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  S = await import('../src/schema')
  R = await import('../src/repos/learner-record')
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
  db.insert(S.enrollments)
    .values({ courseId, userId: 'me', state: 'active', enrolledAt: NOW })
    .run()
  db.insert(S.lessonProgress)
    .values({
      lessonId,
      userId: 'me',
      status: 'completed',
      startedAt: new Date(NOW).toISOString(),
      completedAt: new Date(NOW).toISOString(),
      updatedAt: new Date(NOW).toISOString(),
    })
    .run()
})

describe('the rows the app writes', () => {
  it('records a completion and no study time at all', async () => {
    const L = await import('../src/repos/learning')
    L.startLesson({ workspaceId: null }, lessonId, 'me', db)
    L.completeLesson({ workspaceId: null }, lessonId, 'me', {}, db)
    const row = db.select().from(S.lessonProgress).all()[0]!
    expect(row.status).toBe('completed')
    // The promise on the course page: no time on a page, and the column keeps its default.
    expect(row.timeSpentSec).toBe(0)
  })

  it('records a completion and nothing about the session', () => {
    const row = db.select().from(S.lessonProgress).all()[0]!
    expect(row.status).toBe('completed')
    expect(carriesTracking(row as unknown as Record<string, unknown>)).toBe(false)
    expect(trackingFieldOf(row as unknown as Record<string, unknown>)).toBeNull()
  })

  it('keeps no device, address or location on the enrolment', () => {
    const row = db.select().from(S.enrollments).all()[0]!
    expect(carriesTracking(row as unknown as Record<string, unknown>)).toBe(false)
  })

  it('keeps no prediction or comparison on the learner record or its parts', () => {
    const record = R.getCourseRecord(courseId, 'me', NOW, undefined, db)!
    expect(carriesTracking(record as unknown as Record<string, unknown>)).toBe(false)
    for (const submission of record.submissions) {
      expect(carriesTracking(submission as unknown as Record<string, unknown>)).toBe(false)
    }
  })
})
