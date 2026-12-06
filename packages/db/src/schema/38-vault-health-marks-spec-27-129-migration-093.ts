/** Split from schema.ts — // ─── Vault health marks (spec 27.129, migration 093) ──────────────────────── */

import { sqliteTable as table, index, text } from 'drizzle-orm/sqlite-core'

// ─── Vault health marks (spec 27.129, migration 093) ────────────────────────

/**
 * A group of items sharing a secret that the person accepted (ENC-1229 rule 5). The row holds the
 * item ids and the group key and never a value, a hash or a hint of one.
 */
export const vaultHealthMarks = table(
  'vault_health_marks',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    /** The sorted item ids joined with a bar, which is also the key the check compares. */
    groupKey: text('group_key').notNull(),
    itemIds: text('item_ids', { mode: 'json' }).$type<string[]>().notNull(),
    acceptedAt: text('accepted_at').notNull(),
  },
  (t) => [index('vault_health_marks_ws_idx').on(t.workspaceId, t.groupKey)],
)
export type VaultHealthMarkRow = typeof vaultHealthMarks.$inferSelect
