#!/usr/bin/env node
/**
 * Read-only count of the certificate rows migration 542 may have copied (spec 22.9 REL-1003).
 *
 * 542 gave a course's certificate row to every active enrolment, with the same `issued_at` and
 * `snapshot` and a new code, and left no marker. This counts the rows that look like that, and
 * breaks them down so a decision between revoking and leaving them is made with the number in view.
 *
 *   node scripts/measure-certificate-rows.mjs /path/to/learning-hub.db
 *
 * A candidate is a certificate row whose course holds at least one other row with the same
 * `issued_at` and the same `snapshot`. That is a pattern, not proof: an original and a copy look the
 * same, and two learners who legitimately finished together in one batch would also match if a
 * snapshot were identical, so the output counts candidates and says nothing about which are wrong.
 *
 * Each candidate is broken down by two facts about its holder (`certificates.user_id`):
 *   enrolled     the holder has a non-requested enrolment in the course now
 *   attempts     exam attempts for the course: 'own' when a row carries the holder's learner id,
 *                'legacy_only' when the course has attempts but only with a NULL learner id,
 *                'none' when the course has no attempts at all, 'no_column' when the database has no
 *                `course_exam_attempts.learner_id` yet (so attribution is not possible).
 *
 * The database is opened read-only (`readonly: true`, `fileMustExist: true`). Nothing is written.
 */
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

const require = createRequire(import.meta.url)

function columns(db, table) {
  return new Set(
    db
      .prepare(`PRAGMA table_info("${table}")`)
      .all()
      .map((r) => r.name),
  )
}

/** Pure over an open better-sqlite3 handle, so a test can hand it an in-memory database. */
export function measureCertificateRows(db) {
  const has = (t) => columns(db, t).size > 0
  if (!has('certificates')) return { error: 'no certificates table' }
  const cert = columns(db, 'certificates')
  if (!cert.has('user_id')) return { error: 'certificates has no user_id (542 has not run)' }
  const rows = db
    .prepare(
      `SELECT id, course_id, user_id, state, issued_at, snapshot FROM certificates ORDER BY course_id, id`,
    )
    .all()
  const key = (r) => `${r.course_id}\u0000${r.issued_at}\u0000${r.snapshot}`
  const groups = new Map()
  for (const r of rows) groups.set(key(r), [...(groups.get(key(r)) ?? []), r])
  const enrolled = has('enrollments')
    ? db.prepare(
        `SELECT 1 FROM enrollments WHERE course_id = ? AND user_id = ? AND state <> 'requested'`,
      )
    : null
  const attemptCols = has('course_exam_attempts') ? columns(db, 'course_exam_attempts') : new Set()
  const hasLearner = attemptCols.has('learner_id')
  const attemptsOwn = hasLearner
    ? db.prepare(
        'SELECT COUNT(*) AS n FROM course_exam_attempts WHERE course_id = ? AND learner_id = ?',
      )
    : null
  const attemptsAny =
    attemptCols.size > 0
      ? db.prepare('SELECT COUNT(*) AS n FROM course_exam_attempts WHERE course_id = ?')
      : null
  const out = {
    certificate_rows: rows.length,
    candidate_rows: 0,
    candidate_groups: 0,
    group_sizes: {},
    by_state: {},
    by_enrolled_and_attempts: {},
    candidates: [],
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue
    out.candidate_groups += 1
    out.group_sizes[group.length] = (out.group_sizes[group.length] ?? 0) + 1
    for (const r of group) {
      out.candidate_rows += 1
      out.by_state[r.state ?? 'unknown'] = (out.by_state[r.state ?? 'unknown'] ?? 0) + 1
      const isEnrolled = enrolled ? enrolled.get(r.course_id, r.user_id) !== undefined : false
      let attempts
      if (!attemptsAny) attempts = 'none'
      else if (!hasLearner) attempts = 'no_column'
      else if (attemptsOwn.get(r.course_id, r.user_id).n > 0) attempts = 'own'
      else if (attemptsAny.get(r.course_id).n > 0) attempts = 'legacy_only'
      else attempts = 'none'
      const k = `${isEnrolled ? 'enrolled' : 'not_enrolled'} / attempts ${attempts}`
      out.by_enrolled_and_attempts[k] = (out.by_enrolled_and_attempts[k] ?? 0) + 1
      out.candidates.push({
        certificate_id: r.id,
        course_id: r.course_id,
        holder: r.user_id,
        state: r.state,
        enrolled: isEnrolled,
        attempts,
        group_size: group.length,
      })
    }
  }
  return out
}

/** Plain text a person reads. Lists candidates; it names no verdict and carries no write path. */
export function formatReport(r) {
  if (r.error) return `cannot measure: ${r.error}`
  const lines = [
    `certificate rows: ${r.certificate_rows}`,
    `candidate rows (share course, issued_at and snapshot with another row): ${r.candidate_rows} in ${r.candidate_groups} groups`,
    `by state: ${JSON.stringify(r.by_state)}`,
    `by holder enrolment / attempts: ${JSON.stringify(r.by_enrolled_and_attempts)}`,
    'Candidates can be named. Which row was the original and which a copy cannot be proven from the data.',
    '',
    'certificate_id  course_id  holder  state  enrolled  attempts  group_size',
  ]
  for (const c of r.candidates)
    lines.push(
      [c.certificate_id, c.course_id, c.holder, c.state, c.enrolled, c.attempts, c.group_size].join(
        '  ',
      ),
    )
  return lines.join('\n')
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const path = process.argv[2]
  if (!path) {
    console.error('usage: node scripts/measure-certificate-rows.mjs <database file>')
    process.exit(2)
  }
  const Database = require('better-sqlite3')
  const db = new Database(path, { readonly: true, fileMustExist: true })
  try {
    console.log(formatReport(measureCertificateRows(db)))
  } finally {
    db.close()
  }
}
