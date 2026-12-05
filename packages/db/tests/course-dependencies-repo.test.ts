import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  addCoursePrerequisite,
  applyConditionChange,
  courses,
  deleteCourseGuarded,
  initDb,
  listPrerequisiteExceptions,
  previewConditionChange,
  removeCoursePrerequisite,
  setDb,
  tracks,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const ids: number[] = []

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-codep-')), 'c.db') })
  setDb(db)
  const t = db
    .insert(tracks)
    .values({ title: 'T', slug: 't' } as never)
    .returning()
    .all()[0]!
  for (const title of ['A', 'B', 'C', 'D']) {
    ids.push(db.insert(courses).values({ trackId: t.id, title }).returning().all()[0]!.id)
  }
})

const rec = (completed: boolean, passed: boolean) => ({ completed, passed })

describe('course dependencies repo', () => {
  it('adds, refuses a cycle with the path, and refuses unknown or bad input', () => {
    const [a, b, c] = ids as [number, number, number]
    expect(
      addCoursePrerequisite({ courseId: b, requiresCourseId: c, condition: 'completed' }, 1, db).ok,
    ).toBe(true)
    expect(
      addCoursePrerequisite({ courseId: c, requiresCourseId: a, condition: 'completed' }, 1, db).ok,
    ).toBe(true)
    const cyc = addCoursePrerequisite(
      { courseId: a, requiresCourseId: b, condition: 'completed' },
      1,
      db,
    )
    expect(cyc).toEqual({
      ok: false,
      error: { code: 'cycle', path: [String(a), String(b), String(c), String(a)] },
    })
    expect(
      addCoursePrerequisite({ courseId: a, requiresCourseId: 9999, condition: 'completed' }, 1, db),
    ).toMatchObject({
      ok: false,
      error: { code: 'unknown_course' },
    })
    expect(
      addCoursePrerequisite({ courseId: a, requiresCourseId: b, condition: 'nope' }, 1, db),
    ).toMatchObject({
      ok: false,
      error: { code: 'bad_condition' },
    })
  })

  it('previews and applies a raised condition: exceptions recorded, one notice each', () => {
    const [, b, c] = ids as [number, number, number]
    const learners = [
      { userId: 'u1', record: rec(true, false) },
      { userId: 'u2', record: rec(true, false) },
      { userId: 'u3', record: rec(true, true) },
      { userId: 'u4', record: rec(false, false) },
    ]
    expect(previewConditionChange(b, c, 'passed', learners, db)?.keepAsException).toEqual([
      'u1',
      'u2',
    ])
    expect(listPrerequisiteExceptions(b, db)).toEqual([])
    const first = applyConditionChange(b, c, 'passed', learners, 5, db)
    expect(first?.noticesQueued).toEqual(['u1', 'u2'])
    expect(listPrerequisiteExceptions(b, db)).toEqual(['u1', 'u2'])
    // Applying the same change again must not send a second notice.
    removeCoursePrerequisite(b, c, db)
    addCoursePrerequisite({ courseId: b, requiresCourseId: c, condition: 'completed' }, 6, db)
    const again = applyConditionChange(b, c, 'passed', learners, 7, db)
    expect(again?.noticesQueued).toEqual([])
    expect(previewConditionChange(b, 9999, 'passed', learners, db)).toBeNull()
  })

  it('refuses to delete a course others depend on and lists them', () => {
    const [a, b, c, d] = ids as [number, number, number, number]
    expect(deleteCourseGuarded(a, db)).toEqual({ allowed: false, dependents: [String(c)] })
    expect(deleteCourseGuarded(c, db)).toEqual({ allowed: false, dependents: [String(b)] })
    expect(deleteCourseGuarded(d, db)).toEqual({ allowed: true })
  })
})
