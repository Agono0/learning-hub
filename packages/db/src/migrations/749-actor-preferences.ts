import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'

/**
 * 749, per-actor preferences: theme, haptics and the collapsed sidebar groups.
 *
 * `user_settings` is one install-wide row holding the owner's settings, the AI key among them, so a
 * member session could not read or write the three preferences that belong to a person rather than
 * to the install. They get their own table: one row per actor and setting id, the value as the
 * settings shell encodes it, and the time it was written.
 *
 * The owner's current values are copied in, so nothing is lost when `/api/preferences` becomes the
 * only reader of these three. The backfill is idempotent, and every clause of that is deliberate:
 *
 * - `CREATE TABLE IF NOT EXISTS`, so a database built from `schema.ts` already has it;
 * - `ON CONFLICT (actor_id, key) DO NOTHING`, so a second run leaves every row it already wrote
 *   alone - it does not overwrite a value the person has since changed through the endpoint, and it
 *   does not stamp a newer `updated_at` over one;
 * - the join is against `owner_identity`, so an install with no owner row inserts nothing rather
 *   than inventing a default (the endpoint answers the defaults itself), and the `WHERE` clauses
 *   skip a column that was never set instead of writing the string `null`.
 *
 * No index beyond the primary key: every read is by actor, which is the key's first column.
 */
const MIGRATION = 'actor-preferences'

/**
 * The rows that already existed when `up()` started, captured per context so `verify()` can tell a
 * row this copy wrote from one the endpoint wrote before it. `ON CONFLICT DO NOTHING` deliberately
 * leaves an existing row alone, so comparing it against the source would report a person's own
 * change as a backfill failure.
 */
const existingBefore = new WeakMap<MigrationContext, ReadonlySet<string>>()

const ROW_ID = (row: { actor_id: string; key: string }) => `${row.actor_id}/${row.key}`

function keysInTable(ctx: MigrationContext): ReadonlySet<string> {
  const table = ctx.raw
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'actor_preferences'")
    .get()
  if (!table) return new Set()
  const rows = ctx.raw.prepare('SELECT actor_id, key FROM actor_preferences').all() as {
    actor_id: string
    key: string
  }[]
  return new Set(rows.map(ROW_ID))
}

/**
 * What the three copies were each meant to write, derived from the source rows rather than from the
 * target, so a row the copy never wrote shows up as a mismatch instead of as an absence nobody
 * counted.
 */
const EXPECTED = `
  SELECT o.actor_id AS actor_id, 'theme' AS key, s.theme AS value
    FROM owner_identity o, user_settings s
   WHERE s.id = 'default'
  UNION ALL
  SELECT o.actor_id, 'hapticsEnabled',
         CASE WHEN s.haptics_enabled = 1 THEN 'true' ELSE 'false' END
    FROM owner_identity o, user_settings s
   WHERE s.id = 'default'
  UNION ALL
  SELECT o.actor_id, 'sidebarCollapsedGroups', s.sidebar_collapsed_groups
    FROM owner_identity o, user_settings s
   WHERE s.id = 'default' AND s.sidebar_collapsed_groups IS NOT NULL
`

type Expected = { actor_id: string; key: string; value: string | null }

function writtenValues(ctx: MigrationContext): Map<string, string> {
  const rows = ctx.raw.prepare('SELECT actor_id, key, value FROM actor_preferences').all() as {
    actor_id: string
    key: string
    value: string
  }[]
  return new Map(rows.map((row) => [ROW_ID(row), row.value]))
}

/**
 * The two tables the copy reads. A migration only brings existing tables up to `schema.ts`, so a
 * database can reach this step without either of them; reading one that is absent throws and takes
 * the whole migration run down with it, which is what #6684 caught here.
 */
const COPY_SOURCES = ['owner_identity', 'user_settings'] as const

const canCopy = (ctx: MigrationContext) => COPY_SOURCES.every((table) => ctx.hasTable(table))

export const actorPreferencesMigration: Migration = {
  id: 749,
  name: 'actor-preferences',
  up(ctx) {
    existingBefore.set(ctx, keysInTable(ctx))
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS actor_preferences (
        actor_id TEXT NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (actor_id, key)
      );
    `)
    // No settings to carry: leave the new table empty rather than reading a table that is not there.
    if (!canCopy(ctx)) return
    ctx.raw.exec(`
      INSERT INTO actor_preferences (actor_id, key, value, updated_at)
      SELECT o.actor_id, 'theme', s.theme, CAST(strftime('%s', 'now') AS INTEGER) * 1000
        FROM owner_identity o, user_settings s
       WHERE s.id = 'default'
      ON CONFLICT (actor_id, key) DO NOTHING;

      INSERT INTO actor_preferences (actor_id, key, value, updated_at)
      SELECT o.actor_id, 'hapticsEnabled',
             CASE WHEN s.haptics_enabled = 1 THEN 'true' ELSE 'false' END,
             CAST(strftime('%s', 'now') AS INTEGER) * 1000
        FROM owner_identity o, user_settings s
       WHERE s.id = 'default'
      ON CONFLICT (actor_id, key) DO NOTHING;

      INSERT INTO actor_preferences (actor_id, key, value, updated_at)
      SELECT o.actor_id, 'sidebarCollapsedGroups', s.sidebar_collapsed_groups,
             CAST(strftime('%s', 'now') AS INTEGER) * 1000
        FROM owner_identity o, user_settings s
       WHERE s.id = 'default' AND s.sidebar_collapsed_groups IS NOT NULL
      ON CONFLICT (actor_id, key) DO NOTHING;
    `)
  },
  /**
   * REL-1005: every row this copy wrote is compared against the settings row it came from, and a
   * missing or different value blocks the step instead of passing quietly.
   *
   * An install with no owner row copies nothing and reports that honestly: zero compared, zero
   * mismatched. The capture is consumed before the first query that can throw, so a second verify
   * fails loudly rather than reusing a stale set.
   */
  verify(ctx): BackfillRun {
    const before = existingBefore.get(ctx)
    if (!before) throw new Error('749: missing pre-copy capture')
    existingBefore.delete(ctx)

    // Absent source tables mean `up` copied nothing, so nothing is expected; comparing against a
    // query that cannot run would report a false mismatch instead.
    const expected = canCopy(ctx)
      ? (ctx.raw.prepare(EXPECTED).all() as Expected[]).filter((row) => !before.has(ROW_ID(row)))
      : []
    const actual = writtenValues(ctx)
    const mismatched = expected.filter((row) => {
      const key = ROW_ID(row)
      return !actual.has(key) || actual.get(key) !== row.value
    })
    const ranAt = new Date().toISOString()
    const batches = expected.length === 0 ? [] : [expected.length]
    return {
      result: verifyBackfill({
        migration: MIGRATION,
        compared: expected.length,
        mismatched: mismatched.length,
        sampleIds: mismatched.map(ROW_ID),
        batches,
        onCopy: false,
        ranAt,
      }),
      scanned: expected.length,
      truncated: false,
      complete: true,
      onCopy: false,
      batches,
      ranAt,
    }
  },
}
