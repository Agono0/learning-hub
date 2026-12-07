/**
 * Restoring a person's own content after they deleted it (#3811, REL-1906).
 *
 * The policy lives in `packages/core/src/deletion/restore-window.ts`; this module is the store it
 * runs against. It reads the pages the requester put in the trash, asks the policy which of them may
 * come back, and re-applies each through `changeStoredPageTree`, which is the one restore path the
 * trash already uses: a second implementation would drift from the search-index flag and the link
 * rebuild that path keeps in the same transaction.
 *
 * "The requester's own" is a WHERE clause here, not a habit: every read is scoped to the requester's
 * principal id, so a restore list cannot contain a page someone else wrote, and an id that names
 * such a page comes back refused by name rather than silently missing. A page whose owner ref is
 * NULL was created before pages recorded an owner: the workspace owns it, no other person is named
 * on it, and the owner asking is the person entitled to it, so it counts as the requester's.
 *
 * Only pages are here. Decks, cards and notes carry no deletion record (see the deletion registry's
 * own note on those tables), so there is nothing for this module to read for them, and the response
 * says so rather than listing an empty result that reads like "you deleted nothing".
 */
import { and, eq, isNotNull, isNull, ne, or } from 'drizzle-orm'
import {
  planContentRestore,
  type ContentRestorePlan,
  type DeletedContentRow,
  type NotRestored,
} from '@learning-hub/core/deletion/restore-window'
import { getDb, type LearningHubDB } from '../client'
import { workspacePages } from '../schema'
import { changeStoredPageTree } from './pages'

/**
 * The pages this requester put in the trash, with the deletion date the policy measures. Nobody
 * else's pages are in this result, so nothing downstream can restore one.
 */
export function deletedPagesInWorkspace(
  workspaceId: string,
  requesterPrincipalId: string,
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
    .where(
      and(
        eq(workspacePages.workspaceId, workspaceId),
        isNotNull(workspacePages.deletedAt),
        // NULL is a page created before pages recorded an owner: the workspace owns it, and no
        // other person is named on it, so the person entitled to the workspace may restore it.
        or(
          isNull(workspacePages.ownerPrincipalId),
          eq(workspacePages.ownerPrincipalId, requesterPrincipalId),
        ),
      ),
    )
    .all()
    .map((row) => ({
      id: row.id,
      title: row.title,
      deletedAt: row.deletedAt as number,
      ownerRef: row.ownerRef ?? null,
    }))
}

/**
 * The trashed pages in the same workspace that belong to someone else, by id and owner ref only.
 * Titles and dates stay behind on purpose: this list exists so a named refusal can say whose a page
 * is not, and it never carries another person's content.
 */
export function otherTrashedPagesInWorkspace(
  workspaceId: string,
  requesterPrincipalId: string,
  db: LearningHubDB = getDb(),
): { id: string; ownerRef: string | null }[] {
  return db
    .select({ id: workspacePages.id, ownerRef: workspacePages.ownerPrincipalId })
    .from(workspacePages)
    .where(
      and(
        eq(workspacePages.workspaceId, workspaceId),
        isNotNull(workspacePages.deletedAt),
        isNotNull(workspacePages.ownerPrincipalId),
        ne(workspacePages.ownerPrincipalId, requesterPrincipalId),
      ),
    )
    .all()
}

/** What a restore would do, without doing it. */
export function planPageRestore(
  workspaceId: string,
  requesterPrincipalId: string,
  opts: { ids?: readonly string[]; now?: number; windowDays?: number } = {},
  db: LearningHubDB = getDb(),
): ContentRestorePlan {
  return planContentRestore({
    rows: deletedPagesInWorkspace(workspaceId, requesterPrincipalId, db),
    requestedIds: opts.ids,
    // Only a request that names ids can name someone else's page, so the second read happens only
    // then: a plan over the requester's own trash needs no knowledge of anyone else's.
    ...(opts.ids
      ? { others: otherTrashedPagesInWorkspace(workspaceId, requesterPrincipalId, db) }
      : {}),
    now: opts.now ?? Date.now(),
    windowDays: opts.windowDays,
  })
}

export interface PageRestoreOutcome {
  readonly restored: readonly DeletedContentRow[]
  readonly notRestored: readonly NotRestored[]
}

/**
 * Restore what the policy allows for this requester, one page at a time, and name every page that
 * stayed in the trash with the reason. A page the store refuses is reported as `restore-failed`
 * with the store's own words, not folded into a count.
 */
export function restoreDeletedPages(
  workspaceId: string,
  requesterPrincipalId: string,
  opts: { ids?: readonly string[]; now?: number; windowDays?: number } = {},
  db: LearningHubDB = getDb(),
): PageRestoreOutcome {
  const plan = planPageRestore(workspaceId, requesterPrincipalId, opts, db)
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
