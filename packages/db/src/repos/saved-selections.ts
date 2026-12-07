/**
 * Saved custom selections (spec 10.111 FDK-001). The rules live in
 * `@learning-hub/core/study-session/saved-selection`; this file stores the query under its name.
 *
 * Nothing here holds a card list: opening a selection recomputes its membership through
 * `runStudySession`, so the stored row can never disagree with the cards that exist now.
 */
import { asc, eq } from 'drizzle-orm'
import {
  cleanSelectionName,
  cleanSelectionQuery,
  type SelectionQuery,
} from '@learning-hub/core/study-session/saved-selection'
import { getDb, type LearningHubDB } from '../client'
import { savedSelections } from '../schema'

export interface SavedSelectionRow {
  id: number
  name: string
  query: SelectionQuery
  createdAt: string
  updatedAt: string
}

export function listSavedSelections(
  options: { database?: LearningHubDB } = {},
): SavedSelectionRow[] {
  const db = options.database ?? getDb()
  return db
    .select()
    .from(savedSelections)
    .orderBy(asc(savedSelections.name))
    .all() as SavedSelectionRow[]
}

export function getSavedSelection(
  id: number,
  options: { database?: LearningHubDB } = {},
): SavedSelectionRow | null {
  const db = options.database ?? getDb()
  const [row] = db.select().from(savedSelections).where(eq(savedSelections.id, id)).limit(1).all()
  return (row as SavedSelectionRow | undefined) ?? null
}

export function createSavedSelection(
  input: { name: unknown; query: unknown },
  options: { database?: LearningHubDB } = {},
): { ok: true; selection: SavedSelectionRow } | { ok: false; error: 'name' | 'duplicate' } {
  const db = options.database ?? getDb()
  const name = cleanSelectionName(input.name)
  if (!name) return { ok: false, error: 'name' }
  const existing = db.select().from(savedSelections).where(eq(savedSelections.name, name)).all()
  if (existing.length > 0) return { ok: false, error: 'duplicate' }
  const now = new Date().toISOString()
  const [row] = db
    .insert(savedSelections)
    // A saved query is the install's, not a workspace's: it names no content of its own.
    .values({
      workspaceId: null,
      name,
      query: cleanSelectionQuery(input.query),
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .all()
  return { ok: true, selection: row as SavedSelectionRow }
}

export function updateSavedSelection(
  id: number,
  patch: { name?: unknown; query?: unknown },
  options: { database?: LearningHubDB } = {},
): SavedSelectionRow | null {
  const db = options.database ?? getDb()
  const current = getSavedSelection(id, options)
  if (!current) return null
  const name = patch.name === undefined ? current.name : cleanSelectionName(patch.name)
  if (!name) return null
  const query = patch.query === undefined ? current.query : cleanSelectionQuery(patch.query)
  const [row] = db
    .update(savedSelections)
    .set({ name, query, updatedAt: new Date().toISOString() })
    .where(eq(savedSelections.id, id))
    .returning()
    .all()
  return (row as SavedSelectionRow | undefined) ?? null
}

export function deleteSavedSelection(
  id: number,
  options: { database?: LearningHubDB } = {},
): boolean {
  const db = options.database ?? getDb()
  const before = getSavedSelection(id, options)
  if (!before) return false
  db.delete(savedSelections).where(eq(savedSelections.id, id)).run()
  return true
}
