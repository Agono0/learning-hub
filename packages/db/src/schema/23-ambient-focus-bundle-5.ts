/** Split from schema.ts — // ─── Ambient focus (bundle 5) ─────────────────────────────────────────────── */

import { sqliteTable as table, index, integer, primaryKey, text } from 'drizzle-orm/sqlite-core'
import type { Scene } from '@learning-hub/core/ambient/scene'

// ─── Ambient focus (bundle 5) ───────────────────────────────────────────────

/**
 * Saved ambient scenes (AMB-001.2). The whole scene document (background,
 * overlays, mixer, timer, layout and theme refs - core `Scene`, schema v1)
 * is stored as one JSON document; id and name are lifted into columns for
 * listing and sync. Soft-deleted (`deletedAt`) so tombstones sync.
 */
export const scenes = table(
  'scenes',
  {
    /**
     * Scene id from the document (nanoid/ulid), stable across devices. Not the key on its own since
     * 771 (#7052): a built-in scene is one row per workspace, so the key is `(workspace_id, id)` and
     * the id stays the same string in every workspace it is seeded into.
     */
    id: text('id').notNull(),
    name: text('name').notNull(),
    /** Full scene document, validated by `validateScene` in core (64 KB cap). */
    document: text('document', { mode: 'json' }).$type<Scene>().notNull(),
    /** Built-in scenes ship with the app and cannot be deleted, only hidden. */
    builtIn: integer('built_in', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
    /** The workspace that owns this scene (#6955). No foreign key: `'local'` is the install's own id. */
    workspaceId: text('workspace_id').notNull(),
    /** Catalog position (AMB-1206 rule 3); ties break by id. */
    sortOrder: integer('sort_order').notNull().default(0),
    /** Last time the user opened this scene, for the picker's recent row. */
    lastUsedAt: text('last_used_at'),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    index('scenes_updated_idx').on(t.updatedAt),
    index('scenes_sort_idx').on(t.sortOrder),
  ],
)
