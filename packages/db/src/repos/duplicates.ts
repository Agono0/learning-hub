/**
 * Duplicate rows that should not exist: the reads (spec 22.9 REL-1003).
 *
 * One group query per checked set, each grouping by the key the rule names and returning only the
 * groups with more than one row. Every query is bounded, so a database that has gone badly wrong
 * reports a floor rather than scanning everything.
 *
 * The second half of the answer is the constraint: the report says whether the unique index that
 * should make the duplicate impossible exists in the live database. A duplicate next to a present
 * index is a data problem (something bypassed the index); a duplicate next to a missing index is a
 * schema problem, and the two need different fixes.
 *
 * Read only. Nothing here writes, and there is no repair path: a duplicate is a decision (which
 * certificate is the real one, which leader keeps the guild), not a row to delete.
 */
import { sql } from 'drizzle-orm'
import {
  DUPLICATE_LIMIT,
  DUPLICATE_SETS,
  UNCHECKED_DUPLICATE_SETS,
  type DuplicateFinding,
  type DuplicateGroup,
  type DuplicateReport,
  type DuplicateSetId,
} from '@learning-hub/core/integrity'
import { getDb, type LearningHubDB } from '../index'

interface GroupRow {
  readonly key: string
  readonly rows: number
  readonly earliest: string | number | null
  readonly latest: string | number | null
}

/**
 * A time the group holds, as an ISO string.
 *
 * Certificates and guild members store ISO text; enrolments store an integer whose unit the column
 * does not state, so it is read as epoch milliseconds when it is large enough to be one and as epoch
 * seconds otherwise. A value that is neither is left as the number's text, because a wrong date is
 * worse than a visible oddity in an internal report.
 */
function asIso(value: string | number | null): string | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'string') return value
  if (!Number.isFinite(value)) return String(value)
  const millis = Math.abs(value) >= 1e12 ? value : value * 1000
  const at = new Date(millis)
  return Number.isNaN(at.getTime()) ? String(value) : at.toISOString()
}

const GROUP_QUERIES: Record<DuplicateSetId, (db: LearningHubDB, limit: number) => GroupRow[]> = {
  // One certificate per course. The index on the course id is what makes a second one impossible.
  'certificate-per-course': (db, limit) =>
    db.all<GroupRow>(sql`
      SELECT CAST(course_id AS TEXT) AS key,
             COUNT(*) AS rows,
             MIN(issued_at) AS earliest,
             MAX(issued_at) AS latest
      FROM certificates
      GROUP BY course_id
      HAVING COUNT(*) > 1
      ORDER BY COUNT(*) DESC, course_id ASC
      LIMIT ${limit}
    `),

  // One certificate per code: the code is what a third party checks, so two rows sharing it is the
  // same claim problem as two certificates for one course.
  'certificate-code': (db, limit) =>
    db.all<GroupRow>(sql`
      SELECT code AS key,
             COUNT(*) AS rows,
             MIN(issued_at) AS earliest,
             MAX(issued_at) AS latest
      FROM certificates
      GROUP BY code
      HAVING COUNT(*) > 1
      ORDER BY COUNT(*) DESC, code ASC
      LIMIT ${limit}
    `),

  // One enrolment per learner per course, whatever its state: the index covers the pair, not the
  // state, so two rows for one learner on one course break the rule even if one of them has left.
  'enrolment-per-learner': (db, limit) =>
    db.all<GroupRow>(sql`
      SELECT CAST(course_id AS TEXT) || ':' || user_id AS key,
             COUNT(*) AS rows,
             MIN(COALESCE(enrolled_at, requested_at, left_at, last_activity_at)) AS earliest,
             MAX(COALESCE(last_activity_at, enrolled_at, requested_at, left_at)) AS latest
      FROM enrollments
      GROUP BY course_id, user_id
      HAVING COUNT(*) > 1
      ORDER BY COUNT(*) DESC, course_id ASC, user_id ASC
      LIMIT ${limit}
    `),

  // One leader per guild. Nothing in the schema enforces it, which is why the report says so.
  'guild-leader': (db, limit) =>
    db.all<GroupRow>(sql`
      SELECT CAST(guild_id AS TEXT) AS key,
             COUNT(*) AS rows,
             MIN(joined_at) AS earliest,
             MAX(joined_at) AS latest
      FROM guild_members
      WHERE role = 'leader'
      GROUP BY guild_id
      HAVING COUNT(*) > 1
      ORDER BY COUNT(*) DESC, guild_id ASC
      LIMIT ${limit}
    `),
}

/** Whether the live database has the named index. A constraint that is not there is not a constraint. */
function constraintPresent(db: LearningHubDB, name: string): boolean {
  const rows = db.all<{ name: string }>(sql`
    SELECT name FROM sqlite_master WHERE type = 'index' AND name = ${name}
  `)
  return rows.length > 0
}

/**
 * The duplicate report: every checked set, in the order REL-1003 states, each with the groups that
 * break its rule and whether the index that should prevent them exists.
 */
export function findDuplicates(db: LearningHubDB = getDb()): DuplicateReport {
  const findings: DuplicateFinding[] = DUPLICATE_SETS.map((set) => {
    const rows = GROUP_QUERIES[set.id](db, DUPLICATE_LIMIT)
    const groups: DuplicateGroup[] = rows.map((row) => ({
      key: String(row.key),
      count: Number(row.rows),
      earliestAt: asIso(row.earliest),
      latestAt: asIso(row.latest),
    }))
    return {
      id: set.id,
      severity: set.severity,
      keyLabel: set.keyLabel,
      constraint: set.constraint,
      constraintPresent: set.constraint === null ? false : constraintPresent(db, set.constraint),
      groups,
      // Every row in a group past its first is one row too many.
      duplicates: groups.reduce((total, group) => total + Math.max(0, group.count - 1), 0),
      reachedLimit: rows.length >= DUPLICATE_LIMIT,
    }
  })

  return { findings, unchecked: UNCHECKED_DUPLICATE_SETS }
}
