import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { courseDependenciesMigration } from '../src/migrations/112-course-dependencies'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

function fresh() {
  const raw = new Database(':memory:')
  raw.pragma('foreign_keys = ON')
  raw.exec(`CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT);
    INSERT INTO courses VALUES (1, 'A'), (2, 'B');`)
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  courseDependenciesMigration.up(ctx)
  courseDependenciesMigration.up(ctx)
  return raw
}

it('creates the three tables idempotently', () => {
  const raw = fresh()
  const names = (
    raw
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'course_%'`)
      .all() as { name: string }[]
  ).map((r) => r.name)
  expect(names).toEqual(
    expect.arrayContaining([
      'course_prerequisites',
      'course_prerequisite_exceptions',
      'course_notices_sent',
    ]),
  )
})

it('refuses a self prerequisite, a bad condition and a duplicate pair', () => {
  const raw = fresh()
  const ins = raw.prepare(
    `INSERT INTO course_prerequisites (course_id, requires_course_id, condition, created_at) VALUES (?, ?, ?, 1)`,
  )
  expect(() => ins.run(1, 1, 'completed')).toThrow()
  expect(() => ins.run(1, 2, 'maybe')).toThrow()
  ins.run(1, 2, 'passed')
  expect(() => ins.run(1, 2, 'completed')).toThrow()
})

it('blocks deleting a course that another course requires, and cascades the dependent side', () => {
  const raw = fresh()
  raw
    .prepare(
      `INSERT INTO course_prerequisites (course_id, requires_course_id, condition, created_at) VALUES (1, 2, 'completed', 1)`,
    )
    .run()
  expect(() => raw.prepare('DELETE FROM courses WHERE id = 2').run()).toThrow()
  raw.prepare('DELETE FROM courses WHERE id = 1').run()
  expect(raw.prepare('SELECT count(*) AS n FROM course_prerequisites').get()).toEqual({ n: 0 })
})

it('keeps one notice per kind per learner', () => {
  const raw = fresh()
  const ins = raw.prepare(`INSERT INTO course_notices_sent VALUES (1, 'u1', 'record_expiring', 5)`)
  ins.run()
  expect(() => ins.run()).toThrow()
})

it('is registered once, in order, as migration 112', () => {
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  expect(MIGRATIONS.filter((m) => m.id === 112)).toHaveLength(1)
})
