/** Split from schema.ts — // ─── Dual coding sketches (spec 45, migration 131) ────────────────────────── */

import { sqliteTable as table, index, integer, text } from 'drizzle-orm/sqlite-core'

// ─── Dual coding sketches (spec 45, migration 131) ──────────────────────────

/** The drawing saved with a dual coded card. Device-local (sync.ts SKIP_TABLES). */
export const dualCodingSketches = table(
  'dual_coding_sketches',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardId: integer('card_id'),
    concept: text('concept').notNull(),
    elements: text('elements', { mode: 'json' }).$type<unknown[]>().notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('dual_coding_sketches_card_idx').on(t.cardId)],
)
export type DualCodingSketchRow = typeof dualCodingSketches.$inferSelect
