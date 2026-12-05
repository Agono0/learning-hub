/**
 * A certificate names its learner (spec 22.9 REL-1003), against a real SQLite database.
 *
 * Three behaviours decide whether the column is real or decorative: two learners can hold a
 * certificate for the same course, one learner cannot hold two, and every lifecycle action reads the
 * row for the learner it was asked about rather than the first row for the course.
 *
 * The uniqueness is checked through the index the database actually carries, not through the schema
 * declaration, because the point of the migration is that an existing database ends up with it.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { certificateLearnerKeyMigration } from '../src/migrations/542-certificate-learner-key'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { createMigrationContext } from '../src/migrations/runner'

async function setup() {
  const { initDb } = await import('../src/index')
  const db = await initDb({
    path: join(mkdtempSync(join(tmpdir(), 'cert-learner-')), 'db.sqlite'),
  })
  db.run(
    sql`INSERT INTO tracks (slug, title, created_at) VALUES ('t1', 'Track one', '2026-01-01T00:00:00.000Z')`,
  )
  const track = db.all<{ id: number }>(sql`SELECT id FROM tracks WHERE slug = 't1'`)[0]!
  db.run(sql`
    INSERT INTO courses (track_id, slug, title, created_at)
    VALUES (${track.id}, 'c1', 'Course one', '2026-01-01T00:00:00.000Z')
  `)
  const courseId = db.all<{ id: number }>(sql`SELECT id FROM courses WHERE slug = 'c1'`)[0]!.id
  return { db, courseId }
}

type Db = Awaited<ReturnType<typeof setup>>['db']

function insertCertificate(db: Db, courseId: number, code: string, userId?: string): void {
  if (userId === undefined) {
    db.run(sql`
      INSERT INTO certificates (course_id, code, issued_at, snapshot)
      VALUES (${courseId}, ${code}, '2026-01-01T00:00:00.000Z', '{}')
    `)
    return
  }
  db.run(sql`
    INSERT INTO certificates (course_id, code, issued_at, snapshot, user_id)
    VALUES (${courseId}, ${code}, '2026-01-01T00:00:00.000Z', '{}', ${userId})
  `)
}

describe('a certificate names its learner', () => {
  it('lets two learners hold a certificate for the same course', async () => {
    const { db, courseId } = await setup()
    insertCertificate(db, courseId, 'C-A', 'learner-a')
    insertCertificate(db, courseId, 'C-B', 'learner-b')

    const rows = db.all<{ user_id: string }>(sql`
      SELECT user_id FROM certificates WHERE course_id = ${courseId} ORDER BY user_id
    `)
    expect(rows.map((row) => row.user_id)).toEqual(['learner-a', 'learner-b'])
  })

  it('refuses a second certificate for the same learner on the same course', async () => {
    const { db, courseId } = await setup()
    insertCertificate(db, courseId, 'C-A', 'learner-a')
    expect(() => insertCertificate(db, courseId, 'C-A2', 'learner-a')).toThrow()
  })

  it('gives a row written without a learner the default, which is the backfill for old rows', async () => {
    const { db, courseId } = await setup()
    insertCertificate(db, courseId, 'C-OLD')
    const row = db.all<{ user_id: string }>(sql`SELECT user_id FROM certificates`)[0]!
    expect(row.user_id).toBe('default')
  })

  it('carries the composite unique index and no longer the course-only one', async () => {
    const { db } = await setup()
    const indexes = db
      .all<{ name: string }>(
        sql`SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'certificates'`,
      )
      .map((row) => row.name)
    expect(indexes).toContain('certificates_course_user_idx')
    expect(indexes).not.toContain('certificates_course_idx')
  })

  it('reads the lifecycle row for the learner it was asked about, not the first row for the course', async () => {
    const { db, courseId } = await setup()
    const { reissue } = await import('../src/repos/certificate-lifecycle')

    insertCertificate(db, courseId, 'C-A', 'learner-a')
    db.run(sql`UPDATE certificates SET state = 'revoked' WHERE code = 'C-A'`)
    insertCertificate(db, courseId, 'C-B', 'learner-b')

    const actor = { id: 'owner', role: 'owner' } as never
    // The revoked learner is refused because the revoked row is the one this learner holds.
    const revoked = reissue(courseId, actor, Date.now(), db, 'learner-a')
    expect(revoked.ok).toBe(false)
    expect(revoked.ok === false && revoked.error.code).toBe('revoked')

    // The other learner's certificate is not the one read, so the answer is not "revoked".
    const other = reissue(courseId, actor, Date.now(), db, 'learner-b')
    expect(other.ok === false ? other.error.code : 'ok').not.toBe('revoked')
  })
  it('creates the composite index before it drops the course-only one, so the table is never unconstrained', () => {
    const raw = new Database(':memory:')
    const real = createMigrationContext(
      raw as unknown as Parameters<typeof createMigrationContext>[0],
    )
    raw.exec(`CREATE TABLE "certificates" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      "course_id" INTEGER NOT NULL,
      "code" TEXT NOT NULL,
      "issued_at" TEXT NOT NULL,
      "snapshot" TEXT NOT NULL
    )`)
    raw.exec(`CREATE UNIQUE INDEX "certificates_course_idx" ON "certificates" ("course_id")`)

    const statements: string[] = []
    let indexesAtDrop: string[] | null = null
    const indexNames = () =>
      (
        raw
          .prepare(
            `SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'certificates'`,
          )
          .all() as { name: string }[]
      ).map((entry) => entry.name)
    const ctx = {
      ...real,
      raw: {
        exec(statement: string) {
          statements.push(statement)
          if (/DROP\s+INDEX[^;]*"certificates_course_idx"/i.test(statement))
            indexesAtDrop = indexNames()
          real.raw.exec(statement)
        },
      },
    } as unknown as Parameters<typeof certificateLearnerKeyMigration.up>[0]

    certificateLearnerKeyMigration.up(ctx)

    const created = statements.findIndex((s) =>
      /CREATE UNIQUE INDEX[^;]*certificates_course_user_idx/i.test(s),
    )
    const dropped = statements.findIndex((s) => /DROP INDEX[^;]*certificates_course_idx/i.test(s))
    expect(created).toBeGreaterThanOrEqual(0)
    expect(dropped).toBeGreaterThanOrEqual(0)
    expect(created).toBeLessThan(dropped)
    // The stronger claim: at the instant the old index goes, the composite one is already there.
    expect(indexesAtDrop).toContain('certificates_course_user_idx')
  })
})

describe('migration 542', () => {
  it('brings an existing table to the new shape, keeps its rows, and is idempotent', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(
      raw as unknown as Parameters<typeof createMigrationContext>[0],
    )
    // The table as it existed before this migration, with one row already in it.
    raw.exec(`CREATE TABLE "certificates" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      "course_id" INTEGER NOT NULL,
      "code" TEXT NOT NULL,
      "issued_at" TEXT NOT NULL,
      "snapshot" TEXT NOT NULL
    )`)
    raw.exec(`CREATE UNIQUE INDEX "certificates_course_idx" ON "certificates" ("course_id")`)
    raw.exec(`CREATE UNIQUE INDEX "certificates_code_idx" ON "certificates" ("code")`)
    raw
      .prepare(
        `INSERT INTO certificates (course_id, code, issued_at, snapshot) VALUES (1, 'C-1', '2026-01-01T00:00:00.000Z', '{}')`,
      )
      .run()

    expect(certificateLearnerKeyMigration.id).toBe(542)
    certificateLearnerKeyMigration.up(ctx)
    certificateLearnerKeyMigration.up(ctx)

    expect(ctx.hasColumn('certificates', 'user_id')).toBe(true)
    const row = raw.prepare(`SELECT user_id FROM certificates`).get() as { user_id: string }
    expect(row.user_id).toBe('default')
    const indexes = (
      raw
        .prepare(
          `SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'certificates'`,
        )
        .all() as {
        name: string
      }[]
    ).map((entry) => entry.name)
    expect(indexes).toContain('certificates_course_user_idx')
    expect(indexes).not.toContain('certificates_course_idx')

    // The new key is the pair: the same course can take a second learner, the same pair cannot.
    raw
      .prepare(
        `INSERT INTO certificates (course_id, code, issued_at, snapshot, user_id) VALUES (1, 'C-2', '2026-01-01T00:00:00.000Z', '{}', 'learner-b')`,
      )
      .run()
    expect(() =>
      raw
        .prepare(
          `INSERT INTO certificates (course_id, code, issued_at, snapshot, user_id) VALUES (1, 'C-3', '2026-01-01T00:00:00.000Z', '{}', 'learner-b')`,
        )
        .run(),
    ).toThrow()
  })
})

/** The certificates table as it stood before this migration, foreign key included. */
const OLD_TABLE = `CREATE TABLE "certificates" (
  "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  "course_id" integer NOT NULL,
  "code" text NOT NULL,
  "issued_at" text NOT NULL,
  "snapshot" text NOT NULL,
  "state" text DEFAULT 'issued' NOT NULL,
  "revoked_at" text,
  "revoke_reason" text,
  "revoke_note" text,
  "revoked_by" text,
  "reissued_at" text,
  "expires_at" text,
  "holder_name" text,
  FOREIGN KEY ("course_id") REFERENCES "courses" ("id") ON UPDATE no action ON DELETE cascade
)`

function oldDatabase(): InstanceType<typeof Database> {
  const raw = new Database(':memory:')
  raw.exec(`CREATE TABLE "courses" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL)`)
  raw.exec(`INSERT INTO courses (id) VALUES (1), (2)`)
  raw.exec(`CREATE TABLE "enrollments" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    "course_id" INTEGER NOT NULL,
    "user_id" TEXT NOT NULL,
    "state" TEXT NOT NULL
  )`)
  raw.exec(OLD_TABLE)
  raw.exec(`CREATE UNIQUE INDEX "certificates_course_idx" ON "certificates" ("course_id")`)
  raw.exec(`CREATE UNIQUE INDEX "certificates_code_idx" ON "certificates" ("code")`)
  return raw
}

function enrol(
  raw: InstanceType<typeof Database>,
  courseId: number,
  userId: string,
  state: string,
) {
  raw
    .prepare(`INSERT INTO enrollments (course_id, user_id, state) VALUES (?, ?, ?)`)
    .run(courseId, userId, state)
}

function contextFor(raw: InstanceType<typeof Database>) {
  return createMigrationContext(raw as unknown as Parameters<typeof createMigrationContext>[0])
}

describe('migration 535 resolves the rows it finds', () => {
  it('splits a row a course shares between learners and reports how many rows it added', () => {
    const raw = oldDatabase()
    enrol(raw, 1, 'learner-a', 'active')
    enrol(raw, 1, 'learner-b', 'active')
    enrol(raw, 1, 'learner-c', 'active')
    enrol(raw, 1, 'learner-d', 'requested')
    raw
      .prepare(
        `INSERT INTO certificates (course_id, code, issued_at, snapshot) VALUES (1, 'C-1', '2026-01-01T00:00:00.000Z', '{}')`,
      )
      .run()

    const split = certificateLearnerKeyMigration.up(contextFor(raw))
    // Three learners hold the course; the row they shared stays with one of them and the other two
    // get a row each. A pending request is not a learner yet and gets nothing.
    expect(split).toBe(2)

    const rows = raw
      .prepare(`SELECT user_id, code, holder_name FROM certificates ORDER BY user_id`)
      .all() as { user_id: string; code: string; holder_name: string | null }[]
    expect(rows.map((row) => row.user_id)).toEqual(['learner-a', 'learner-b', 'learner-c'])
    expect(new Set(rows.map((row) => row.code)).size).toBe(3)
    expect(rows.find((row) => row.user_id === 'learner-a')!.code).toBe('C-1')
    // A name a learner chose is not copied onto somebody else's row.
    expect(
      rows.filter((row) => row.user_id !== 'learner-a').every((r) => r.holder_name === null),
    ).toBe(true)

    // A second run finds nothing left to split.
    expect(certificateLearnerKeyMigration.up(contextFor(raw))).toBe(0)
    expect(raw.prepare(`SELECT count(*) AS n FROM certificates`).get()).toEqual({ n: 3 })
  })

  it('leaves a row with the learner of a course, and leaves a row alone when nobody joined', () => {
    const raw = oldDatabase()
    enrol(raw, 1, 'only-learner', 'active')
    enrol(raw, 2, 'someone', 'left')
    enrol(raw, 2, 'pending', 'requested')
    raw
      .prepare(
        `INSERT INTO certificates (course_id, code, issued_at, snapshot) VALUES (1, 'C-1', '2026-01-01T00:00:00.000Z', '{}'), (2, 'C-2', '2026-01-01T00:00:00.000Z', '{}')`,
      )
      .run()

    expect(certificateLearnerKeyMigration.up(contextFor(raw))).toBe(0)
    const rows = raw
      .prepare(`SELECT course_id, user_id FROM certificates ORDER BY course_id`)
      .all() as { course_id: number; user_id: string }[]
    expect(rows).toEqual([
      { course_id: 1, user_id: 'only-learner' },
      // A learner who left keeps the certificate they earned; only a pending request gets nothing.
      { course_id: 2, user_id: 'someone' },
    ])
  })
})

/**
 * The migration writes its DDL by hand and `schema.ts` writes the same table by generation. This
 * applies the migration to the old shape in one database and the generated DDL to an empty one, then
 * compares what SQLite ended up holding, so an edit on either side fails here instead of drifting.
 *
 * Columns are compared as a set: `ALTER TABLE … ADD COLUMN` appends the column after the foreign-key
 * clause, which changes the stored text of the CREATE but not the shape of the table.
 */
describe('the migration and the generated schema end up in the same shape', () => {
  it('matches table for table and index for index', () => {
    const migrated = oldDatabase()
    certificateLearnerKeyMigration.up(contextFor(migrated))

    const generated = new Database(':memory:')
    ensureSchemaTables(generated)
    ensureSchemaIndexes(generated)

    const normalise = (text: string) =>
      text
        .toLowerCase()
        .replace(/if not exists /g, '')
        .replace(/\s+/g, ' ')
        .replace(/\s*([(),])\s*/g, '$1')
        .replace(/["`\[\]]/g, '')
        .trim()

    const indexes = (raw: InstanceType<typeof Database>) =>
      (
        raw
          .prepare(
            `SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'certificates' AND sql IS NOT NULL ORDER BY name`,
          )
          .all() as { name: string; sql: string }[]
      ).map((row) => ({ name: row.name, sql: normalise(row.sql) }))

    expect(indexes(migrated)).toEqual(indexes(generated))

    const columns = (raw: InstanceType<typeof Database>) =>
      (
        raw.prepare(`PRAGMA table_info("certificates")`).all() as {
          name: string
          type: string
          notnull: number
          dflt_value: string | null
        }[]
      )
        .map((c) => ({
          name: c.name,
          type: c.type.toLowerCase(),
          notnull: c.notnull,
          dflt: c.dflt_value,
        }))
        .sort((a, b) => a.name.localeCompare(b.name))

    expect(columns(migrated)).toEqual(columns(generated))

    const foreignKeys = (raw: InstanceType<typeof Database>) =>
      raw.prepare(`PRAGMA foreign_key_list("certificates")`).all() as unknown as Record<
        string,
        unknown
      >[]
    expect(foreignKeys(migrated)).toEqual(foreignKeys(generated))
  })
})
