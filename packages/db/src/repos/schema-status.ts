/**
 * The database's own schema state, for the admin console (spec 15.09): the version the file is at,
 * the migrations it has recorded, and the steps this build's registry still holds that the file has
 * not run. Read-only — the runner owns writing `schema_migrations`, and nothing here applies one.
 */
import { desc } from 'drizzle-orm'
import { MIGRATIONS } from '../migrations'
import { getDb } from '../client'
import { schemaMigrations } from '../schema'

export interface AppliedMigration {
  readonly id: number
  readonly name: string
  readonly appliedAt: string
}

export interface SchemaStatus {
  /** Highest recorded migration id; 0 on a file the runner has never touched. */
  readonly version: number
  /** Highest id this build's registry carries. */
  readonly registryVersion: number
  readonly applied: AppliedMigration[]
  /** Registry steps the database has not recorded, in id order. */
  readonly pending: { id: number; name: string }[]
}

export function readSchemaStatus(): SchemaStatus {
  const applied = getDb()
    .select({
      id: schemaMigrations.id,
      name: schemaMigrations.name,
      appliedAt: schemaMigrations.appliedAt,
    })
    .from(schemaMigrations)
    .orderBy(desc(schemaMigrations.id))
    .all() as AppliedMigration[]
  const recorded = new Set(applied.map((m) => m.id))
  const pending = MIGRATIONS.filter((m) => !recorded.has(m.id)).map((m) => ({
    id: m.id,
    name: m.name,
  }))
  return {
    version: applied.length > 0 ? applied[0]!.id : 0,
    registryVersion: MIGRATIONS.reduce((max, m) => (m.id > max ? m.id : max), 0),
    applied,
    pending,
  }
}
