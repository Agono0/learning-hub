/** Split from schema.ts — // ─── Shared material and copyright (lane L9, migration 149) ───────────────── */

import { sqliteTable as table, index, integer, text } from 'drizzle-orm/sqlite-core'

// ─── Shared material and copyright (lane L9, migration 149) ─────────────────

/** The licence an author states when publishing, shown as they wrote it (SOC-504). */
export const libraryLicences = table('library_licences', {
  itemId: text('item_id').primaryKey(),
  author: text('author').notNull(),
  rightsConfirmed: integer('rights_confirmed', { mode: 'boolean' }).notNull(),
  licence: text('licence'),
  at: integer('at').notNull(),
})
export type LibraryLicenceRow = typeof libraryLicences.$inferSelect

/** A copyright report and its takedown state, with the one response an author may attach. */
export const libraryTakedowns = table(
  'library_takedowns',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id').notNull(),
    guildId: integer('guild_id').notNull(),
    reporter: text('reporter').notNull(),
    originalWork: text('original_work').notNull(),
    relationship: text('relationship').notNull(),
    body: text('body'),
    state: text('state').$type<'reported' | 'taken_down' | 'restored'>().notNull(),
    authorResponse: text('author_response'),
    decidedBy: text('decided_by'),
    createdAt: integer('created_at').notNull(),
    decidedAt: integer('decided_at'),
  },
  (t) => [
    index('library_takedowns_item_idx').on(t.itemId, t.state),
    index('library_takedowns_guild_idx').on(t.guildId, t.state),
  ],
)
export type LibraryTakedownRow = typeof libraryTakedowns.$inferSelect
