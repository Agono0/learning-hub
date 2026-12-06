/**
 * The rows a registry over personal key columns cannot see (spec 22.17, REL-1904).
 *
 * `DELETION_INVENTORY` is built on one rule: a table is reachable when it carries `user_id`,
 * `owner_id` or `account_id`. That rule is right, and it has a blind spot by construction: a table
 * that names a person in a `handle`, an `email` or a `display_name` while the row itself belongs to
 * someone else's object. `plan_share_invites` is the instance we found: it names a share and a
 * recipient handle, so no inventory line can match it, `registryGaps` has nothing to compare, and a
 * person who deletes their account leaves an accepted invite that still opens their friend's plan.
 *
 * This file lists every such table in this schema, with a decision, so the class stops being
 * invisible. `packages/db/tests/deletion-orphans.test.ts` re-reads the drizzle schema and fails when
 * a table appears here that is not listed, so the next one cannot slip past silently.
 *
 * The decisions, and what each one promises:
 *
 *   goes-with-the-database  the column names the person whose device this database is. The row
 *                           leaves with the database, so the run does not need to reach it.
 *   needs-revocation        the column names a person on an object that belongs to someone else, so
 *                           the row can outlive the account. It needs `DeletionStore.revokeAccount`.
 *   unreviewed              names a person, has no account key, and nobody has decided. Listed so it
 *                           is visible; not assumed safe.
 *
 * Counts today: 23 go with the database, 5 need revocation, 9 are unreviewed. The unreviewed ones
 * are the honest part: this file does not claim they are fine, only that they are known.
 */

export type OrphanDecision = 'goes-with-the-database' | 'needs-revocation' | 'unreviewed'

export interface OrphanPersonalTable {
  readonly table: string
  /** The person-identifying columns found on the table, as column names. */
  readonly columns: readonly string[]
  readonly decision: OrphanDecision
  readonly reason: string
}

export const ORPHAN_PERSONAL_TABLES: readonly OrphanPersonalTable[] = [
  {
    table: 'audio_pack_listings',
    columns: ['author'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'buddy_pairings',
    columns: ['invitee'],
    decision: 'needs-revocation',
    reason:
      "Fixed by `revokeAccountAccess` (deletion-revoke.ts) for the owner account: pairings name people by the online identity alias, which only the owner account owns. The owner's side becomes `deleted` and the pairing ends. Counted as `buddy_pairings_ended`. A member account does not own the alias, so nothing is matched for it.",
  },
  {
    table: 'buddy_peer_checks',
    columns: ['sender'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'capture_mail_held',
    columns: ['sender'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'capture_mail_messages',
    columns: ['sender'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'capture_snapshot_purges',
    columns: ['actor'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'card_content_versions',
    columns: ['author'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'channel_collections',
    columns: ['owner_handle'],
    decision: 'unreviewed',
    reason:
      'Names a person and has no account key, and nobody has decided yet whether the row must be revoked when that person leaves. Listed so it is visible rather than assumed safe; the decision is not made here.',
  },
  {
    table: 'channel_proposals',
    columns: ['author_handle'],
    decision: 'unreviewed',
    reason:
      'Names a person and has no account key, and nobody has decided yet whether the row must be revoked when that person leaves. Listed so it is visible rather than assumed safe; the decision is not made here.',
  },
  {
    table: 'community_items',
    columns: ['author'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'designs',
    columns: ['author'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'form_audit_log',
    columns: ['actor'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'group_messages',
    columns: ['author'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'guild_mod_log',
    columns: ['actor'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'league_achievements',
    columns: ['handle'],
    decision: 'unreviewed',
    reason:
      'Names a person and has no account key, and nobody has decided yet whether the row must be revoked when that person leaves. Listed so it is visible rather than assumed safe; the decision is not made here.',
  },
  {
    table: 'league_elo_events',
    columns: ['handle'],
    decision: 'unreviewed',
    reason:
      'Names a person and has no account key, and nobody has decided yet whether the row must be revoked when that person leaves. Listed so it is visible rather than assumed safe; the decision is not made here.',
  },
  {
    table: 'league_players',
    columns: ['handle'],
    decision: 'unreviewed',
    reason:
      'Names a person and has no account key, and nobody has decided yet whether the row must be revoked when that person leaves. Listed so it is visible rather than assumed safe; the decision is not made here.',
  },
  {
    table: 'library_licences',
    columns: ['author'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'limit_changes',
    columns: ['author'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'limit_versions',
    columns: ['author'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'online_themes',
    columns: ['author'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'operator_actions',
    columns: ['actor'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'page_workspace_presence',
    columns: ['display_name'],
    decision: 'needs-revocation',
    reason:
      "Fixed by `revokeAccountAccess` (deletion-revoke.ts): `member_id` is `workspace_members.id`, so the rows are deleted through the account's member rows, inside its transaction. Counted as `presence_rows_removed`.",
  },
  {
    table: 'peer_identity',
    columns: ['display_name'],
    decision: 'unreviewed',
    reason:
      'Names a person and has no account key, and nobody has decided yet whether the row must be revoked when that person leaves. Listed so it is visible rather than assumed safe; the decision is not made here.',
  },
  {
    table: 'plan_share_invites',
    columns: ['recipient_handle', 'accepted_by'],
    decision: 'needs-revocation',
    reason:
      "The column names a person on an object that belongs to someone else, so the row can outlive the account that accepted it. `revokeAccountAccess` (deletion-revoke.ts) revokes it inside the account's transaction: an invite the account accepted on another person's share is set to `revoked` and stops naming them, and an invite it issued on its own share is set to `revoked` while the invitee's handle stays. Counted in `plan_share_invites_revoked`.",
  },
  {
    table: 'quotes',
    columns: ['author'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'room_code_attempts',
    columns: ['actor'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'session_notes',
    columns: ['author'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'share_channel_subscriptions',
    columns: ['author_handle'],
    decision: 'unreviewed',
    reason:
      'Names a person and has no account key, and nobody has decided yet whether the row must be revoked when that person leaves. Listed so it is visible rather than assumed safe; the decision is not made here.',
  },
  {
    table: 'shared_deck_log',
    columns: ['actor'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'social_counters',
    columns: ['actor'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'tags',
    columns: ['display_name'],
    decision: 'unreviewed',
    reason:
      'Names a person and has no account key, and nobody has decided yet whether the row must be revoked when that person leaves. Listed so it is visible rather than assumed safe; the decision is not made here.',
  },
  {
    table: 'trusted_peers',
    columns: ['display_name'],
    decision: 'unreviewed',
    reason:
      'Names a person and has no account key, and nobody has decided yet whether the row must be revoked when that person leaves. Listed so it is visible rather than assumed safe; the decision is not made here.',
  },
  {
    table: 'usage_corrections',
    columns: ['author'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'workspace_audit_log',
    columns: ['actor'],
    decision: 'goes-with-the-database',
    reason:
      'The column names the person whose device this database is, or the other side of their own mail, so the row leaves with the database. It carries no account key, which is why the run cannot reach it and why it does not need to.',
  },
  {
    table: 'workspace_invites',
    columns: ['email', 'accepted_by'],
    decision: 'needs-revocation',
    reason:
      "Revoked by `revokeAccountAccess` (deletion-revoke.ts): invites whose email matches the account's member emails, or whose free-text `accepted_by` matches its id, member ids or member emails, are voided and scrubbed; unused invites it issued are revoked. A name-only `accepted_by` with no matching email is not matched (see the accepted_by issue). Counted in `plan_invites_voided`.",
  },
  {
    table: 'workspace_members',
    columns: ['email', 'display_name', 'handle'],
    decision: 'needs-revocation',
    reason:
      'Revoked by `revokeAccountAccess` (deletion-revoke.ts): rows linked by `actor_id` are set to `deleted`, their email, name and handle are scrubbed and the account link is cleared. The row keeps its id for audit history. Counted as `workspace_memberships_removed`.',
  },
]

/** Every table a personal-key registry cannot reach, whatever the decision on it. */
export function orphanTables(): readonly string[] {
  return ORPHAN_PERSONAL_TABLES.map((entry) => entry.table)
}

/** The tables that need a revocation step in the account's transaction. */
export function orphanTablesNeedingRevocation(): readonly string[] {
  return ORPHAN_PERSONAL_TABLES.filter((entry) => entry.decision === 'needs-revocation').map(
    (entry) => entry.table,
  )
}

/** The tables nobody has decided about, so a report can say how many instead of implying zero. */
export function orphanTablesUnreviewed(): readonly string[] {
  return ORPHAN_PERSONAL_TABLES.filter((entry) => entry.decision === 'unreviewed').map(
    (entry) => entry.table,
  )
}

/**
 * Tables the schema has that this list does not decide. Empty is the only acceptable answer, and the
 * test that calls it is the reason a new table of this shape cannot ship unnoticed.
 */
export function orphanGaps(known: readonly { readonly table: string }[]): readonly string[] {
  const decided = new Set(ORPHAN_PERSONAL_TABLES.map((entry) => entry.table))
  return known
    .map((entry) => entry.table)
    .filter((table) => !decided.has(table))
    .sort()
}
