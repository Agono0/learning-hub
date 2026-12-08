import type { Migration } from './runner'

/**
 * The skills catalog's keys name a workspace (#7707).
 *
 * `skills_name_idx` is unique on `name` alone and `skill_edges_pair_idx` on the skill pair alone, both
 * written when the catalog was one per install. 770 gave `skills` and `skill_edges` a nullable
 * `workspace_id` and the readers filter on it, so the catalog is per workspace now - and the keys are
 * the only thing still assuming there is one. Two workspaces cannot both hold a skill called
 * "Fractions", and no two workspaces can hold the same edge, even though neither row is visible to the
 * other's seats. The failure is not a leak: it is a write that refuses on a constraint naming a row
 * the writer cannot see.
 *
 * The shape is the mastery record's (780): a unique index over a nullable column does not constrain
 * two NULLs, so each shape that may hold a NULL needs its own partial index. The two existing names
 * stay on the install-scope rows so nothing that names them has to move, and the two new keys cover
 * the rows that name a workspace.
 *
 * No data, no backfill: every existing row keeps its workspace, and the narrowed keys constrain a
 * subset of the rows the old ones already constrained, so the change cannot fail on existing data.
 * Number 782, recorded in docs/migrations/reserved.md.
 */
const MIGRATION = 'skills-catalog-keys'

export const skillsCatalogKeysMigration: Migration = {
  id: 782,
  name: MIGRATION,
  up(ctx) {
    ctx.raw.exec(`DROP INDEX IF EXISTS "skills_name_idx";`)
    ctx.raw.exec(`DROP INDEX IF EXISTS "skill_edges_pair_idx";`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "skills_name_idx" ON "skills" ("name") WHERE "workspace_id" IS NULL;`,
    )
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "skills_name_scope_uq" ON "skills" ("workspace_id", "name") WHERE "workspace_id" IS NOT NULL;`,
    )
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "skill_edges_pair_idx" ON "skill_edges" ("from_skill_id", "to_skill_id") WHERE "workspace_id" IS NULL;`,
    )
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "skill_edges_pair_scope_uq" ON "skill_edges" ("workspace_id", "from_skill_id", "to_skill_id") WHERE "workspace_id" IS NOT NULL;`,
    )
  },
}
