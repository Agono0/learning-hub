/**
 * One-time, explicit adoption of pre-auth rows (lane L5).
 *
 * Before sign-in existed, rows were filed under whatever actor id the client sent: the app's
 * constant `'local'`, and `'default'` in the curriculum routes. Nothing assigns those rows to the
 * owner silently. After the owner is paired, the person runs `auth adopt-legacy --from <id>` (or
 * the native screen) and this function rewrites exactly the registered columns from that id to
 * the owner's actor id, in one transaction, reporting how many rows each column changed.
 *
 * Each lane registers the columns that hold an actor/learner id for its own tables, here, next to
 * the migration that created them, instead of inventing its own rewrite. A column that is part of
 * a UNIQUE key with the owner's id already present is reported as a conflict and left alone.
 */
import { getDb, type LearningHubDB } from './client'
import { getOwnerActorId } from './repos/owner-auth'

export interface LegacyActorColumn {
  table: string
  column: string
  /** Why this column holds an actor id, for the report the person reads. */
  note: string
}

/** Lanes append here. Names are checked against the live schema before anything is touched. */
export const LEGACY_ACTOR_COLUMNS: LegacyActorColumn[] = [
  // Courses and social (lane L9): learner and actor ids the pre-auth routes filed under
  // 'default' or a client-sent id. Aliases (guild_members.alias and friends) are display handles,
  // not actor ids, and are not rewritten.
  { table: 'enrollments', column: 'user_id', note: "a learner's enrolment in a course" },
  { table: 'submissions', column: 'user_id', note: 'who submitted work' },
  { table: 'extensions', column: 'user_id', note: "a learner's deadline extension" },
  { table: 'accommodations', column: 'user_id', note: "a learner's accommodation" },
  { table: 'attempt_runs', column: 'user_id', note: "a learner's timed attempt" },
  { table: 'track_course_skips', column: 'user_id', note: "a learner's skipped course in a track" },
  { table: 'course_access_notices', column: 'user_id', note: 'an access notice sent to a learner' },
  {
    table: 'course_notices_sent',
    column: 'user_id',
    note: 'a once-only course notice sent to a learner',
  },
  {
    table: 'course_prerequisite_exceptions',
    column: 'user_id',
    note: 'a learner excused from a prerequisite',
  },
  { table: 'course_announcements', column: 'author_id', note: 'who posted a course announcement' },
  { table: 'course_exam_settings', column: 'updated_by', note: 'who set the exam retake rules' },
  { table: 'completion_audits', column: 'ran_by', note: 'who ran a completion audit' },
  {
    table: 'certificate_audit_log',
    column: 'actor_id',
    note: 'who acted on a completion rule or audit',
  },
  { table: 'course_completion_rules', column: 'updated_by', note: 'who set a completion rule' },
  { table: 'certificates', column: 'revoked_by', note: 'who revoked a certificate' },
  {
    table: 'course_certificate_validity',
    column: 'updated_by',
    note: 'who set a certificate validity period',
  },
  { table: 'course_pass_mark_audit', column: 'actor_id', note: 'who changed a course pass mark' },
  { table: 'course_pass_marks', column: 'updated_by', note: 'who set a course pass mark' },
  {
    table: 'recertification_runs',
    column: 'started_by',
    note: 'who started a bulk re-certification',
  },
  { table: 'learner_record_notices', column: 'user_id', note: "a learner's record warning" },
  { table: 'grade_changes', column: 'actor_id', note: 'who changed a grade' },
  { table: 'gradebook_exports', column: 'actor_id', note: 'who exported a gradebook' },
  { table: 'grade_history', column: 'actor_id', note: 'who changed a gradebook entry' },
  { table: 'mark_corrections', column: 'actor_id', note: 'who corrected a mark' },
  { table: 'moderation_log', column: 'actor_id', note: 'who acted in the moderation log' },
]

export interface AdoptReport {
  from: string
  to: string
  changed: { table: string; column: string; rows: number }[]
  skipped: { table: string; column: string; reason: string }[]
}

const IDENT = /^[a-z_][a-z0-9_]*$/

export function adoptLegacyActor(
  input: { from: string; columns?: readonly LegacyActorColumn[] },
  opts: { db?: LearningHubDB } = {},
): AdoptReport {
  const db = opts.db ?? getDb()
  const owner = getOwnerActorId({ db })
  if (!owner) throw new Error('pair an owner before adopting legacy rows')
  const from = input.from.trim()
  if (!from || from === owner) throw new Error('nothing to adopt: pick an id other than the owner')
  const columns = input.columns ?? LEGACY_ACTOR_COLUMNS
  const raw = db.$client
  const report: AdoptReport = { from, to: owner, changed: [], skipped: [] }
  const run = raw.transaction(() => {
    for (const c of columns) {
      if (!IDENT.test(c.table) || !IDENT.test(c.column)) {
        report.skipped.push({ table: c.table, column: c.column, reason: 'invalid name' })
        continue
      }
      const cols = raw.prepare(`PRAGMA table_info("${c.table}")`).all() as { name: string }[]
      if (!cols.some((x) => x.name === c.column)) {
        report.skipped.push({ table: c.table, column: c.column, reason: 'column not found' })
        continue
      }
      try {
        const res = raw
          .prepare(`UPDATE "${c.table}" SET "${c.column}" = ? WHERE "${c.column}" = ?`)
          .run(owner, from)
        report.changed.push({ table: c.table, column: c.column, rows: res.changes })
      } catch (err) {
        report.skipped.push({
          table: c.table,
          column: c.column,
          reason: /UNIQUE/i.test(String(err))
            ? 'conflict with an existing owner row'
            : 'update failed',
        })
      }
    }
  }).immediate
  run()
  return report
}
