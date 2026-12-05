/**
 * The revocation step for rows that grant access through someone else's object (spec 22.17,
 * REL-1904; issue #3793).
 *
 * The deletion registry reaches a row through `user_id`, `owner_id` or `account_id`. A workspace
 * membership, a workspace invite and a plan-share invite name a person by address or handle on an
 * object that belongs to somebody else, so the delete loop never sees them: the account is gone and
 * the door it was let in by still opens. This is the step `DeletionStore.revokeAccount` runs first,
 * inside the account's transaction, for the three tables `deletion-orphans.ts` marks
 * `needs-revocation`.
 *
 * The link from an account to its handles and addresses is `workspace_members.actor_id`. No member
 * row for the account means no handle or address to match, and nothing on someone else's object is
 * touched on a guess.
 *
 * Rows are scrubbed, not hard-deleted, where the owner of the object is entitled to history (a
 * member row keeps its id so audit entries still point somewhere; an invite keeps its id and state).
 * The person's address, handle and name are replaced, so the row no longer names them.
 */
import type { LearningHubDB } from './client'

export interface AccountRevocation {
  readonly sharesWithdrawn: number
  readonly invitesVoided: number
  readonly membershipsRemoved: number
}

const DELETED_NAME = 'Deleted member'

function normalizeHandle(handle: string): string {
  return handle.trim().replace(/^@+/, '').toLowerCase()
}

/** Run inside the account's transaction. Throws on a database error so the account rolls back. */
export function revokeAccountAccess(
  db: LearningHubDB,
  accountId: string,
  now: { readonly ms: number; readonly iso: string },
): AccountRevocation {
  const c = db.$client
  const members = c
    .prepare('SELECT id, email, handle FROM workspace_members WHERE actor_id = ?')
    .all(accountId) as { id: string; email: string; handle: string | null }[]
  const emails = new Set(members.map((m) => m.email.trim().toLowerCase()))
  const handles = new Set(
    members.flatMap((m) => (m.handle ? [normalizeHandle(m.handle)] : [])),
  )
  const memberIds = new Set(members.map((m) => m.id))
  let invitesVoided = 0

  // 1. Shares the account owns stop resolving now, with the reason the share model already has.
  const withdrawn = c
    .prepare(
      `UPDATE plan_shares SET revoked_at = ?, revoked_reason = 'owner_deleted'
       WHERE owner_id = ? AND revoked_at IS NULL`,
    )
    .run(now.ms, accountId)
  const sharesWithdrawn = Number(withdrawn.changes ?? 0)
  // Their invites go with them: no live invite may point at a withdrawn share.
  invitesVoided += Number(
    c
      .prepare(
        `UPDATE plan_share_invites SET state = 'revoked'
         WHERE state IN ('pending','accepted')
           AND share_id IN (SELECT id FROM plan_shares WHERE owner_id = ?)`,
      )
      .run(accountId).changes ?? 0,
  )

  // 2. Invites on a friend's plan that this account was named in or accepted: the door closes and
  //    the row stops naming the person.
  if (handles.size > 0) {
    const rows = c
      .prepare(
        `SELECT id, recipient_handle, accepted_by FROM plan_share_invites
         WHERE state IN ('pending','accepted')`,
      )
      .all() as { id: string; recipient_handle: string; accepted_by: string | null }[]
    const voidInvite = c.prepare(
      `UPDATE plan_share_invites
       SET state = 'revoked', accepted_by = NULL, recipient_handle = 'deleted'
       WHERE id = ?`,
    )
    for (const row of rows) {
      const named = [row.recipient_handle, row.accepted_by].some(
        (h) => h !== null && handles.has(normalizeHandle(h)),
      )
      if (named) invitesVoided += Number(voidInvite.run(row.id).changes ?? 0)
    }
  }

  // 3. Workspace invites: ones the account accepted or was sent, and ones it issued and nobody used.
  if (emails.size > 0) {
    const rows = c
      .prepare('SELECT id, email, accepted_by, accepted_at, revoked_at FROM workspace_invites')
      .all() as {
      id: string
      email: string
      accepted_by: string | null
      accepted_at: string | null
      revoked_at: string | null
    }[]
    const scrub = c.prepare(
      `UPDATE workspace_invites
       SET email = ?, accepted_by = CASE WHEN accepted_by IS NULL THEN NULL ELSE 'deleted' END,
           revoked_at = COALESCE(revoked_at, ?)
       WHERE id = ?`,
    )
    for (const row of rows) {
      const named =
        emails.has(row.email.trim().toLowerCase()) ||
        (row.accepted_by !== null && emails.has(row.accepted_by.trim().toLowerCase()))
      if (named) {
        invitesVoided += Number(scrub.run(`deleted+${row.id}@invalid.example`, now.iso, row.id).changes ?? 0)
      }
    }
  }
  const issuedBy = [accountId, ...memberIds]
  const issued = c.prepare(
    `UPDATE workspace_invites SET revoked_at = ?
     WHERE invited_by = ? AND accepted_at IS NULL AND revoked_at IS NULL`,
  )
  for (const who of issuedBy) invitesVoided += Number(issued.run(now.iso, who).changes ?? 0)

  // 4. Memberships: the row stays (history keeps its id), the person and the session link go.
  let membershipsRemoved = 0
  const remove = c.prepare(
    `UPDATE workspace_members
     SET state = 'deleted', removed_at = COALESCE(removed_at, ?), deactivated_at = COALESCE(deactivated_at, ?),
         removal_branch = COALESCE(removal_branch, 'delete'), actor_id = NULL,
         email = ?, display_name = ?, handle = NULL
     WHERE id = ?`,
  )
  for (const m of members) {
    membershipsRemoved += Number(
      remove.run(now.iso, now.iso, `deleted+${m.id}@invalid.example`, DELETED_NAME, m.id).changes ?? 0,
    )
  }

  return { sharesWithdrawn, invitesVoided, membershipsRemoved }
}
