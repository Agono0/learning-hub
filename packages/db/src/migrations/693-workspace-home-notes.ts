import type { Migration } from './runner'

/**
 * The workspace home note (spec 04.44 PGS-553): one admin-written note per workspace, shown on
 * every member's home until it expires or the person dismisses that note's id.
 *
 * Number 698, reserved for section 6 slice S6-AJ. Additive and idempotent.
 */
export const workspaceHomeNotesMigration: Migration = {
  id: 693,
  name: 'workspace-home-notes',
  up(ctx) {
    if (!ctx.hasTable('workspace_home_notes')) {
      ctx.raw.exec(
        `CREATE TABLE workspace_home_notes (
           workspace_id TEXT PRIMARY KEY NOT NULL,
           id TEXT NOT NULL,
           text TEXT NOT NULL,
           link TEXT,
           author_id TEXT NOT NULL,
           created_at INTEGER NOT NULL,
           expires_at INTEGER,
           show_to_guests INTEGER NOT NULL DEFAULT false
         )`,
      )
    }
  },
}
