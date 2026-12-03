/**
 * 542, a certificate names its learner (spec 22.9 REL-1003 rule 1, the set the schema could not hold).
 *
 * A certificate is per learner per course. This adds the learner, gives every existing row an owner,
 * and moves the uniqueness from the course alone to the course and the learner, so one course can
 * hold a certificate for each of its learners and no learner is left without one.
 *
 * Order, and why: the composite index is created while the course-only one is still in place, so the
 * table never goes without uniqueness; the course-only index is dropped next, which is what lets a
 * second row exist for the same course at all; the rows are resolved last, because every split is an
 * insert and the course-only index would refuse it. A failure at the create leaves the old index in
 * place, and a failure at the drop leaves the table over-constrained, which is the safe direction to
 * fail.
 *
 * Idempotent, as every step here must be. The guards are not in this function: `ctx.addColumn` skips
 * when the table or the column is already present (and re-checks after losing a race on a shared
 * file), `ctx.createIndex` emits IF NOT EXISTS, and the raw DROP below carries IF EXISTS. The row
 * pass skips a learner who already holds a row, so a second run adds nothing.
 */
import { certificateCode } from '@learning-hub/core/curriculum'
import type { Migration, MigrationContext } from './runner'

/** What a row belongs to when no enrolment says otherwise: the one learner of a single-learner database. */
const PLACEHOLDER_LEARNER = 'default'

/** Columns a split row carries over from the row it came from. The learner and the code are new. */
const COPIED = [
  'issued_at',
  'snapshot',
  'state',
  'revoked_at',
  'revoke_reason',
  'revoke_note',
  'revoked_by',
  'reissued_at',
  'expires_at',
]

function columnsOf(ctx: MigrationContext, table: string): Set<string> {
  const rows = ctx.raw.prepare(`PRAGMA table_info("${table}")`).all() as { name: string }[]
  return new Set(rows.map((row) => row.name))
}

/** A code no row holds yet. The alphabet is the app's, so a split row passes the code check. */
function nextCode(taken: Set<string>): string {
  for (let attempt = 0; attempt < 64; attempt += 1) {
    const candidate = certificateCode()
    if (!taken.has(candidate)) {
      taken.add(candidate)
      return candidate
    }
  }
  throw new Error('certificate-learner-key: no free certificate code')
}

/**
 * Gives every certificate row the learner it belongs to, and splits a row a course shares between
 * several learners into one row each. Returns how many rows it added.
 *
 * The learner a course's row stays with is the first of its active enrolments in user order, so the
 * outcome does not depend on the order the rows were read in. A row whose course has no active
 * enrolment keeps the placeholder.
 */
export function resolveCertificateRows(ctx: MigrationContext): number {
  if (!ctx.hasTable('certificates') || !ctx.hasTable('enrollments')) return 0
  const present = columnsOf(ctx, 'certificates')
  const copied = COPIED.filter((column) => present.has(column))
  const raw = ctx.raw
  const rows = raw.prepare('SELECT * FROM certificates ORDER BY id').all() as Record<
    string,
    unknown
  >[]
  const taken = new Set(
    (raw.prepare('SELECT code FROM certificates').all() as { code: string }[]).map((row) => row.code),
  )
  const learnersOf = raw.prepare(
    `SELECT user_id FROM enrollments WHERE course_id = ? AND state <> 'requested' ORDER BY user_id`,
  )
  const holdsRow = raw.prepare('SELECT 1 FROM certificates WHERE course_id = ? AND user_id = ?')
  const claim = raw.prepare('UPDATE certificates SET user_id = ? WHERE id = ?')
  const columns = ['course_id', 'user_id', 'code', ...copied]
  const insert = raw.prepare(
    `INSERT INTO certificates (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
  )

  let split = 0
  for (const row of rows) {
    const courseId = row.course_id as number
    const enrolled = (learnersOf.all(courseId) as { user_id: string }[]).map((r) => r.user_id)
    if (enrolled.length === 0) continue
    const current = (row.user_id as string | undefined) ?? PLACEHOLDER_LEARNER
    const owner = enrolled.includes(current) ? current : enrolled[0]!
    if (owner !== current) claim.run(owner, row.id as number)
    for (const learner of enrolled) {
      if (learner === owner) continue
      if (holdsRow.get(courseId, learner) !== undefined) continue
      insert.run(
        courseId,
        learner,
        nextCode(taken),
        ...copied.map((column) => row[column] ?? null),
      )
      split += 1
    }
  }
  return split
}

export const certificateLearnerKeyMigration = {
  id: 542,
  name: 'certificate-learner-key',
  up(ctx: MigrationContext): number {
    if (!ctx.hasTable('certificates')) return 0
    // The default is the backfill: every existing row belongs to the one learner of its own database,
    // which is the same placeholder `enrollments.user_id` and `lesson_progress.user_id` already use.
    ctx.addColumn('certificates', 'user_id', `TEXT NOT NULL DEFAULT 'default'`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "certificates_course_user_idx" ON "certificates" ("course_id", "user_id")`,
    )
    ctx.raw.exec(`DROP INDEX IF EXISTS "certificates_course_idx"`)
    return resolveCertificateRows(ctx)
  },
} satisfies Migration
