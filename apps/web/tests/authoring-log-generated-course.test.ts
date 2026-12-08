/**
 * A course built from a screen is an authoring change (LMS-167).
 *
 * The generated-course path writes track, course, units, lessons and skills itself rather than
 * going through the import, so it needs its own log row or the log would silently miss the one way
 * a course is made without a file. Same shape as import's create: one `created` row for the course,
 * no item rows, because the whole course is new and the one row says so.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { parseGeneratedCourse } from '@learning-hub/core/curriculum/pedagogy'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-genlog-')), 'r.db')

let server: typeof import('../src/lib/curriculum-server')
let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  server = await import('../src/lib/curriculum-server')
})

const generated = parseGeneratedCourse({
  title: 'Fractions',
  description: 'Halves and quarters',
  units: [
    {
      title: 'Halves',
      lessons: [
        { title: 'One half', objective: 'Identify one half of a shape', bloomVerb: 'identify' },
      ],
    },
  ],
  skills: [],
})

describe('a generated course leaves one log row', () => {
  it('writes a created row naming the course and the actor', () => {
    const ids = server.insertGeneratedCourse({ workspaceId: null }, generated, 'ann')
    const rows = db.listAuthoringLog(ids.courseId)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      action: 'created',
      targetKind: 'course',
      targetId: String(ids.courseId),
      actorId: 'ann',
    })
  })

  it('writes no row when the caller has no verified actor', () => {
    const ids = server.insertGeneratedCourse({ workspaceId: null }, generated)
    expect(db.listAuthoringLog(ids.courseId)).toEqual([])
  })
})

describe('a generated course records its owner (REL-1908)', () => {
  const ownerOf = (courseId: number) =>
    (
      db
        .getDb()
        .$client.prepare('SELECT owner_actor_id AS o FROM courses WHERE id = ?')
        .get(courseId) as { o: string | null }
    ).o

  it('writes the verified actor as the owner', () => {
    expect(ownerOf(server.insertGeneratedCourse({ workspaceId: null }, generated, 'ann').courseId)).toBe('ann')
  })

  it('leaves the owner NULL, unowned and unresolved, when the caller has no verified actor', () => {
    expect(ownerOf(server.insertGeneratedCourse({ workspaceId: null }, generated).courseId)).toBeNull()
  })
})
