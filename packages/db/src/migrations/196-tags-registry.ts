import { normalizeTagName } from '@learning-hub/core/tags/normalize'
import type { Migration } from './runner'

/**
 * 196, tags registry (lane 7, spec 04 file 02, PGS-050; the spec entry's
 * migration `057` was a placeholder, the lane's allocation is 193-198).
 *
 * One row per distinct tag name (`tags`) and one row per usage on a target
 * (`tag_links`). Both tables sync: text ids are device-safe, deletes are
 * tombstones (`deleted_at`), `updated_at` is the last-write-wins clock, and
 * neither table is SKIP-listed (the integrator adds the shared registration).
 * Natural keys: `tags.name_normalized`, `tag_links.(tag_id, target_kind,
 * target_id)` — each enforced by a PARTIAL unique index over live rows only,
 * so a tombstoned name can be created again.
 *
 * The backfill maps today's free-text JSON tag arrays (cards, quotes, ideas,
 * quick captures) into the registry, first display name wins, and reports the
 * collisions it folded (PGS-050 test plan). Idempotent: re-running creates
 * nothing twice because both natural keys are unique over live rows.
 */
export const tagsRegistryMigration: Migration = {
  id: 196,
  name: 'tags-registry',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "tags" (
      "id" TEXT PRIMARY KEY,
      "name_normalized" TEXT NOT NULL,
      "display_name" TEXT NOT NULL,
      "color" TEXT,
      "description" TEXT,
      "parent_id" TEXT,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "tag_links" (
      "id" TEXT PRIMARY KEY,
      "tag_id" TEXT NOT NULL,
      "target_kind" TEXT NOT NULL,
      "target_id" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    // ensureSchema's index DDL comes from the drizzle schema and ignores a
    // partial index's WHERE clause, so a full unique index of this name may
    // already exist on a database opened before this migration. Drop it
    // first; the partial index below then always wins (the migration 229/230
    // pattern).
    ctx.raw.exec(`DROP INDEX IF EXISTS "tags_name_normalized_uq";`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "tags_name_normalized_uq" ON "tags" ("name_normalized") WHERE "deleted_at" IS NULL;`,
    )
    ctx.raw.exec(`DROP INDEX IF EXISTS "tag_links_natural_uq";`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "tag_links_natural_uq" ON "tag_links" ("tag_id", "target_kind", "target_id") WHERE "deleted_at" IS NULL;`,
    )
    ctx.createIndex('tags_parent_idx', 'tags', ['parent_id'])
    ctx.createIndex('tag_links_target_idx', 'tag_links', ['target_kind', 'target_id'])

    const now = new Date().toISOString()
    const collisions: { key: string; displayNames: string[] }[] = []
    const byKey = new Map<string, { id: string; displayName: string }>()
    const newId = (prefix: string) =>
      `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`

    const sources: { table: string; kind: string }[] = [
      { table: 'cards', kind: 'card' },
      { table: 'quotes', kind: 'quote' },
      { table: 'ideas', kind: 'idea' },
      { table: 'quick_captures', kind: 'quick_capture' },
    ]
    for (const source of sources) {
      if (!ctx.hasTable(source.table) || !ctx.hasColumn(source.table, 'tags')) continue
      const rows = ctx.raw
        .prepare(`SELECT "id", "tags" FROM "${source.table}" WHERE "tags" IS NOT NULL`)
        .all() as { id: string | number; tags: string }[]
      for (const row of rows) {
        let names: unknown
        try {
          names = JSON.parse(row.tags)
        } catch {
          continue
        }
        if (!Array.isArray(names)) continue
        for (const name of names) {
          if (typeof name !== 'string' || name.trim() === '') continue
          const displayName = name.trim()
          const key = normalizeTagName(displayName)
          if (key === '') continue
          let entry = byKey.get(key)
          if (!entry) {
            const found = ctx.raw
              .prepare(
                `SELECT "id", "display_name" FROM "tags" WHERE "name_normalized" = ? AND "deleted_at" IS NULL`,
              )
              .get(key) as { id: string; display_name: string } | undefined
            entry = found
              ? { id: found.id, displayName: found.display_name }
              : { id: newId('tag'), displayName }
            if (!found) {
              ctx.raw
                .prepare(
                  `INSERT OR IGNORE INTO "tags" ("id", "name_normalized", "display_name", "created_at", "updated_at") VALUES (?, ?, ?, ?, ?)`,
                )
                .run(entry.id, key, entry.displayName, now, now)
            } else if (found.display_name !== displayName) {
              const existing = collisions.find((c) => c.key === key)
              if (existing) {
                if (!existing.displayNames.includes(displayName))
                  existing.displayNames.push(displayName)
              } else {
                collisions.push({ key, displayNames: [found.display_name, displayName] })
              }
            }
            byKey.set(key, entry)
          } else if (entry.displayName !== displayName) {
            const existing = collisions.find((c) => c.key === key)
            if (existing) {
              if (!existing.displayNames.includes(displayName))
                existing.displayNames.push(displayName)
            } else {
              collisions.push({ key, displayNames: [entry.displayName, displayName] })
            }
          }
          ctx.raw
            .prepare(
              `INSERT OR IGNORE INTO "tag_links" ("id", "tag_id", "target_kind", "target_id", "created_at", "updated_at") VALUES (?, ?, ?, ?, ?, ?)`,
            )
            .run(newId('tgl'), entry.id, source.kind, String(row.id), now, now)
        }
      }
    }
    if (collisions.length > 0) {
      console.info(
        `[migration 196] tag name collisions folded onto the first display name: ${JSON.stringify(collisions)}`,
      )
    }
  },
}
