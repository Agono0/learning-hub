/** Split from schema.ts — // ─── Infrastructure ───────────────────────────────────────────────────────── */

import { sqliteTable as table, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

// ─── Infrastructure ─────────────────────────────────────────────────────────

/**
 * One saved study plan (M4 planner): the computed weekly template is stored so
 * it survives restarts and can be exported to calendar files. Regenerated
 * (upserted) whenever the learner rebuilds the plan; there is no history.
 */
/**
 * Web-push subscriptions (migration 020): browser push endpoints for the
 * reminder engine. One row per browser subscription; endpoints are unique.
 */
export const pushSubscriptions = table('push_subscriptions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  endpoint: text('endpoint').notNull().unique(),
  keysJson: text('keys_json', { mode: 'json' }).$type<Record<string, string>>().notNull(),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

export const studyPlans = table('study_plans', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  /** minutes of study planned per week */
  weeklyMinutes: integer('weekly_minutes').notNull(),
  /** day of week rested (0=Sun … 6=Sat); null = no rest day */
  restDay: integer('rest_day'),
  /** the full weekly template: { weeks, blocks: [{day, minutes, courseId, label}] } */
  plan: text('plan', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * Applied schema migrations (see ./migrations). Declared here so drizzle-kit
 * push keeps the table; the runner creates it with identical DDL.
 */
export const schemaMigrations = table('schema_migrations', {
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
  appliedAt: text('applied_at').notNull(),
})

/**
 * Synced deletion tombstones so non-destructive multi-device merge (`mergeBackup`)
 * does not resurrect intentionally deleted user entities.
 */
export const syncTombstones = table(
  'sync_tombstones',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    tableName: text('table_name').notNull(),
    recordKey: text('record_key').notNull(),
    deletedAt: text('deleted_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('sync_tombstones_key_idx').on(t.tableName, t.recordKey)],
)

/**
 * Device-local cloud sync configuration & credentials.
 *
 * SECURITY INVARIANT: `backupAll`, `restoreAll`, and `mergeBackup` NEVER export
 * or overwrite `sync_configs` rows — OAuth tokens, GitHub PATs, WebDAV passwords,
 * and E2EE passphrases never leave the local device.
 */
export const syncConfigs = table('sync_configs', {
  id: text('id').primaryKey().default('default'),
  provider: text('provider').notNull().default('none'), // none|dropbox|github|gdrive|webdav
  configJson: text('config_json').notNull().default('{}'),
  encryptionEnabled: integer('encryption_enabled', { mode: 'boolean' }).notNull().default(false),
  passphrase: text('passphrase'),
  lastSyncedAt: text('last_synced_at'),
  lastSyncRevision: text('last_sync_revision'),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})
