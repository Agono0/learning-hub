import { eq, and } from 'drizzle-orm'
import { newBlockId } from '@learning-hub/core/blocks/index'
import {
  planBulkRows,
  planBulkUndo,
  type BulkRowsInput,
  type BulkRowsPlan,
} from '@learning-hub/core/databases/bulk-rows'
import { dbAssert } from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../index'
import { withTransaction } from '../transaction'
import { workspacePages, databaseValues } from '../schema'
import { getStoredDatabase, assertDatabaseEditable } from './databases'
import { rebuildWorkspacePageLinks } from './page-links'

interface Receipt {
  databaseId: string
  workspaceId: string
  input: BulkRowsInput
  patches: BulkRowsPlan['patches']
  expiresAt: number
  db: LearningHubDB
}
// Local process/session only. Restart drops undo, ordinary page trash remains recoverable.
const receipts = new Map<string, Receipt>()
function prune(now: number) {
  for (const [id, r] of receipts) if (r.expiresAt <= now) receipts.delete(id)
  while (receipts.size > 200) receipts.delete(receipts.keys().next().value!)
}
function pageMap(id: string, db: LearningHubDB) {
  return new Map(
    db
      .select()
      .from(workspacePages)
      .where(eq(workspacePages.workspaceId, id))
      .all()
      .map((p) => [p.id, p]),
  )
}
function persist(plan: BulkRowsPlan, db: LearningHubDB) {
  for (const patch of plan.patches) {
    for (const page of patch.afterPages)
      db.update(workspacePages)
        .set(page)
        .where(
          and(eq(workspacePages.id, page.id), eq(workspacePages.workspaceId, page.workspaceId)),
        )
        .run()
    if (patch.cell) {
      if (patch.cell.title) continue
      if (patch.cell.after === null) {
        db.delete(databaseValues)
          .where(
            and(
              eq(databaseValues.rowId, patch.rowId),
              eq(databaseValues.propertyId, patch.cell.propertyId),
            ),
          )
          .run()
        continue
      }
      db.insert(databaseValues)
        .values({ rowId: patch.rowId, propertyId: patch.cell.propertyId, value: patch.cell.after })
        .onConflictDoUpdate({
          target: [databaseValues.rowId, databaseValues.propertyId],
          set: { value: patch.cell.after },
        })
        .run()
    }
  }
}
export function bulkStoredRows(
  id: string,
  workspaceId: string,
  input: BulkRowsInput,
  fingerprint?: string,
  db: LearningHubDB = getDb(),
) {
  const result = withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB,
      state = getStoredDatabase(id, workspaceId, handle)
    assertDatabaseEditable(state, handle)
    const pages = pageMap(workspaceId, handle),
      now = [...pages.values()].reduce(
        (latest, page) => Math.max(latest, page.updatedAt),
        Date.now(),
      )
    const plan = planBulkRows(state, pages, input, now)
    if (fingerprint === undefined)
      return { committed: false, plan, undoToken: null as string | null }
    dbAssert(
      plan.fingerprint === fingerprint,
      'stale_bulk',
      'Rows or settings changed. Preview again.',
    )
    persist(plan, handle)
    rebuildWorkspacePageLinks(handle, workspaceId)
    return { committed: true, plan, undoToken: plan.patches.length ? newBlockId() : null }
  }, db)
  if (result.undoToken) {
    prune(Date.now())
    const sameDatabase = [...receipts].filter(
      ([, r]) => r.db === db && r.databaseId === id && r.workspaceId === workspaceId,
    )
    for (const [token] of sameDatabase.slice(0, Math.max(0, sameDatabase.length - 49)))
      receipts.delete(token)
    receipts.set(result.undoToken, {
      databaseId: id,
      workspaceId,
      input: structuredClone(input),
      patches: structuredClone(result.plan.patches),
      expiresAt: Date.now() + 7 * 86400000,
      db,
    })
    prune(Date.now())
  }
  return result
}
export function undoStoredBulk(
  id: string,
  workspaceId: string,
  token: string,
  db: LearningHubDB = getDb(),
) {
  prune(Date.now())
  const receipt = receipts.get(token)
  dbAssert(
    receipt &&
      receipt.databaseId === id &&
      receipt.workspaceId === workspaceId &&
      receipt.db === db,
    'undo_unavailable',
    'Undo is unavailable after restart, expiry or a different collection',
  )
  const plan = withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB,
      state = getStoredDatabase(id, workspaceId, handle)
    assertDatabaseEditable(state, handle)
    const pages = pageMap(workspaceId, handle)
    const plan = planBulkUndo(
      state,
      pages,
      receipt,
      [...pages.values()].reduce((latest, page) => Math.max(latest, page.updatedAt), Date.now()),
    )
    persist(plan, handle)
    rebuildWorkspacePageLinks(handle, workspaceId)
    return plan
  }, db)
  receipts.delete(token)
  return { committed: true, plan, undoToken: null }
}
export function listStoredDatabaseTrash(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
) {
  const state = getStoredDatabase(id, workspaceId, db)
  return state.rows
    .filter((r) => r.deletedAt !== null)
    .slice(0, 100)
    .map(({ id, title, deletedAt }) => ({ id, title, deletedAt }))
}
