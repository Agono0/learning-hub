/**
 * The workspace's new page rules (spec 04 PGS-122, PGS-870). The rules themselves live in
 * `core/pages/new-page.ts`; this reads and writes the row they come from. A workspace that never set
 * one reads the core default, and a value of the wrong shape is ignored rather than trusted.
 */
import { eq } from 'drizzle-orm'
import {
  DEFAULT_NEW_PAGE_SETTINGS,
  readNewPageSettings,
  type NewPageSettings,
} from '@learning-hub/core/pages/new-page'
import { getDb, type LearningHubDB } from '../client'
import { noteSystemSettings } from '../schema'

/** The stored rules of one workspace. Never throws for a workspace with no row. */
export function getNewPageSettings(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): NewPageSettings {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(noteSystemSettings)
    .where(eq(noteSystemSettings.workspaceId, workspaceId))
    .get()
  if (!row) return { ...DEFAULT_NEW_PAGE_SETTINGS }
  return readNewPageSettings([
    { key: 'pages.new.default-parent', value: row.defaultParentId ?? null },
    { key: 'pages.new.title-template', value: row.titleTemplate ?? '' },
    { key: 'pages.new.default-template', value: row.defaultTemplateId ?? null },
    { key: 'pages.new.autofocus-title', value: row.autofocusTitle ?? true },
    { key: 'pages.new.auto-cards', value: row.autoCards ?? null },
  ])
}

/**
 * Write the rules a caller changed. A key left out keeps its stored value; `null` clears it back to
 * the default. The row is created when the workspace has none yet.
 */
export function setNewPageSettings(
  workspaceId: string,
  patch: Partial<NewPageSettings>,
  opts: { db?: LearningHubDB; now?: number } = {},
): NewPageSettings {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const changed = {
    ...(patch.defaultParentId !== undefined ? { defaultParentId: patch.defaultParentId } : {}),
    ...(patch.titleTemplate !== undefined ? { titleTemplate: patch.titleTemplate } : {}),
    ...(patch.defaultTemplateId !== undefined
      ? { defaultTemplateId: patch.defaultTemplateId }
      : {}),
    ...(patch.autofocusTitle !== undefined ? { autofocusTitle: patch.autofocusTitle } : {}),
    ...(patch.autoCards !== undefined ? { autoCards: patch.autoCards } : {}),
  }
  db.insert(noteSystemSettings)
    .values({ workspaceId, tagsIndexedAt: null, updatedAt: now, ...changed })
    .onConflictDoUpdate({
      target: noteSystemSettings.workspaceId,
      set: { updatedAt: now, ...changed },
    })
    .run()
  return getNewPageSettings(workspaceId, { db })
}
