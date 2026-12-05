/**
 * Suggestion mode rows (spec 04 PGS-314). The grouping, stale and accept rules live in
 * `@learning-hub/core/comments/suggestions`; this file stores the proposals and their state.
 */
import { and, asc, eq, inArray } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { pageSuggestions } from '../schema'

export type SuggestionStateRow = 'open' | 'accepted' | 'rejected' | 'stale'

export interface PageSuggestionRecord {
  id: string
  workspaceId: string
  pageId: string
  blockId: string
  kind: 'insert' | 'delete' | 'replace'
  payload: {
    startOffset: number
    endOffset: number
    text: string
    /** Set on a replace only: the text that takes the struck range's place. */
    replacement?: string
  }
  createdBy: string
  createdAt: number
  updatedAt: number
  state: SuggestionStateRow
  decidedBy: string | null
  decidedAt: number | null
  baseRevision: number
}

const toRecord = (row: typeof pageSuggestions.$inferSelect): PageSuggestionRecord => ({
  id: row.id,
  workspaceId: row.workspaceId,
  pageId: row.pageId,
  blockId: row.blockId,
  kind: row.kind,
  payload: row.payload,
  createdBy: row.createdBy,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  state: row.state,
  decidedBy: row.decidedBy,
  decidedAt: row.decidedAt,
  baseRevision: row.baseRevision,
})

export function createPageSuggestion(
  input: Omit<
    PageSuggestionRecord,
    'createdAt' | 'updatedAt' | 'state' | 'decidedBy' | 'decidedAt'
  >,
  opts: { db?: LearningHubDB; now?: number } = {},
): PageSuggestionRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const [row] = db
    .insert(pageSuggestions)
    .values({
      id: input.id,
      workspaceId: input.workspaceId,
      pageId: input.pageId,
      blockId: input.blockId,
      kind: input.kind,
      payload: input.payload,
      createdBy: input.createdBy,
      createdAt: now,
      updatedAt: now,
      state: 'open',
      decidedBy: null,
      decidedAt: null,
      baseRevision: input.baseRevision,
    })
    .returning()
    .all()
  if (!row) throw new Error('suggestion insert returned no row')
  return toRecord(row)
}

export function listPageSuggestions(
  pageId: string,
  opts: { db?: LearningHubDB; states?: readonly SuggestionStateRow[] } = {},
): PageSuggestionRecord[] {
  const db = opts.db ?? getDb()
  const where = opts.states?.length
    ? and(eq(pageSuggestions.pageId, pageId), inArray(pageSuggestions.state, [...opts.states]))
    : eq(pageSuggestions.pageId, pageId)
  return db
    .select()
    .from(pageSuggestions)
    .where(where)
    .orderBy(asc(pageSuggestions.createdAt))
    .all()
    .map(toRecord)
}

export function extendPageSuggestionText(
  input: { id: string; text: string; endOffset?: number },
  opts: { db?: LearningHubDB; now?: number } = {},
): PageSuggestionRecord | null {
  const db = opts.db ?? getDb()
  const existing = db
    .select()
    .from(pageSuggestions)
    .where(eq(pageSuggestions.id, input.id))
    .all()[0]
  if (!existing) return null
  const payload = {
    ...existing.payload,
    text: input.text,
    endOffset: input.endOffset ?? existing.payload.endOffset,
  }
  const [row] = db
    .update(pageSuggestions)
    .set({ payload, updatedAt: opts.now ?? Date.now() })
    .where(and(eq(pageSuggestions.id, input.id), eq(pageSuggestions.state, 'open')))
    .returning()
    .all()
  return row ? toRecord(row) : null
}

export function decidePageSuggestion(
  input: { id: string; actorId: string; action: 'accept' | 'reject' },
  opts: { db?: LearningHubDB; now?: number } = {},
): PageSuggestionRecord | null {
  const db = opts.db ?? getDb()
  const [row] = db
    .update(pageSuggestions)
    .set({
      state: input.action === 'accept' ? 'accepted' : 'rejected',
      decidedBy: input.actorId,
      decidedAt: opts.now ?? Date.now(),
    })
    .where(and(eq(pageSuggestions.id, input.id), eq(pageSuggestions.state, 'open')))
    .returning()
    .all()
  return row ? toRecord(row) : null
}

export function markPageSuggestionsStale(
  ids: readonly string[],
  opts: { db?: LearningHubDB } = {},
): number {
  if (ids.length === 0) return 0
  const db = opts.db ?? getDb()
  const result = db
    .update(pageSuggestions)
    .set({ state: 'stale' })
    .where(and(inArray(pageSuggestions.id, [...ids]), eq(pageSuggestions.state, 'open')))
    .run()
  return result.changes
}

export function rebasePageSuggestion(
  input: { id: string; startOffset: number; endOffset: number },
  opts: { db?: LearningHubDB; now?: number } = {},
): PageSuggestionRecord | null {
  const db = opts.db ?? getDb()
  const existing = db
    .select()
    .from(pageSuggestions)
    .where(eq(pageSuggestions.id, input.id))
    .all()[0]
  if (!existing) return null
  const [row] = db
    .update(pageSuggestions)
    .set({
      payload: { ...existing.payload, startOffset: input.startOffset, endOffset: input.endOffset },
      state: 'open',
      baseRevision: existing.baseRevision + 1,
      updatedAt: opts.now ?? Date.now(),
    })
    .where(eq(pageSuggestions.id, input.id))
    .returning()
    .all()
  return row ? toRecord(row) : null
}
