/**
 * The revocation step for rows that grant access through someone else's object (spec 22.17,
 * REL-1904; issue #3793).
 *
 * The deletion registry reaches a row through `user_id`, `owner_id` or `account_id`. A workspace
 * membership and a workspace invite name a person by address or handle on an
 * object that belongs to somebody else, so the delete loop never sees them: the account is gone and
 * the door it was let in by still opens. This is the step `DeletionStore.revokeAccount` runs first,
 * inside the account's transaction, for the workspace tables, presence rows and buddy pairings that
 * `deletion-orphans.ts` marks `needs-revocation`. The plan-share half (a plan share the account owns,
 * and a plan-share invite it accepted on someone else's plan) is #3763's step, not this file's.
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
  readonly buddyPairingsEnded: number
  readonly presenceRowsRemoved: number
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
  const handles = new Set(members.flatMap((m) => (m.handle ? [normalizeHandle(m.handle)] : [])))
  const memberIds = new Set(members.map((m) => m.id))
  // The install owner answers to the online identity's alias (the one place \`ownerHandle()\` reads),
  // or to the actor id when no identity row exists. Only the owner account owns that handle; a member
  // account does not, so it contributes its workspace handles only.
  const owner = c.prepare('SELECT actor_id FROM owner_identity LIMIT 1').get() as
    { actor_id: string } | undefined
  let ownerAlias: string | null = null
  if (owner?.actor_id === accountId) {
    const identity = c.prepare('SELECT alias FROM online_identity ORDER BY id LIMIT 1').get() as
      { alias: string } | undefined
    const alias = identity?.alias?.trim()
    ownerAlias = normalizeHandle(alias && alias !== '' ? alias : accountId)
    handles.add(ownerAlias)
  }
  let invitesVoided = 0

  // Plan shares and plan-share invites are not revoked here: #3763 (PLN-236) owns that step, with its
  // own tests and its own hook on the run. This function covers the workspace tables and the rest.
  // 1. Workspace invites: ones the account accepted or was sent, and ones it issued and nobody used.
  // \`accepted_by\` is whatever string the accepting client sent (1 to 320 characters), so it can be an
  // address, a name or an id. It is matched against all the identifiers this account is known by;
  // the invite's own \`email\` column is what actually ties an accepted invite to a member row.
  const known = new Set([
    accountId.toLowerCase(),
    ...emails,
    ...[...memberIds].map((i) => i.toLowerCase()),
  ])
  if (emails.size > 0 || known.size > 0) {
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
        (row.accepted_by !== null && known.has(row.accepted_by.trim().toLowerCase()))
      if (named) {
        invitesVoided += Number(
          scrub.run(`deleted+${row.id}@invalid.example`, now.iso, row.id).changes ?? 0,
        )
      }
    }
  }
  const issuedBy = [accountId, ...memberIds]
  const issued = c.prepare(
    `UPDATE workspace_invites SET revoked_at = ?
     WHERE invited_by = ? AND accepted_at IS NULL AND revoked_at IS NULL`,
  )
  for (const who of issuedBy) invitesVoided += Number(issued.run(now.iso, who).changes ?? 0)

  // 2. Memberships: the row stays (history keeps its id), the person and the session link go.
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
      remove.run(now.iso, now.iso, `deleted+${m.id}@invalid.example`, DELETED_NAME, m.id).changes ??
        0,
    )
  }

  // 3. Presence rows key on the member row's id, so they are reached through the memberships above.
  let presenceRowsRemoved = 0
  const dropPresence = c.prepare('DELETE FROM page_workspace_presence WHERE member_id = ?')
  for (const id of memberIds) presenceRowsRemoved += Number(dropPresence.run(id).changes ?? 0)

  // 4. Buddy pairings name both people by alias. The owner's side is replaced and the pairing ends,
  //    so the other person is not left paired with a name that no longer exists.
  let buddyPairingsEnded = 0
  if (ownerAlias !== null) {
    const rows = c.prepare('SELECT id, inviter, invitee FROM buddy_pairings').all() as {
      id: string
      inviter: string
      invitee: string
    }[]
    const end = c.prepare(
      `UPDATE buddy_pairings SET state = 'ended', ended_by = 'deleted', inviter = ?, invitee = ? WHERE id = ?`,
    )
    for (const r of rows) {
      const inviterIsOwner = normalizeHandle(r.inviter) === ownerAlias
      const inviteeIsOwner = normalizeHandle(r.invitee) === ownerAlias
      if (!inviterIsOwner && !inviteeIsOwner) continue
      buddyPairingsEnded += Number(
        end.run(
          inviterIsOwner ? 'deleted' : r.inviter,
          inviteeIsOwner ? 'deleted' : r.invitee,
          r.id,
        ).changes ?? 0,
      )
    }
  }

  return {
    sharesWithdrawn: 0,
    invitesVoided,
    membershipsRemoved,
    buddyPairingsEnded,
    presenceRowsRemoved,
  }
}
