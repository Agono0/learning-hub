/** Split from schema.ts — // ─── Upload quarantine (spec 11.55, migration 089) ────────────────────────── */

import { sqliteTable as table, index, text } from 'drizzle-orm/sqlite-core'

// ─── Upload quarantine (spec 11.55, migration 089) ──────────────────────────

/**
 * The scan state of one uploaded file (PRM-590 to PRM-593). Every upload starts pending and only
 * a clean result lets it be served; the transitions array is the recorded history.
 */
export const fileScanStates = table(
  'file_scan_states',
  {
    fileId: text('file_id').primaryKey(),
    workspaceId: text('workspace_id'),
    /** 'pending' | 'clean' | 'blocked' | 'unscannable'. */
    state: text('state').$type<'pending' | 'clean' | 'blocked' | 'unscannable'>().notNull(),
    queuedAt: text('queued_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    /** Oldest first: the queue entry, then each result (PRM-590 rule 7). */
    transitions: text('transitions', { mode: 'json' }).$type<unknown[]>().notNull(),
    reason: text('reason'),
  },
  (t) => [
    index('file_scan_states_state_idx').on(t.state, t.queuedAt),
    index('file_scan_states_ws_idx').on(t.workspaceId),
  ],
)
export type FileScanStateRow = typeof fileScanStates.$inferSelect
