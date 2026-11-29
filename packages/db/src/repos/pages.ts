import { and, eq } from 'drizzle-orm'
import {
  defaultRegistry,
  newBlockId,
  toBlockMap,
  exportMarkdown,
  importMarkdown,
  serializeBlock,
} from '@learning-hub/core/blocks/index'
import {
  createPage,
  PageError,
  movePage,
  patchPage,
  restorePage,
  trashPage,
  pageInWorkspace,
  type Page,
  type PageChange,
  type PagePatch,
  type PageKind,
} from '@learning-hub/core/pages/index'
import { getDb, type LearningHubDB } from '../index'
import { workspacePages, workspacePageBodies, workspacePageAliases } from '../schema'
import { withTransaction } from '../transaction'
import { assertStoredWorkspace } from './workspaces'
import { rebuildWorkspacePageLinks, storedPageBacklinks } from './page-links'
import { getPageTree, invalidatePageBlocks, readPageBlocks, reuseBlockIds } from './blocks'

function pageMap(db: LearningHubDB, workspaceId: string) {
  assertStoredWorkspace(workspaceId, db)
  return new Map<string, Page>(
    db
      .select()
      .from(workspacePages)
      .where(eq(workspacePages.workspaceId, workspaceId))
      .all()
      .map((p) => [p.id, p]),
  )
}
function save(db: LearningHubDB, change: PageChange) {
  for (const page of change.changed)
    db.insert(workspacePages)
      .values(page)
      .onConflictDoUpdate({ target: workspacePages.id, set: page })
      .run()
}
export function listStoredPages(
  workspaceId: string,
  includeDeleted = false,
  db: LearningHubDB = getDb(),
) {
  return [...pageMap(db, workspaceId).values()].filter(
    (p) => includeDeleted || p.deletedAt === null,
  )
}
/** Workspace scope is validated before title matching; deleted rows are never returned. */
export function searchStoredPages(workspaceId: string, query: string, db: LearningHubDB = getDb()) {
  if (typeof query !== 'string' || query.length > 4096)
    throw new PageError('invalid_query', 'Page search must fit within 4096 characters')
  const term = query.trim().normalize('NFC').toLocaleLowerCase()
  return listStoredPages(workspaceId, false, db)
    .filter((p) => p.title.normalize('NFC').toLocaleLowerCase().includes(term))
    .slice(0, 200)
}
export function getStoredPage(id: string, workspaceId: string, db: LearningHubDB = getDb()) {
  const pages = pageMap(db, workspaceId)
  let resolved = id
  if (!pages.has(resolved)) {
    const alias = db
      .select()
      .from(workspacePageAliases)
      .where(
        and(eq(workspacePageAliases.workspaceId, workspaceId), eq(workspacePageAliases.alias, id)),
      )
      .get()
    if (alias) resolved = alias.pageId
  }
  const page = pageInWorkspace(pages, resolved, workspaceId, true)
  const row = db
    .select()
    .from(workspacePageBodies)
    .where(eq(workspacePageBodies.pageId, page.id))
    .get()
  let markdown = '',
    bodyError: string | null = null
  try {
    if (!row || !Array.isArray(row.blocks)) bodyError = 'Page body is unavailable'
    else
      markdown = exportMarkdown(
        defaultRegistry,
        // Reads the block rows, copying the JSON body into rows first if this page has none yet.
        toBlockMap(getPageTree(page.id, { includeDeleted: true, db })),
      )
  } catch {
    bodyError = 'Page body could not be read'
  }
  const alias = db
    .select()
    .from(workspacePageAliases)
    .where(
      and(
        eq(workspacePageAliases.workspaceId, workspaceId),
        eq(workspacePageAliases.pageId, page.id),
      ),
    )
    .all()
    .find((a) => a.legacyNoteId !== null)
  return {
    page,
    markdown,
    bodyError,
    legacyContent: row?.legacyContent ?? null,
    legacyNoteId: alias?.legacyNoteId ?? null,
    backlinks: storedPageBacklinks(page.id, workspaceId, db),
  }
}
export function createStoredPage(
  input: {
    workspaceId: string
    id?: string
    parentId?: string | null
    title?: string
    markdown?: string
    kind?: PageKind
    properties?: Record<string, unknown>
  },
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const change = createPage(pageMap(handle, input.workspaceId), input)
    save(handle, change)
    const page = change.changed[0]
    const blocks = importMarkdown(defaultRegistry, input.markdown ?? '', {
      pageId: page.id,
      newId: newBlockId,
    }).blocks
    tx.insert(workspacePageBodies)
      .values({ pageId: page.id, blocks: blocks.map(serializeBlock), updatedAt: page.updatedAt })
      .run()
    invalidatePageBlocks(handle, page.id)
    rebuildWorkspacePageLinks(handle, input.workspaceId)
    return page
  }, db)
}
export function updateStoredPage(
  id: string,
  workspaceId: string,
  input: PagePatch & { markdown?: string },
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const { markdown, ...metadata } = input
    // Imported snapshots stay read-only. The legacy note remains authoritative.
    const imported = tx
      .select()
      .from(workspacePageAliases)
      .where(
        and(eq(workspacePageAliases.workspaceId, workspaceId), eq(workspacePageAliases.pageId, id)),
      )
      .all()
      .some((a) => a.legacyNoteId !== null)
    if (imported)
      throw new PageError(
        'read_only_snapshot',
        'Imported note snapshots are read-only; edit the original note',
      )
    const pages = pageMap(handle, workspaceId)
    // Body edits must pass the lock check before an accompanying unlock is applied.
    if (markdown !== undefined) patchPage(pages, id, workspaceId, {})
    const change = patchPage(pages, id, workspaceId, metadata)
    save(handle, change)
    if (markdown !== undefined) {
      // A Markdown save keeps the id of every block that is unchanged (same type, text and ordinal),
      // so workspace_page_links.source_block_id and block permalinks survive an edit.
      const imported = importMarkdown(defaultRegistry, markdown, {
        pageId: id,
        newId: newBlockId,
      }).blocks
      const blocks = reuseBlockIds(readPageBlocks(id, handle), imported).map(serializeBlock)
      tx.insert(workspacePageBodies)
        .values({ pageId: id, blocks, updatedAt: Date.now() })
        .onConflictDoUpdate({
          target: workspacePageBodies.pageId,
          set: { blocks, updatedAt: Date.now() },
        })
        .run()
      invalidatePageBlocks(handle, id)
    }
    rebuildWorkspacePageLinks(handle, workspaceId)
    return change.changed[0]
  }, db)
}
export function changeStoredPageTree(
  id: string,
  workspaceId: string,
  action:
    | { kind: 'move'; parentId: string | null; index?: number }
    | { kind: 'trash' }
    | { kind: 'restore' },
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB,
      pages = pageMap(handle, workspaceId)
    const change =
      action.kind === 'move'
        ? movePage(pages, id, workspaceId, action.parentId, action.index)
        : action.kind === 'trash'
          ? trashPage(pages, id, workspaceId)
          : restorePage(pages, id, workspaceId)
    save(handle, change)
    rebuildWorkspacePageLinks(handle, workspaceId)
    return {
      page: change.pages.get(id)!,
      missingParentId: 'missingParentId' in change ? change.missingParentId : null,
    }
  }, db)
}
