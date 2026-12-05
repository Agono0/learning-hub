/**
 * Duplicate rows that should not exist: the reads (spec 22.9 REL-1003).
 *
 * The sets and the finding shape are `packages/core/src/integrity/duplicates.ts`; this module is the
 * half that touches a database. For each set it runs one group query on the columns the schema
 * actually has, then hands the groups to `duplicateFindings` along with the constraints the live
 * database really carries, so a duplicate next to a missing index is reported as a schema problem
 * rather than a data problem.
 *
 * The spec's four sets do not all survive contact with this schema, and that is reported rather than
 * hidden:
 *
 * - `accepted-answer-per-question`: no table holds a per-question answer. An item keeps its answer
 *   inside its exercise document, so there is no row that could repeat.
 * - `certificate-per-learner-course`: the certificates table has no learner column. The key the
 *   schema can enforce is the course, and the code, so both are checked.
 * - `active-enrolment-per-learner-course`: the unique index covers course and learner for every
 *   state, so a duplicate is a duplicate whatever the state says.
 * - `owner-per-guild`: a guild's owner is the member whose role is leader. Nothing in the schema
 *   stops two.
 *
 * Read only. There is no repair: which certificate is the real one is a decision, not a delete.
 */
import { sql } from 'drizzle-orm'
import * as integrityDuplicates from '@learning-hub/core/integrity/duplicates'
import { getDb, type LearningHubDB } from '../client'

/** The most groups one set reports, so a run stays a step rather than a sweep (REL-1004 rule 2). */
export const DUPLICATE_GROUP_LIMIT = 200

interface GroupRow {
  readonly key: string
  readonly group: string
  readonly rows: number
  readonly earliest: string | number | null
  readonly latest: string | number | null
}

/**
 * A time the group holds, as an ISO string.
 *
 * Certificates and guild members store ISO text; enrolments store an integer whose unit the column
 * does not state, so it is read as epoch milliseconds when it is large enough to be one and as epoch
 * seconds otherwise. A value that is neither is left as text, because a wrong date is worse than a
 * visible oddity in an internal report.
 */
function asIso(value: string | number | null): string | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'string') return value
  if (!Number.isFinite(value)) return String(value)
  const millis = Math.abs(value) >= 1e12 ? value : value * 1000
  const at = new Date(millis)
  return Number.isNaN(at.getTime()) ? String(value) : at.toISOString()
}

/**
 * One query per set, keyed by the spec's own set key. Each returns the groups that break its rule.
 *
 * `group` is the value a person reads in the report (a course id, a course and learner, a guild id);
 * `key` is the spec set key the core module sorts and labels by.
 */
const GROUP_QUERIES: Record<string, (db: LearningHubDB, limit: number) => GroupRow[]> = {
  'certificate-per-learner-course': (db, limit) =>
    db.all<GroupRow>(sql`
      SELECT 'certificate-per-learner-course' AS key,
             CAST(course_id AS TEXT) AS "group",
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
  // same claim problem as two certificates for one course (added to REL-1003 rule 1's list).
  'certificate-per-code': (db, limit) =>
    db.all<GroupRow>(sql`
      SELECT 'certificate-per-code' AS key,
             code AS "group",
             COUNT(*) AS rows,
             MIN(issued_at) AS earliest,
             MAX(issued_at) AS latest
      FROM certificates
      GROUP BY code
      HAVING COUNT(*) > 1
      ORDER BY COUNT(*) DESC, code ASC
      LIMIT ${limit}
    `),

  'active-enrolment-per-learner-course': (db, limit) =>
    db.all<GroupRow>(sql`
      SELECT 'active-enrolment-per-learner-course' AS key,
             CAST(course_id AS TEXT) || ':' || user_id AS "group",
             COUNT(*) AS rows,
             MIN(COALESCE(enrolled_at, requested_at, left_at, last_activity_at)) AS earliest,
             MAX(COALESCE(last_activity_at, enrolled_at, requested_at, left_at)) AS latest
      FROM enrollments
      GROUP BY course_id, user_id
      HAVING COUNT(*) > 1
      ORDER BY COUNT(*) DESC, course_id ASC, user_id ASC
      LIMIT ${limit}
    `),

  'owner-per-guild': (db, limit) =>
    db.all<GroupRow>(sql`
      SELECT 'owner-per-guild' AS key,
             CAST(guild_id AS TEXT) AS "group",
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

/** Which of the spec's named constraints the live database actually has. */
function constraintsPresent(db: LearningHubDB): string[] {
  const rows = db.all<{ name: string }>(sql`SELECT name FROM sqlite_master WHERE type = 'index'`)
  const present = new Set(rows.map((row) => row.name))
  return integrityDuplicates.DUPLICATE_SETS.map((set) => set.constraint).filter((name) =>
    present.has(name),
  )
}

/**
 * Every unique index on a table this module reads, for the gap check REL-1003 rule 7 asks for.
 *
 * Scoped on purpose: the schema carries more than 150 unique indexes across the whole app, and a list
 * of all of them would bury the three tables this report is about.
 */
export function uniqueIndexNames(db: LearningHubDB = getDb()): string[] {
  return db
    .all<{ name: string }>(
      sql`
      SELECT name FROM sqlite_master
      WHERE type = 'index' AND sql LIKE '%UNIQUE%'
        AND tbl_name IN ('certificates', 'enrollments', 'guild_members')
    `,
    )
    .map((row) => row.name)
}

/**
 * The index that really enforces each set on this schema, beside the name the spec gives it.
 *
 * The spec's names (`ux_certificate_learner_course` and the rest) do not exist here: this schema
 * enforces what it enforces under its own index names. Reporting both is the honest answer, because
 * "constraint absent" next to a duplicate would otherwise read as "nothing prevents this", when a
 * differently named index may be doing the work.
 */
export function liveConstraints(db: LearningHubDB = getDb()): { key: string; index: string }[] {
  return [
    { key: 'certificate-per-learner-course', index: 'certificates_course_user_idx' },
    { key: 'certificate-per-code', index: 'certificates_code_idx' },
    { key: 'active-enrolment-per-learner-course', index: 'enrollments_course_user_idx' },
  ].filter((entry) => uniqueIndexNames(db).includes(entry.index))
}

export interface DuplicateScan {
  readonly findings: readonly integrityDuplicates.DuplicateFinding[]
  /** Sets the spec names that this schema cannot check, with the reason. */
  readonly unchecked: readonly { readonly key: string; readonly reason: string }[]
  /** Unique indexes on the checked tables that no set in the spec names (rule 7). */
  readonly uncheckedIndexes: readonly string[]
  /** The index that really enforces each set here, beside the spec's own constraint name. */
  readonly liveConstraints: readonly { readonly key: string; readonly index: string }[]
  /** True when a set's read hit the limit, so its count is a floor rather than a total. */
  readonly reachedLimit: boolean
}

/**
 * The spec's sets plus the one this schema adds: a certificate code is unique, and the spec's list
 * did not name it. REL-1003 rule 1 now lists it; this is the code side of that line.
 */
const CHECKED_SETS: readonly integrityDuplicates.DuplicateSet[] = [
  ...integrityDuplicates.DUPLICATE_SETS,
  {
    key: 'certificate-per-code',
    columns: ['code'],
    constraint: 'certificates_code_idx',
    alwaysS2: true,
  },
]

/** Sets the spec names that this schema cannot express, stated so nobody looks for a query. */
const UNCHECKED_SETS = [
  {
    key: 'accepted-answer-per-question',
    reason:
      'no table holds a per-question answer: an item keeps its answer inside its exercise document',
  },
] as const

export function findDuplicates(db: LearningHubDB = getDb()): DuplicateScan {
  const groups: integrityDuplicates.DuplicateGroup[] = []
  let reachedLimit = false

  for (const [key, query] of Object.entries(GROUP_QUERIES)) {
    const rows = query(db, DUPLICATE_GROUP_LIMIT)
    if (rows.length >= DUPLICATE_GROUP_LIMIT) reachedLimit = true
    for (const row of rows) {
      groups.push({
        key,
        groupValue: String(row.group),
        count: Number(row.rows),
        earliestAt: asIso(row.earliest) ?? '',
        latestAt: asIso(row.latest) ?? '',
      })
    }
  }

  const live = liveConstraints(db)
  const findings = integrityDuplicates
    .duplicateFindings(groups, { sets: CHECKED_SETS, constraintsPresent: constraintsPresent(db) })
    // The spec's constraint names are not this schema's names, so presence is read from the index
    // that really enforces the set. Reporting `false` beside a present, differently named index
    // would read as "nothing prevents this", which is the opposite of the truth.
    .map((finding) => ({
      ...finding,
      constraintPresent: live.some((entry) => entry.key === finding.key),
    }))

  return {
    findings,
    unchecked: UNCHECKED_SETS,
    // The gap check compares against the indexes this schema really has, not the spec's names, so it
    // names a real gap rather than restating that two vocabularies differ.
    uncheckedIndexes: integrityDuplicates.uncheckedUniqueIndexes(
      uniqueIndexNames(db),
      liveConstraints(db).map((entry) => ({
        key: entry.key,
        columns: [],
        constraint: entry.index,
        alwaysS2: false,
      })),
    ),
    liveConstraints: liveConstraints(db),
    reachedLimit,
  }
}
