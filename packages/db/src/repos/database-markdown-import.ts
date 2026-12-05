/**
 * DBS-306 storage side: Markdown files become rows in one transaction.
 *
 * Pass one inserts every row page with its body blocks. Pass two rebuilds the
 * page link index, which is what turns `[[Name]]` mentions that point at a file
 * imported later in the same batch into resolved links. The whole import is one
 * import run, so Undo import (DBS-314) removes it like any other.
 */
import { eq } from 'drizzle-orm'
import {
  defaultRegistry,
  importMarkdown,
  newBlockId,
  serializeBlock,
} from '@learning-hub/core/blocks/index'
import { between } from '@learning-hub/core/blocks/order'
import { createPage, type Page } from '@learning-hub/core/pages/index'
import {
  addProperty,
  dbAssert,
  planMarkdownImport,
  validateRow,
  FRONTMATTER_PROPERTY_NAME,
  type MarkdownFile,
} from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../client'
import { withTransaction } from '../transaction'
import {
  workspacePages,
  workspacePageBodies,
  databaseRows,
  databaseValues,
  databaseProperties,
} from '../schema'
import { getStoredDatabase, assertDatabaseEditable } from './databases'
import { recordImportRun } from './database-import-runs'
import { invalidatePageBlocks } from './blocks'
import { rebuildWorkspacePageLinks } from './page-links'

export function importStoredMarkdown(
  id: string,
  workspaceId: string,
  files: MarkdownFile[],
  fingerprint?: string,
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    let state = getStoredDatabase(id, workspaceId, handle)
    assertDatabaseEditable(state, handle)
    const plan = planMarkdownImport(state, files)
    if (fingerprint === undefined) return { committed: false, plan }
    dbAssert(
      fingerprint === plan.fingerprint,
      'stale_import',
      'Database or files changed. Preview again before importing.',
    )
    // Unmapped frontmatter needs somewhere to go: add the text property once.
    let holderId = plan.frontmatterPropertyId
    const createdProperties: string[] = []
    if (plan.needsFrontmatterProperty && !holderId) {
      holderId = newBlockId()
      state = addProperty(state, { id: holderId, name: FRONTMATTER_PROPERTY_NAME, type: 'text' })
      const p = state.properties.find((x) => x.id === holderId)!
      handle
        .insert(databaseProperties)
        .values({ ...p, databaseId: id })
        .run()
      createdProperties.push(holderId)
    }
    let pages = new Map<string, Page>(
      handle
        .select()
        .from(workspacePages)
        .where(eq(workspacePages.workspaceId, workspaceId))
        .all()
        .map((p) => [p.id, p]),
    )
    let position =
      [...state.rows].sort((a, b) => (a.position < b.position ? -1 : 1)).at(-1)?.position ?? null
    const now = Math.max(Date.now(), ...[...pages.values()].map((p) => p.updatedAt))
    const createdRowIds: string[] = []
    for (const incoming of plan.rows) {
      const change = createPage(
        pages,
        { workspaceId, parentId: state.pageId, kind: 'row', title: incoming.title },
        now,
      )
      const page = change.changed[0]
      pages = change.pages
      position = between(position, null)
      const values = { ...incoming.values }
      if (incoming.frontmatterText && holderId) values[holderId] = incoming.frontmatterText
      const row = {
        id: newBlockId(),
        pageId: page.id,
        title: page.title,
        values,
        position,
        createdAt: page.createdAt,
        updatedAt: page.updatedAt,
        deletedAt: null,
      }
      validateRow(row, state.properties)
      createdRowIds.push(row.id)
      handle.insert(workspacePages).values(page).run()
      // The existing Markdown reader owns body conversion; it never throws.
      const blocks = importMarkdown(defaultRegistry, incoming.body, {
        pageId: page.id,
        newId: newBlockId,
      }).blocks
      handle
        .insert(workspacePageBodies)
        .values({ pageId: page.id, blocks: blocks.map(serializeBlock), updatedAt: now })
        .run()
      invalidatePageBlocks(handle, page.id)
      handle
        .insert(databaseRows)
        .values({ id: row.id, databaseId: id, pageId: page.id, position })
        .run()
      for (const [propertyId, value] of Object.entries(row.values))
        if (value !== null)
          handle.insert(databaseValues).values({ rowId: row.id, propertyId, value }).run()
    }
    // Pass two: links between files resolve now that every page exists.
    rebuildWorkspacePageLinks(handle, workspaceId)
    const runId = recordImportRun(handle, {
      databaseId: id,
      workspaceId,
      source: 'markdown',
      createdDatabase: false,
      rowIds: createdRowIds,
      propertyIds: createdProperties,
      options: [],
      stamp: now,
    })
    return { committed: true, plan, runId }
  }, db)
}
