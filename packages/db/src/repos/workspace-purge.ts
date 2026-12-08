/**
 * The purge of a workspace an account deletion kept for the window (#8156, decided in #6163).
 *
 * `revokeAccountAccess` keeps a workspace whose creator was the last member: the row stays, `state`
 * becomes `read-only-deleting`, and `created_by` is replaced with the ref, so a restore inside the
 * window can find it and hand it back. Nothing purged it afterwards, which made the marker a one-way
 * door and held the slug for the life of the database.
 *
 * This is the other half. It runs in the same transaction as the account's deletion, on the same
 * schedule as the rest of the account's data, and it does two things the ruling asks for: the
 * tenant's registry rows go, and the name is released.
 *
 * ## What says "purged"
 *
 * `deleted_at` alone. A fourth `state` value would be honoured by the switches someone remembered
 * and defaulted by every switch nobody did, and the permissive default for a workspace is "live" -
 * a purged tenant that half works is worse than one that reads as restorable and comes back empty.
 * A reader that needs to tell a purged row from a soft-deleted one asks `workspace_deletions`, where
 * this writes the purge and its date.
 *
 * ## A hold bars the whole thing
 *
 * The purge asks before it deletes anything and refuses entirely, rather than deleting the tenant
 * and leaving the hold row. A hold's meaning is that this content is not destroyed; a purge that ran
 * anyway would leave a hold attesting to protection that did not happen.
 *
 * ## What it cannot reach
 *
 * The content. Pages hang off `page_workspaces.id` and nothing links that to `workspaces.id`, which
 * is the missing link #6127 and #6371 both name. The registry rows below are the tenant; its pages
 * stay where they are until that link exists, and this file does not pretend otherwise by deleting
 * rows it cannot identify.
 */
import { and, eq, isNull } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import {
  workspaceDeletions,
  workspaceDomains,
  workspaceInvites,
  workspaceLegalHolds,
  workspaceMembers,
  workspaceRoles,
  workspaceSettings,
  workspaceSlugRedirects,
  workspaces,
} from '../schema'

export interface KeptWorkspacePurge {
  /** Workspaces purged by this call, by id. */
  readonly purged: readonly string[]
  /** Workspaces left exactly as they were because a legal hold bars the purge, by id. */
  readonly held: readonly string[]
}

/** The children that are the tenant, and so go with it. */
function deleteTenantRows(db: LearningHubDB, workspaceId: string): void {
  db.delete(workspaceSettings).where(eq(workspaceSettings.workspaceId, workspaceId)).run()
  db.delete(workspaceMembers).where(eq(workspaceMembers.workspaceId, workspaceId)).run()
  db.delete(workspaceSlugRedirects).where(eq(workspaceSlugRedirects.workspaceId, workspaceId)).run()
  db.delete(workspaceRoles).where(eq(workspaceRoles.workspaceId, workspaceId)).run()
  db.delete(workspaceInvites).where(eq(workspaceInvites.workspaceId, workspaceId)).run()
  db.delete(workspaceDomains).where(eq(workspaceDomains.workspaceId, workspaceId)).run()
}

export function purgeKeptWorkspaces(
  input: { createdByRef: string; now: string },
  opts: { db?: LearningHubDB } = {},
): KeptWorkspacePurge {
  const db = opts.db ?? getDb()
  const nowMs = Date.parse(input.now)
  const kept = db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(
      and(
        eq(workspaces.createdBy, input.createdByRef),
        eq(workspaces.state, 'read-only-deleting'),
        isNull(workspaces.deletedAt),
      ),
    )
    .all()

  const purged: string[] = []
  const held: string[] = []
  for (const { id } of kept) {
    const hold = db
      .select({ openEnded: workspaceLegalHolds.openEnded, endsAtMs: workspaceLegalHolds.endsAtMs })
      .from(workspaceLegalHolds)
      .where(eq(workspaceLegalHolds.workspaceId, id))
      .get()
    if (hold && (hold.openEnded || (hold.endsAtMs !== null && hold.endsAtMs > nowMs))) {
      held.push(id)
      continue
    }
    deleteTenantRows(db, id)
    // `workspaces_slug_idx` is unique over the column and `slug` is NOT NULL, so the name is only
    // free once the column holds something nothing can claim.
    db.update(workspaces)
      .set({ deletedAt: input.now, slug: `purged-${id}` })
      .where(eq(workspaces.id, id))
      .run()
    // The record that it existed, and the only place that says "purged" rather than "soft-deleted".
    db.insert(workspaceDeletions)
      .values({
        id: crypto.randomUUID().replace(/-/g, ''),
        workspaceId: id,
        scheduledAt: input.now,
        scheduledFor: input.now,
        requestedBy: input.createdByRef,
        completedAt: input.now,
      })
      .run()
    purged.push(id)
  }
  return { purged, held }
}
