/**
 * Duplicate rows that should not exist (spec 22.9 REL-1003), against a real SQLite database.
 *
 * Every test plants the damage first: a check is only proved by finding something, so the healthy
 * case here shows the shape of an empty report rather than standing in for evidence.
 *
 * The constraint half is tested the only way it can be: dropping the index that was preventing the
 * duplicate, planting the duplicate, and asserting the report says the constraint is not there.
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

type Db = Awaited<ReturnType<typeof setup>>['db']

/** A track and a course, so a certificate has a parent that exists. */
function seedCourse(db: Db): number {
  db.run(
    sql`INSERT INTO tracks (slug, title, created_at) VALUES ('t1', 'Track one', '2026-01-01T00:00:00.000Z')`,
  )
  const track = db.all<{ id: number }>(sql`SELECT id FROM tracks WHERE slug = 't1'`)[0]!
  db.run(sql`
    INSERT INTO courses (track_id, slug, title, created_at)
    VALUES (${track.id}, 'c1', 'Course one', '2026-01-01T00:00:00.000Z')
  `)
  return db.all<{ id: number }>(sql`SELECT id FROM courses WHERE slug = 'c1'`)[0]!.id
}

function seedGuild(db: Db): number {
  db.run(
    sql`INSERT INTO guilds (name, tag, created_at) VALUES ('Guild one', 'G1', '2026-01-01T00:00:00.000Z')`,
  )
  return db.all<{ id: number }>(sql`SELECT id FROM guilds WHERE name = 'Guild one'`)[0]!.id
}

describe('duplicate rows', () => {
  it('reports nothing on a healthy database, and names the index behind every checked set', async () => {
    const { db, findDuplicates } = await setup()
    const scan = findDuplicates(db)

    expect(scan.findings).toEqual([])
    expect(scan.reachedLimit).toBe(false)
    expect(scan.liveConstraints).toEqual([
      { key: 'certificate-per-learner-course', index: 'certificates_course_user_idx' },
      { key: 'certificate-per-code', index: 'certificates_code_idx' },
      { key: 'active-enrolment-per-learner-course', index: 'enrollments_course_user_idx' },
    ])
    // Every unique index on a checked table has a set behind it, so the gap list is empty.
    expect(scan.uncheckedIndexes).toEqual([])
  })

  it('reports a second certificate for one course as an S2, with the constraint named as missing', async () => {
    const { db, findDuplicates } = await setup()
    const courseId = seedCourse(db)

    db.run(sql`DROP INDEX certificates_course_user_idx`)
    db.run(sql`
      INSERT INTO certificates (course_id, code, issued_at, snapshot)
      VALUES (${courseId}, 'C-1', '2026-01-01T00:00:00.000Z', '{}')
    `)
    db.run(sql`
      INSERT INTO certificates (course_id, code, issued_at, snapshot)
      VALUES (${courseId}, 'C-2', '2026-02-01T00:00:00.000Z', '{}')
    `)

    const scan = findDuplicates(db)
    expect(scan.findings).toHaveLength(1)
    const finding = scan.findings[0]!
    expect(finding.key).toBe('certificate-per-learner-course')
    expect(finding.severity).toBe('S2')
    expect(finding.groupValue).toBe(String(courseId))
    expect(finding.count).toBe(2)
    expect(finding.earliestAt).toBe('2026-01-01T00:00:00.000Z')
    expect(finding.latestAt).toBe('2026-02-01T00:00:00.000Z')
    // The index that enforced it was dropped, so presence follows the live database, not the spec's
    // name for it.
    expect(finding.constraintPresent).toBe(false)
    expect(scan.liveConstraints.map((entry) => entry.index)).not.toContain(
      'certificates_course_user_idx',
    )
  })

  it('reports a second enrolment for one learner on one course, with real times', async () => {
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

    const scan = findDuplicates(db)
    const finding = scan.findings.find(
      (entry) => entry.key === 'active-enrolment-per-learner-course',
    )!
    expect(finding.severity).toBe('ticket')
    expect(finding.groupValue).toBe(`${courseId}:learner-a`)
    expect(finding.count).toBe(2)
    expect(finding.earliestAt).toBe(new Date(1767225600_000).toISOString())
    expect(finding.latestAt).toBe(new Date(1767312000_000).toISOString())
  })

  it('reports two leaders in one guild, and lists it after the S2 sets', async () => {
    const { db, findDuplicates } = await setup()
    const courseId = seedCourse(db)
    const guildId = seedGuild(db)

    db.run(sql`DROP INDEX certificates_course_user_idx`)
    for (const code of ['C-1', 'C-2']) {
      db.run(sql`
        INSERT INTO certificates (course_id, code, issued_at, snapshot)
        VALUES (${courseId}, ${code}, '2026-01-01T00:00:00.000Z', '{}')
      `)
    }
    for (const alias of ['first', 'second']) {
      db.run(sql`
        INSERT INTO guild_members (guild_id, alias, role, joined_at)
        VALUES (${guildId}, ${alias}, 'leader', '2026-01-01T00:00:00.000Z')
      `)
    }

    const scan = findDuplicates(db)
    expect(scan.findings.map((entry) => entry.key)).toEqual([
      'certificate-per-learner-course',
      'owner-per-guild',
    ])
    expect(scan.findings[0]!.severity).toBe('S2')
    const leader = scan.findings[1]!
    expect(leader.groupValue).toBe(String(guildId))
    expect(leader.count).toBe(2)
    expect(leader.constraintPresent).toBe(false)
  })

  it('says which spec set this schema cannot check, and why', async () => {
    const { db, findDuplicates } = await setup()
    const scan = findDuplicates(db)
    const unchecked = scan.unchecked.find((entry) => entry.key === 'accepted-answer-per-question')
    expect(unchecked).toBeDefined()
    expect(unchecked!.reason.length).toBeGreaterThan(20)
  })
})
