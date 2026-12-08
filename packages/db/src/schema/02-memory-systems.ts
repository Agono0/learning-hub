/** Split from schema.ts — // ─── Memory systems ───────────────────────────────────────────────────────── */

import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

// ─── Memory systems ─────────────────────────────────────────────────────────

export const palaces = table('palaces', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: text('workspace_id'),
  name: text('name').notNull(),
  description: text('description'),
  layout: text('layout', { mode: 'json' }).$type<{ rooms: { name: string; emoji: string }[] }>(),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Memory-palace loci: one named object per room slot, optionally card-linked. */
export const palaceItems = table(
  'palace_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    palaceId: integer('palace_id')
      .notNull()
      .references(() => palaces.id, { onDelete: 'cascade' }),
    lociIndex: integer('loci_index').notNull(),
    name: text('name').notNull(), // the object at this locus
    vividImage: text('vivid_image'), // user's encoded image description
    cardId: integer('card_id'),
  },
  (t) => [index('palace_items_palace_idx').on(t.palaceId)],
)

/** Major system / PAO code tables (user-configurable, seeded with defaults). */
export const mnemonicTables = table(
  'mnemonic_tables',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind').notNull(), // 'major' | 'pao' | 'dominic'
    code: text('code').notNull(), // e.g. '35' or '07'
    person: text('person'),
    action: text('action'),
    object: text('object'),
    word: text('word'),
    image: text('image'),
  },
  (t) => [uniqueIndex('mnemonic_kind_code_idx').on(t.kind, t.code)],
)
