/**
 * Duplicate rows that should not exist (spec 22.9 REL-1003), against a real SQLite database.
 *
 * Each test plants the damage first: a duplicate is only proved found if one exists, so the healthy
 * case is here to show the shape of an empty report, not to stand in for evidence.
 *
 * The constraint half is tested the only way it can be: dropping the index, planting the duplicate
 * it was preventing, and asserting the report says the index is gone. That is what the screen shows
 * when a database has drifted from its schema.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

async function setup() {
  const { initDb } = await import('../src/index')
  const { findDuplicates } = await import('../src/repos/duplicates')
  const db = await initDb({
    path: join(mkdtempSync(join(tmpdir(), 'duplicates-')), 'db.sqlite'),
  })
  return { db, findDuplicates }
}

/** A track and a course, so a certificate has a parent that exists. */
function seedCourse(db: Awaited<ReturnType<typeof setup>>['db']): number {
  db.run(sql`INSERT INTO tracks (slug, title, created_at) VALUES ('t1', 'Track one', '2026-01-01T00:00:00.000Z')`)
  const track = db.all<{ id: number }>(sql`SELECT id FROM tracks WHERE slug = 't1'`)[0]!
  db.run(sql`
    INSERT INTO courses (track_id, slug, title, created_at)
    VALUES (${track.id}, 'c1', 'Course one', '2026-01-01T00:00:00.000Z')
  `)
  return db.all<{ id: number }>(sql`SELECT id FROM courses WHERE slug = 'c1'`)[0]!.id
}

describe('duplicate rows', () => {
  it('reports no groups on a healthy database, and states which constraints are in place', async () => {
    const { db, findDuplicates } = await setup()
    const report = findDuplicates(db)

    expect(report.findings.map((finding) => finding.id)).toEqual([
      'certificate-per-course',
      'certificate-code',
      'enrolment-per-learner',
      'guild-leader',
    ])
    for (const finding of report.findings) expect(finding.groups).toEqual([])
    for (const finding of report.findings) expect(finding.duplicates).toBe(0)

    const certificate = report.findings.find((finding) => finding.id === 'certificate-per-course')!
    const enrolment = report.findings.find((finding) => finding.id === 'enrolment-per-learner')!
    const leader = report.findings.find((finding) => finding.id === 'guild-leader')!
    expect(certificate.constraintPresent).toBe(true)
    expect(enrolment.constraintPresent).toBe(true)
    expect(leader.constraint).toBeNull()
    expect(leader.constraintPresent).toBe(false)
  })

  it('reports a second certificate for one course first, as an S2, with the index named as missing', async () => {
    const { db, findDuplicates } = await setup()
    const courseId = seedCourse(db)

    // Drop the index the schema relies on, then plant what it was preventing.
    db.run(sql`DROP INDEX certificates_course_idx`)
    db.run(sql`
      INSERT INTO certificates (course_id, code, issued_at, snapshot)
      VALUES (${courseId}, 'C-1', '2026-01-01T00:00:00.000Z', '{}')
    `)
    db.run(sql`
      INSERT INTO certificates (course_id, code, issued_at, snapshot)
      VALUES (${courseId}, 'C-2', '2026-02-01T00:00:00.000Z', '{}')
    `)

    const report = findDuplicates(db)
    const first = report.findings[0]!
    expect(first.id).toBe('certificate-per-course')
    expect(first.severity).toBe('S2')
    expect(first.constraint).toBe('certificates_course_idx')
    expect(first.constraintPresent).toBe(false)
    expect(first.groups).toHaveLength(1)
    expect(first.groups[0]).toMatchObject({
      key: String(courseId),
      count: 2,
      earliestAt: '2026-01-01T00:00:00.000Z',
      latestAt: '2026-02-01T00:00:00.000Z',
    })
    expect(first.duplicates).toBe(1)
    expect(first.reachedLimit).toBe(false)
  })

  it('reports a second enrolment for one learner on one course', async () => {
    const { db, findDuplicates } = await setup()
    const courseId = seedCourse(db)

    db.run(sql`DROP INDEX enrollments_course_user_idx`)
    db.run(sql`
      INSERT INTO enrollments (course_id, user_id, state, enrolled_at)
      VALUES (${courseId}, 'learner-a', 'active', 1767225600)
    `)
    db.run(sql`
      INSERT INTO enrollments (course_id, user_id, state, enrolled_at)
      VALUES (${courseId}, 'learner-a', 'left', 1767312000)
    `)

    const report = findDuplicates(db)
    const enrolment = report.findings.find((finding) => finding.id === 'enrolment-per-learner')!
    expect(enrolment.constraintPresent).toBe(false)
    expect(enrolment.groups).toHaveLength(1)
    expect(enrolment.groups[0]!.key).toBe(`${courseId}:learner-a`)
    expect(enrolment.groups[0]!.count).toBe(2)
    expect(enrolment.duplicates).toBe(1)
    // The integer column is read as epoch seconds, so the group has real times, not nulls.
    expect(enrolment.groups[0]!.earliestAt).toBe(new Date(1767225600_000).toISOString())
    expect(enrolment.groups[0]!.latestAt).toBe(new Date(1767312000_000).toISOString())
  })

  it('reports two leaders in one guild, and says no constraint could have prevented it', async () => {
    const { db, findDuplicates } = await setup()
    db.run(sql`INSERT INTO guilds (name, tag, created_at) VALUES ('Guild one', 'G1', '2026-01-01T00:00:00.000Z')`)
    const guildId = db.all<{ id: number }>(sql`SELECT id FROM guilds WHERE name = 'Guild one'`)[0]!.id
    db.run(sql`
      INSERT INTO guild_members (guild_id, alias, role, joined_at)
      VALUES (${guildId}, 'first', 'leader', '2026-01-01T00:00:00.000Z')
    `)
    db.run(sql`
      INSERT INTO guild_members (guild_id, alias, role, joined_at)
      VALUES (${guildId}, 'second', 'leader', '2026-03-01T00:00:00.000Z')
    `)

    const report = findDuplicates(db)
    const leader = report.findings.find((finding) => finding.id === 'guild-leader')!
    expect(leader.constraint).toBeNull()
    expect(leader.constraintPresent).toBe(false)
    expect(leader.groups).toHaveLength(1)
    expect(leader.groups[0]).toMatchObject({
      key: String(guildId),
      count: 2,
      earliestAt: '2026-01-01T00:00:00.000Z',
      latestAt: '2026-03-01T00:00:00.000Z',
    })
  })

  it('fails when a unique index on a checked table has no duplicate check behind it', async () => {
    const { db } = await setup()
    const { DUPLICATE_SETS } = await import('@learning-hub/core/integrity')
    const checked = new Set(
      DUPLICATE_SETS.map((set) => set.constraint).filter((name): name is string => name !== null),
    )
    const tables = DUPLICATE_SETS.map((set) => set.table)
    const unique = db.all<{ name: string }>(sql`
      SELECT name FROM sqlite_master
      WHERE type = 'index' AND sql LIKE '%UNIQUE%'
        AND tbl_name IN (${sql.join(tables.map((table) => sql`${table}`), sql`, `)})
    `)
    const unregistered = unique.map((row) => row.name).filter((name) => !checked.has(name))
    expect(unregistered).toEqual([])
  })

  it('says which spec set this schema cannot check, and why', async () => {
    const { db, findDuplicates } = await setup()
    const report = findDuplicates(db)
    expect(report.unchecked.map((entry) => entry.id)).toContain('accepted-answer-per-question')
    for (const entry of report.unchecked) expect(entry.reason.length).toBeGreaterThan(20)
  })
})
