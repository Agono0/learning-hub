/** Split from schema.ts — // ─── Site block list and scene catalog (lane A6, spec 08 and 37) ──────────── */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'

// ─── Site block list and scene catalog (lane A6, spec 08 and 37) ────────────
// The block list is what the user maintains by hand outside a lock; the lock's
// allowlist stays the frozen authority while a session runs (LOK-101
// extension). Entries are stored normalized, so matching is a pure core
// function and never depends on what was typed.

/** One domain the user does not want to open (LOK-101 extension). */
export const focusBlocklist = table(
  'focus_blocklist',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    actorId: text('actor_id'),
    /** Normalized hostname, never a URL (parseBlockEntry). */
    pattern: text('pattern').notNull(),
    /** `suffix` covers subdomains, `host` is the exact hostname. */
    scope: text('scope').$type<'host' | 'suffix'>().notNull().default('suffix'),
    /** Optional note the blocked page shows back to the user. */
    note: text('note'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('focus_blocklist_pattern_install_uq')
      .on(t.pattern, t.scope)
      .where(sql`"workspace_id" IS NULL`),
    uniqueIndex('focus_blocklist_pattern_scope_uq')
      .on(t.workspaceId, t.pattern, t.scope)
      .where(sql`"workspace_id" IS NOT NULL`),
  ],
)
export type FocusBlocklistRow = typeof focusBlocklist.$inferSelect

/**
 * How often each blocked host was actually attempted. One row per host, so a
 * list of five hundred entries still reads in one query and the editor can put
 * the sites that cost the most time at the top.
 */
export const focusBlocklistHits = table(
  'focus_blocklist_hits',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The host that was attempted (normalized). */
    host: text('host').notNull(),
    /** The entry that blocked it, when one matched. */
    pattern: text('pattern'),
    /** Attempts counted so far. */
    hits: integer('hits').notNull().default(0),
    firstHitAt: text('first_hit_at').notNull(),
    lastHitAt: text('last_hit_at').notNull(),
  },
  (t) => [uniqueIndex('focus_blocklist_hits_host_uq').on(t.host)],
)
export type FocusBlocklistHitRow = typeof focusBlocklistHits.$inferSelect

/**
 * Append-only log of navigation decisions taken outside the extension worker
 * (web and native surfaces). The extension keeps its own friction rows; this
 * table is what makes a server-side decision auditable after the fact (LOK-703
 * adjacent), and it is never updated or deleted.
 */
export const focusNavigationDecisions = table(
  'focus_navigation_decisions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    host: text('host').notNull(),
    outcome: text('outcome').$type<'allow' | 'block'>().notNull(),
    reason: text('reason').notNull(),
    /** The block list entry responsible, when the block list decided. */
    pattern: text('pattern'),
    /** Which surface asked: web, extension or native. */
    source: text('source').notNull().default('web'),
    decidedAt: text('decided_at').notNull(),
  },
  (t) => [index('focus_navigation_decisions_time_idx').on(t.decidedAt)],
)
export type FocusNavigationDecisionRow = typeof focusNavigationDecisions.$inferSelect

/**
 * The scene a part of the day opens (AMB-1203). One row per slot, so moving a
 * boundary or clearing a slot is a single upsert rather than a document edit.
 */
export const sceneSlots = table(
  'scene_slots',
  {
    slot: text('slot').notNull(),
    /**
     * The workspace this slot belongs to. Required since 771 (#7052): a slot is one workspace's, so
     * the key is `(workspace_id, slot)` and binding a slot in one workspace cannot move another's.
     */
    workspaceId: text('workspace_id').notNull(),
    sceneId: text('scene_id'),
    /** Minutes from local midnight where the slot starts (AMB-1203 rule 1). */
    startMinute: integer('start_minute').notNull().default(360),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.slot] }),
    index('scene_slots_scene_idx').on(t.sceneId),
  ],
)
export type SceneSlotRow = typeof sceneSlots.$inferSelect

/**
 * Which scenes the list leaves out (spec 08 AMB-14100). A preference about the
 * list, not a property of the scene, so it lives beside the scene row rather
 * than inside the shareable scene document. One row per scene; `updatedAt` is
 * what makes the last write win across devices (AMB-14103).
 */
export const scenePrefs = table(
  'scene_prefs',
  {
    sceneId: text('scene_id').notNull(),
    /**
     * The workspace this hidden flag belongs to. Required since 771 (#7052): hiding a built-in in one
     * workspace must not hide it in another, so the key is `(workspace_id, scene_id)`.
     */
    workspaceId: text('workspace_id').notNull(),
    hidden: integer('hidden', { mode: 'boolean' }).notNull().default(false),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.sceneId] }),
    index('scene_prefs_hidden_idx').on(t.hidden),
  ],
)
export type ScenePrefRow = typeof scenePrefs.$inferSelect

/**
 * Saved mixer presets (AMB-103). Channels only — never the background or the
 * timer — so one preset applies across scenes. `sceneId` records the scene the
 * preset was captured from, for the "used in" line; it is not a foreign key,
 * because deleting a scene must not delete the preset.
 */
export const mixerPresets = table(
  'mixer_presets',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    channels: text('channels', { mode: 'json' })
      .$type<{ sound: string; volume: number; on: boolean; pan?: number; seed?: number }[]>()
      .notNull(),
    sceneId: text('scene_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('mixer_presets_created_idx').on(t.createdAt)],
)
export type MixerPresetRow = typeof mixerPresets.$inferSelect

/** Installed designer template packs (spec 06.05 DSG-400, migration 298). */
export const templatePacks = table(
  'template_packs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    packId: text('pack_id').notNull(),
    version: integer('version').notNull(),
    installedAt: text('installed_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('template_packs_pack_id_uq').on(t.packId)],
)

export type TemplatePackRow = typeof templatePacks.$inferSelect

/** Items a pack created, with the local id each became (spec 06.05 DSG-400, migration 298). */
export const templatePackItems = table(
  'template_pack_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    packId: text('pack_id').notNull(),
    itemId: text('item_id').notNull(),
    localId: text('local_id').notNull(),
    kind: text('kind').notNull(),
    direction: text('direction').notNull().default('ltr'),
    installedVersion: integer('installed_version').notNull(),
    /** 1 once the user edits the item, which makes an update skip it. */
    editedSinceInstall: integer('edited_since_install').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('template_pack_items_pack_item_uq').on(t.packId, t.itemId),
    index('template_pack_items_local_idx').on(t.localId),
  ],
)

// ─────────────────────────────────────────────────────────────────────────────
// Lane B4 — spec 39 file 08 (APT-801): analogy and apprenticeship progress.
// Additive block. One row per suite, device-local: the studios used to keep all
// of this in React state, so a reload lost the trace, the answers, the unlocked
// principles and the last scores. Migration 265 creates the same table on older
// databases. Do not extend this block with other lanes' tables.
// ─────────────────────────────────────────────────────────────────────────────
export const analogyProgress = table(
  'analogy_progress',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The suite the learner last worked on (an analogy suite or an apprenticeship path). */
    suiteId: text('suite_id').notNull(),
    /** Which studio wrote the row: 'analogy' or 'apprenticeship'. */
    surface: text('surface').notNull().default('analogy'),
    /** Renkl-Atkinson stage for the apprenticeship walkthrough, 1 to 6. */
    stage: integer('stage').notNull().default(1),
    /** The trace the learner was on, when the suite has traces. */
    traceId: text('trace_id'),
    /** Principle ids unlocked so far, in unlock order. */
    principleIds: text('principle_ids', { mode: 'json' }).$type<string[]>().notNull().default([]),
    /** Answers keyed by prompt or trace id, as the studio recorded them. */
    answers: text('answers', { mode: 'json' })
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    /** Last analogy-suite score (0 to 100), when that studio wrote the row. */
    analogyScore: integer('analogy_score'),
    /** Last apprenticeship composite score (0 to 100), when that studio wrote the row. */
    apprenticeshipScore: integer('apprenticeship_score'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('analogy_progress_suite_uq').on(t.suiteId)],
)
export type AnalogyProgressRow = typeof analogyProgress.$inferSelect
