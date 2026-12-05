/**
 * Storage for the settings sync endpoint (SET-2, migration 696). The rules are
 * `@learning-hub/core/settings/sync-api`; this reads the newest write per setting and stores the
 * writes a plan accepted, in one transaction.
 */
import { and, eq } from 'drizzle-orm'
import type { SettingWrite } from '@learning-hub/core/state/sync'
import { getDb, type LearningHubDB } from '../client'
import { settingsSyncWrites } from '../schema'
import { withTransaction } from '../transaction'

/** Every stored write of one account, one per setting id. */
export function listSettingsSyncWrites(
  accountId: string,
  opts: { db?: LearningHubDB } = {},
): SettingWrite[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(settingsSyncWrites)
    .where(eq(settingsSyncWrites.accountId, accountId))
    .all()
    .map((row) => ({ device: row.device, key: row.key, value: row.value, at: row.at }))
}

/** Stores each write over the row for its id. All of them land or none. */
export function storeSettingsSyncWrites(
  accountId: string,
  writes: readonly SettingWrite[],
  opts: { db?: LearningHubDB } = {},
): void {
  if (writes.length === 0) return
  withTransaction((tx) => {
    for (const write of writes) {
      const row = {
        accountId,
        key: write.key,
        value: write.value,
        device: write.device,
        at: write.at,
      }
      ;(tx as unknown as LearningHubDB)
        .insert(settingsSyncWrites)
        .values(row)
        .onConflictDoUpdate({
          target: [settingsSyncWrites.accountId, settingsSyncWrites.key],
          set: { value: row.value, device: row.device, at: row.at },
        })
        .run()
    }
  }, opts.db)
}

/** Removes one account's log, for an account that is being deleted. */
export function clearSettingsSyncWrites(
  accountId: string,
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  db.delete(settingsSyncWrites)
    .where(and(eq(settingsSyncWrites.accountId, accountId)))
    .run()
}
