import type { Migration } from './runner'

/**
 * 725 (provisional: the merger assigns the final number, as for every open head), the verified
 * identity behind an accepted workspace invite.
 *
 * `workspace_invites.accepted_by` was whatever string the client sent (1 to 320 characters), and the
 * shipped accept screen sends the literal 'self'. No deletion, audit or join can rely on it. Three
 * columns say who accepted, from what the server knew at accept time:
 *
 *   accepted_by_actor_id   the account (the verified principal) that accepted, when the seat has one
 *   accepted_member_id     the `workspace_members.id` the acceptance created or restored
 *   accepted_by_source     'verified' (written by the server at accept time), 'backfilled' (resolved
 *                          below from rows that already existed), or 'unresolved' (an accepted invite
 *                          that no member row can be tied to). NULL on an invite nobody accepted.
 *
 * Backfill, for accepted invites only. A member in the SAME workspace is the acceptor when exactly one
 * member row matches by (a) the invite's own `email` (that is the address a member row is created
 * with), or failing that (b) `accepted_by` equal to that row's address, id or actor id. Zero matches or
 * more than one is 'unresolved': nothing is guessed, and `accepted_by` is left exactly as it was. A
 * value like 'self' or a display name never resolves a row on its own.
 *
 * Additive and idempotent: three nullable columns, and the backfill only touches rows whose
 * `accepted_by_source` is still NULL.
 */
export const inviteAcceptedIdentityMigration: Migration = {
  id: 725,
  name: 'invite-accepted-identity',
  up(ctx) {
    ctx.addColumn('workspace_invites', 'accepted_by_actor_id', 'TEXT')
    ctx.addColumn('workspace_invites', 'accepted_member_id', 'TEXT')
    ctx.addColumn('workspace_invites', 'accepted_by_source', 'TEXT')
    // Both tables this reads belong to `schema.ts` rather than to this step; either can be absent,
    // and a read of one that is throws and takes the whole migration run down (#6684).
    if (!ctx.hasTable('workspace_invites') || !ctx.hasTable('workspace_members')) return

    const invites = ctx.raw
      .prepare(
        `SELECT id, workspace_id, email, accepted_by FROM workspace_invites
         WHERE accepted_at IS NOT NULL AND accepted_by_source IS NULL`,
      )
      .all() as { id: string; workspace_id: string; email: string; accepted_by: string | null }[]
    if (invites.length === 0) return

    const byEmail = ctx.raw.prepare(
      `SELECT id, actor_id FROM workspace_members
       WHERE workspace_id = ? AND lower(email) = lower(?)`,
    )
    const byClaim = ctx.raw.prepare(
      `SELECT id, actor_id FROM workspace_members
       WHERE workspace_id = ?
         AND (lower(email) = lower(?) OR id = ? OR actor_id = ?)`,
    )
    const set = ctx.raw.prepare(
      `UPDATE workspace_invites
       SET accepted_by_actor_id = ?, accepted_member_id = ?, accepted_by_source = ?
       WHERE id = ?`,
    )
    for (const inv of invites) {
      let rows = byEmail.all(inv.workspace_id, inv.email) as {
        id: string
        actor_id: string | null
      }[]
      if (rows.length !== 1 && inv.accepted_by) {
        rows = byClaim.all(inv.workspace_id, inv.accepted_by, inv.accepted_by, inv.accepted_by) as {
          id: string
          actor_id: string | null
        }[]
      }
      if (rows.length === 1) set.run(rows[0]!.actor_id, rows[0]!.id, 'backfilled', inv.id)
      else set.run(null, null, 'unresolved', inv.id)
    }
  },
}
