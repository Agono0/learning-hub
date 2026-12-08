/**
 * The rows the library search reads (SRCH-1): documents, highlights with their notes, and the attachment rows of the
 * page index. Plain reads, no matching: the rules and the folding live in `@learning-hub/core/search`.
 */
import { asc, eq } from 'drizzle-orm'
import type { AttachmentRow, DocumentRow, HighlightRow } from '@learning-hub/core/search/unified'
import { getDb, type LearningHubDB } from '../client'
import { highlights, pageSearchIndex, sitePages, sources } from '../schema'
import { listStoredPages } from './pages'
import { installScopeMatches } from './install-scope'

type Opts = { db?: LearningHubDB }

/**
 * The workspace a document or highlight read is scoped to.
 *
 * Required, like the source reads themselves. A highlight has no workspace column of its own: the
 * join to its source is the only thing standing between two workspaces, which is why the filter is
 * on that join and not optional.
 */
type ScopedOpts = { workspaceId: string | null; db?: LearningHubDB }

/** The most documents one search reads, so a very large shelf cannot make a keystroke expensive. */
export const MAX_SEARCH_DOCUMENTS = 5000

export function listSearchableDocuments(opts: ScopedOpts): DocumentRow[] {
  const db = opts.db ?? getDb()
  return db
    .select({
      id: sources.id,
      title: sources.title,
      body: sources.content,
      kind: sources.kind,
      addedAt: sources.addedAt,
    })
    .from(sources)
    .where(installScopeMatches(sources.workspaceId, opts.workspaceId))
    .orderBy(asc(sources.id))
    .limit(MAX_SEARCH_DOCUMENTS)
    .all()
    .map((row) => ({ ...row, id: String(row.id), author: null }))
}

export function listSearchableHighlights(opts: ScopedOpts): HighlightRow[] {
  const db = opts.db ?? getDb()
  return db
    .select({
      id: highlights.id,
      documentId: highlights.sourceId,
      documentTitle: sources.title,
      documentKind: sources.kind,
      text: highlights.text,
      note: highlights.note,
      triaged: highlights.triaged,
      createdAt: highlights.createdAt,
    })
    .from(highlights)
    .innerJoin(sources, eq(sources.id, highlights.sourceId))
    .where(installScopeMatches(sources.workspaceId, opts.workspaceId))
    .orderBy(asc(highlights.id))
    .all()
    .map((row) => ({
      ...row,
      id: String(row.id),
      documentId: String(row.documentId),
      promptId: null,
      needsReanchor: false,
    }))
}

/** Attachment rows of one workspace's index, with the title of the page each sits on. Trash only when asked. */
export function listAttachmentIndexRows(
  input: { workspaceId: string | null; siteId?: string; includeTrash?: boolean },
  opts: Opts = {},
): AttachmentRow[] {
  const db = opts.db ?? getDb()
  const titles = new Map(listStoredPages(input.workspaceId, true, db).map((p) => [p.id, p.title]))
  const sitePageIds =
    input.siteId === undefined
      ? null
      : new Set(
          db
            .select({ pageId: sitePages.pageId })
            .from(sitePages)
            .where(eq(sitePages.siteId, input.siteId))
            .all()
            .map((row) => row.pageId),
        )
  return db
    .select()
    .from(pageSearchIndex)
    .where(installScopeMatches(pageSearchIndex.workspaceId, input.workspaceId))
    .all()
    .filter((row) => row.kind === 'attachment')
    .filter((row) => (input.includeTrash === true ? true : !row.trashed))
    .filter((row) => (sitePageIds === null ? true : sitePageIds.has(row.pageId)))
    .filter((row) => titles.has(row.pageId))
    .map((row) => ({
      pageId: row.pageId,
      pageTitle: titles.get(row.pageId) as string,
      blockId: row.blockId,
      text: row.text,
      trashed: row.trashed,
    }))
}
