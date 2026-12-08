/**
 * The measurement for the certificate rows migration 542 may have copied. Runs on a synthetic
 * in-memory database built here, never on real data; it proves the counting, not the real number.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
// @ts-expect-error a plain .mjs script with no type declarations
import { formatReport, measureCertificateRows } from '../../../scripts/measure-certificate-rows.mjs'

function fixture(withLearnerColumn: boolean) {
  const db = new Database(':memory:')
  db.exec(`
    CREATE TABLE certificates (id INTEGER PRIMARY KEY, course_id INTEGER, user_id TEXT NOT NULL DEFAULT 'default',
      code TEXT, issued_at TEXT, snapshot TEXT, state TEXT DEFAULT 'issued');
    CREATE TABLE enrollments (course_id INTEGER, user_id TEXT, state TEXT);
    CREATE TABLE course_exam_attempts (id INTEGER PRIMARY KEY, course_id INTEGER, score REAL${
      withLearnerColumn ? ', learner_id TEXT' : ''
    });
  `)
  const cert = db.prepare(
    'INSERT INTO certificates (course_id, user_id, code, issued_at, snapshot, state) VALUES (?,?,?,?,?,?)',
  )
  // Course 1: one original and two look-alikes (a group of three). Course 2: one row alone.
  cert.run(1, 'ann', 'c1', '2026-01-01', '{"t":"x"}', 'issued')
  cert.run(1, 'bob', 'c2', '2026-01-01', '{"t":"x"}', 'issued')
  cert.run(1, 'cy', 'c3', '2026-01-01', '{"t":"x"}', 'revoked')
  cert.run(2, 'ann', 'c4', '2026-02-02', '{"t":"y"}', 'issued')
  const enr = db.prepare('INSERT INTO enrollments VALUES (?,?,?)')
  enr.run(1, 'ann', 'active')
  enr.run(1, 'bob', 'active')
  enr.run(1, 'cy', 'requested')
  if (withLearnerColumn) {
    const att = db.prepare(
      'INSERT INTO course_exam_attempts (course_id, score, learner_id) VALUES (?,?,?)',
    )
    att.run(1, 0.9, 'ann')
    att.run(1, 0.4, null)
  }
  return db
}

describe('measureCertificateRows', () => {
  it('counts look-alike rows by group, state, enrolment and attempts, and ignores a row that stands alone', () => {
    const r = measureCertificateRows(fixture(true))
    expect(r.certificate_rows).toBe(4)
    expect(r.candidate_rows).toBe(3)
    expect(r.candidate_groups).toBe(1)
    expect(r.group_sizes).toEqual({ 3: 1 })
    expect(r.by_state).toEqual({ issued: 2, revoked: 1 })
    expect(r.by_enrolled_and_attempts).toEqual({
      'enrolled / attempts own': 1,
      'enrolled / attempts legacy_only': 1,
      'not_enrolled / attempts legacy_only': 1,
    })
  })

  it('lists each candidate in a report a person can read', () => {
    const text = formatReport(measureCertificateRows(fixture(true)))
    expect(text).toContain(
      'candidate rows (share course, issued_at and snapshot with another row): 3 in 1 groups',
    )
    expect(text.split('\n').filter((l) => /^\d+  1  /.test(l))).toHaveLength(3)
  })

  it('says attribution is impossible when attempts have no learner column', () => {
    const r = measureCertificateRows(fixture(false))
    expect(Object.keys(r.by_enrolled_and_attempts).every((k) => k.endsWith('no_column'))).toBe(true)
  })

  it('writes nothing: a read-only handle runs it and the row counts are unchanged', () => {
    const db = fixture(true)
    const before = db.prepare('SELECT COUNT(*) AS n FROM certificates').get() as { n: number }
    db.pragma('query_only = ON')
    expect(() => measureCertificateRows(db)).not.toThrow()
    expect((db.prepare('SELECT COUNT(*) AS n FROM certificates').get() as { n: number }).n).toBe(
      before.n,
    )
  })

  it('refuses a database that 542 has not run on', () => {
    const db = new Database(':memory:')
    db.exec('CREATE TABLE certificates (id INTEGER PRIMARY KEY, course_id INTEGER)')
    expect(measureCertificateRows(db).error).toMatch(/542 has not run/)
  })
})
