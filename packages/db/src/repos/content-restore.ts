/**
 * Restoring a person's own content after they deleted it (#3811, REL-1906).
 *
 * The policy lives in `packages/core/src/deletion/restore-window.ts`; this module is the store it
 * runs against. It reads the pages a workspace has in its trash, asks the policy which of them may
 * come back, and re-applies each through `changeStoredPageTree`, which is the one restore path the
 * trash already uses: a second implementation would drift from the search-index flag and the link
 * rebuild that path keeps in the same transaction.
 *
 * Only pages are here. Decks, cards and notes carry no deletion record (see the deletion registry's
 * own note on those tables), so there is nothing for this module to read for them, and the response
 * says so rather than listing an empty result that reads like "you deleted nothing".
 */
import { and, eq, isNotNull } from 'drizzle-orm'
import {
  planContentRestore,
  type ContentRestorePlan,
  type DeletedContentRow,
  type NotRestored,
} from '@learning-hub/core/deletion/restore-window'
import { getDb, type LearningHubDB } from '../client'
import { workspacePages } from '../schema'
import { changeStoredPageTree } from './pages'

/** Every page this workspace has in its trash, with the deletion date the policy measures. */
export function deletedPagesInWorkspace(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): DeletedContentRow[] {
  return db
    .select({
      id: workspacePages.id,
      title: workspacePages.title,
      deletedAt: workspacePages.deletedAt,
      ownerRef: workspacePages.ownerPrincipalId,
    })
    .from(workspacePages)
    .where(and(eq(workspacePages.workspaceId, workspaceId), isNotNull(workspacePages.deletedAt)))
    .all()
    .map((row) => ({
      id: row.id,
      title: row.title,
      deletedAt: row.deletedAt as number,
      ownerRef: row.ownerRef ?? null,
    }))
}

/** What a restore would do, without doing it. */
export function planPageRestore(
  workspaceId: string,
  opts: { ids?: readonly string[]; now?: number; windowDays?: number } = {},
  db: LearningHubDB = getDb(),
): ContentRestorePlan {
  return planContentRestore({
    rows: deletedPagesInWorkspace(workspaceId, db),
    requestedIds: opts.ids,
    now: opts.now ?? Date.now(),
    windowDays: opts.windowDays,
  })
}

export interface PageRestoreOutcome {
  readonly restored: readonly DeletedContentRow[]
  readonly notRestored: readonly NotRestored[]
}

/**
 * Restore what the policy allows, one page at a time, and name every page that stayed in the trash
 * with the reason. A page the store refuses is reported as `restore-failed` with the store's own
 * words, not folded into a count.
 */
export function restoreDeletedPages(
  workspaceId: string,
  opts: { ids?: readonly string[]; now?: number; windowDays?: number } = {},
  db: LearningHubDB = getDb(),
): PageRestoreOutcome {
  const plan = planPageRestore(workspaceId, opts, db)
  const restored: DeletedContentRow[] = []
  const notRestored: NotRestored[] = [...plan.notRestored]
  for (const row of plan.restore) {
    try {
      changeStoredPageTree(row.id, workspaceId, { kind: 'restore' }, db)
      restored.push(row)
    } catch (error) {
      notRestored.push({
        id: row.id,
        title: row.title,
        reason: 'restore-failed',
        detail: error instanceof Error ? error.message : String(error),
      })
    }
  }
  return { restored, notRestored }
}
