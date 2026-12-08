/**
 * The revocation step for rows that grant access through someone else's object (spec 22.17,
 * REL-1904; issue #3793).
 *
 * The deletion registry reaches a row through `user_id`, `owner_id` or `account_id`. A workspace
 * membership and a workspace invite name a person by address or handle on an
 * object that belongs to somebody else, so the delete loop never sees them: the account is gone and
 * the door it was let in by still opens. This is the step `DeletionStore.revokeAccount` runs first,
 * inside the account's transaction, for the workspace tables, presence rows and buddy pairings that
 * `deletion-orphans.ts` marks `needs-revocation`. The plan-share half is here too: an invite the
 * account accepted on someone else's share, and an invite it issued on a share it owns (#3793,
 * PLN-236). "Access granted by a row that belongs to someone else" is a named class in the deletion
 * notes, so a new surface that grants access this way supplies its revocation in this function and
 * has its row marked `needs-revocation` in `deletion-orphans.ts`.
 *
 * The link from an account to its handles and addresses is `workspace_members.actor_id`. No member
 * row for the account means no handle or address to match, and nothing on someone else's object is
 * touched on a guess.
 *
 * Rows are scrubbed, not hard-deleted, where the owner of the object is entitled to history (a
 * member row keeps its id so audit entries still point somewhere; an invite keeps its id and state).
 * The person's address, handle and name are replaced, so the row no longer names them.
 *
 * The workspace the account created is the same class (#6163): `workspaces.created_by` is not one of
 * the personal key columns the inventory reads, so no registry line reaches it, and what to do with
 * the row depends on who is still in it. Where other members remain, the creator is replaced with the
 * ref an anonymised row carries and the workspace is otherwise untouched.
 *
 * Where the account was the last member, the row is left alone, and that is the decision on #6163
 * rather than an omission: a workspace survives its last member. Purging the workspace with them is
 * the destination, and it is not reachable from here yet - a cascade would have to name which of the
 * 30 `created_by` tables in #7608 outlive a workspace, and a wrong guess deletes a legal hold or an
 * invoice. What the surviving row leaves behind is a memberless workspace, so the follow-up the
 * decision commits to is an admin path that lists those and assigns an owner. Until that path exists
 * the row is a tombstone, which is only acceptable because it is a named one.
 */
import type { LearningHubDB } from './client'
import { accountRef } from './deletion-ref'
import { revokePlanAccessForDeletedAccount } from './repos/plan-shares'

export interface AccountRevocation {
  readonly sharesWithdrawn: number
  readonly invitesVoided: number
  /** Plan-share invites voided: ones it accepted on another person's share, and ones it issued. */
  readonly planInvitesRevoked: number
  readonly membershipsRemoved: number
  /** Workspaces the account created that still hold another member: the creator was replaced. */
  readonly workspacesAnonymised: number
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
  // 0. Workspaces the account created (#6163). Other people's home stays, so the creator is replaced
  // with the ref an anonymised row carries and nothing else about the workspace changes. The member
  // rows of this account are still readable here, and they are counted out explicitly, because the
  // question is who else is in the workspace rather than who created it.
  let workspacesAnonymised = 0
  const createdWorkspaces = c
    .prepare('SELECT id FROM workspaces WHERE created_by = ?')
    .all(accountId) as { id: string }[]
  if (createdWorkspaces.length > 0) {
    const othersLeft = c.prepare(
      `SELECT COUNT(*) AS n FROM workspace_members
       WHERE workspace_id = ? AND state <> 'deleted'${
         memberIds.size > 0
           ? ` AND id NOT IN (${[...memberIds].map(() => '?').join(', ')})`
           : ''
       }`,
    )
    const anonymiseCreator = c.prepare('UPDATE workspaces SET created_by = ? WHERE id = ?')
    const creatorRef = accountRef(accountId)
    for (const workspace of createdWorkspaces) {
      const others = Number((othersLeft.get(workspace.id, ...memberIds) as { n: number }).n ?? 0)
      // Last member: the workspace is this account's own object, and removing it is the purge design
      // #6163 still owes. Leaving the row untouched is the honest half, not a silent no-op.
      if (others === 0) continue
      workspacesAnonymised += Number(anonymiseCreator.run(creatorRef, workspace.id).changes ?? 0)
    }
  }

  let invitesVoided = 0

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

  // 5. Plan shares and plan-share invites (#3793, PLN-236). A share the account owns is a registry
  //    row with `owner_id`, but an invite it accepted lives on someone else's share and names the
  //    person by handle, so no line and no scoped delete reaches it. `revokePlanAccessForDeletedAccount`
  //    is the tested step for both halves; until this call it had no caller, which is why the handle
  //    a deleted account accepted with kept opening a friend's plan.
  const identifiers = new Set([...known, ...handles])
  const namesAccount = (value: string | null) =>
    value !== null && identifiers.has(normalizeHandle(value))
  let sharesWithdrawn = 0
  let planInvitesRevoked = 0
  for (const handle of handles.size > 0 ? [...handles] : [null]) {
    const revoked = revokePlanAccessForDeletedAccount(
      { actorId: accountId, handle, now: now.ms },
      { db },
    )
    sharesWithdrawn += revoked.sharesWithdrawn
    planInvitesRevoked += revoked.invitesVoided
  }
  // Revoked, not removed: the friend keeps the record that an invite existed. What the person was
  // named by is replaced, as everywhere else in this file, so the row stops naming them.
  const scrubPlanInvite = c.prepare(
    `UPDATE plan_share_invites
     SET accepted_by = CASE WHEN ? THEN 'deleted' ELSE accepted_by END,
         recipient_handle = CASE WHEN ? THEN 'deleted' ELSE recipient_handle END
     WHERE id = ?`,
  )
  const revokedPlanInvites = c
    .prepare(
      `SELECT id, recipient_handle, accepted_by FROM plan_share_invites WHERE state = 'revoked'`,
    )
    .all() as { id: string; recipient_handle: string; accepted_by: string | null }[]
  for (const row of revokedPlanInvites) {
    const byHandle = namesAccount(row.recipient_handle)
    const byAcceptance = namesAccount(row.accepted_by)
    if (!byHandle && !byAcceptance) continue
    scrubPlanInvite.run(byAcceptance ? 1 : 0, byHandle ? 1 : 0, row.id)
  }

  return {
    sharesWithdrawn,
    invitesVoided,
    planInvitesRevoked,
    membershipsRemoved,
    workspacesAnonymised,
    buddyPairingsEnded,
    presenceRowsRemoved,
  }
}
