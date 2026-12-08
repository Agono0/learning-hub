/**
 * #7074: a read of the curriculum tree is the caller's workspace's tree, not the install's.
 *
 * The read used to be four selects with no filter on any of them, so every workspace's tracks,
 * courses, units and lessons came back to every caller. The test holds the property that matters at
 * the surface: a caller from another workspace gets nothing, at every one of the four levels.
 */
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { beforeEach, describe, expect, it } from 'vitest'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import { listCurriculumTree } from '../src/repos/curriculum'
import { courses, lessons, tracks, units } from '../src/schema/04-curriculum'

function open(): LearningHubDB {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return db
}

/** One whole tree: a track, a course under it, a unit under that, a lesson under that. */
function tree(db: LearningHubDB, name: string, workspaceId: string | null): number[] {
  const [track] = db
    .insert(tracks)
    .values({ title: `${name} track`, slug: `${name}-track`, workspaceId })
    .returning()
    .all()
  const [course] = db
    .insert(courses)
    .values({ trackId: track!.id, title: `${name} course`, slug: `${name}-course`, workspaceId })
    .returning()
    .all()
  const [unit] = db
    .insert(units)
    .values({ courseId: course!.id, title: `${name} unit`, slug: `${name}-unit`, workspaceId })
    .returning()
    .all()
  const [lesson] = db
    .insert(lessons)
    .values({ unitId: unit!.id, title: `${name} lesson`, slug: `${name}-lesson`, workspaceId })
    .returning()
    .all()
  return [track!.id, course!.id, unit!.id, lesson!.id]
}

const ids = (tree: ReturnType<typeof listCurriculumTree>) => ({
  tracks: tree.trackRows.map((r) => r.id),
  courses: tree.courseRows.map((r) => r.id),
  units: tree.unitRows.map((r) => r.id),
  lessons: tree.lessonRows.map((r) => r.id),
})

describe('reading the curriculum tree in a workspace', () => {
  let a: number[]
  let b: number[]
  let install: number[]

  beforeEach(() => {
    const db = open()
    a = tree(db, 'a', 'ws-a')
    b = tree(db, 'b', 'ws-b')
    install = tree(db, 'install', null)
  })

  it('returns one workspace its own four levels and nothing from the other', () => {
    expect(ids(listCurriculumTree({ workspaceId: 'ws-a' }))).toEqual({
      tracks: [a[0]],
      courses: [a[1]],
      units: [a[2]],
      lessons: [a[3]],
    })
  })

  it('returns the other workspace only its own, so neither caller sees the other', () => {
    expect(ids(listCurriculumTree({ workspaceId: 'ws-b' }))).toEqual({
      tracks: [b[0]],
      courses: [b[1]],
      units: [b[2]],
      lessons: [b[3]],
    })
  })

  it('returns the install its own rows for a null scope, and no workspace rows', () => {
    expect(ids(listCurriculumTree({ workspaceId: null }))).toEqual({
      tracks: [install[0]],
      courses: [install[1]],
      units: [install[2]],
      lessons: [install[3]],
    })
  })

  it('refuses a read that names no scope at all', () => {
    expect(() => listCurriculumTree(undefined as never)).toThrow(/needs a scope/)
  })
})
