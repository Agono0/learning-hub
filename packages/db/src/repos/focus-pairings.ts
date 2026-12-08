/**
 * Pairings between two people (spec 08 file 36, AMB-3400/3402, F20). The rules live in
 * `@learning-hub/core/focus/partner/lifecycle`; this file stores the row they act on and answers in
 * that module's own `PairingRow` shape, so a route never translates between two spellings of the
 * same row.
 *
 * Whose row this is, stated once because it is the one scope question here: **a pairing belongs to a
 * workspace, not to an install.** `canPair` requires a shared workspace, so a pairing in a
 * null-workspace install cannot exist, and these functions refuse that scope rather than fall back to
 * the install's own rows the way content reads do. Two people in a workspace see the pairing; nobody
 * else does, and there is no listing beyond those two.
 *
 * Two invariants the storage keeps:
 *
 * - **`status` moves forward only.** `invited` → `running` → `ended`, or `invited` → `expired`. Every
 *   update below refuses to move a row out of `ended` or `expired`, so a late confirm cannot revive a
 *   pairing the clock or a person already finished.
 * - **An expired invite is marked, never deleted.** "They did not answer" is a thing the surface may
 *   say, and a deleted row cannot say it.
 *
 * `confirmed` is JSON text in the column and a `string[]` out of it. A row whose text will not parse
 * reads as an invite nobody has confirmed rather than throwing: the alternative is a pairing that
 * cannot be ended because one column is malformed.
 */
import { and, desc, eq, inArray, lt, or } from 'drizzle-orm'
import type { PairingRow, PairingStatus } from '@learning-hub/core/focus/partner/lifecycle'
import { getDb } from '../client'
import { withTransaction } from '../transaction'
import type { ContentScope } from './content-scope'
import { focusPairings } from '../schema'

type StoredRow = typeof focusPairings.$inferSelect

function confirmedOf(text: string): string[] {
  try {
    const parsed: unknown = JSON.parse(text)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((who): who is string => typeof who === 'string')
  } catch {
    return []
  }
}

function rowOf(row: StoredRow): PairingRow {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    invitedBy: row.invitedBy,
    invited: row.invited,
    confirmed: confirmedOf(row.confirmed),
    status: row.status as PairingStatus,
    invitedAtMs: row.invitedAtMs,
    startsAtMs: row.startsAtMs ?? null,
    plannedEndMs: row.plannedEndMs,
    endedAtMs: row.endedAtMs ?? null,
  }
}

/** A pairing lives in a workspace; there is no install-wide pairing to fall back to. */
function workspaceOf(scope: ContentScope): string {
  if (scope.workspaceId === null) {
    throw new Error('focus-pairings: a pairing belongs to a workspace and this scope has none')
  }
  return scope.workspaceId
}

/** Store a row `lifecycle.openPairing` just built. */
export function createPairing(row: PairingRow, opts: { scope: ContentScope }): PairingRow {
  const workspaceId = workspaceOf(opts.scope)
  getDb()
    .insert(focusPairings)
    .values({
      id: row.id,
      workspaceId,
      invitedBy: row.invitedBy,
      invited: row.invited,
      confirmed: JSON.stringify(row.confirmed),
      status: row.status,
      invitedAtMs: row.invitedAtMs,
      startsAtMs: row.startsAtMs,
      plannedEndMs: row.plannedEndMs,
      endedAtMs: row.endedAtMs,
    })
    .run()
  return { ...row, workspaceId }
}

export function pairingById(id: string, opts: { scope: ContentScope }): PairingRow | null {
  const workspaceId = workspaceOf(opts.scope)
  const found = getDb()
    .select()
    .from(focusPairings)
    .where(and(eq(focusPairings.id, id), eq(focusPairings.workspaceId, workspaceId)))
    .limit(1)
    .all()
  return found[0] === undefined ? null : rowOf(found[0])
}

/**
 * The pairing a person is in or invited to, newest first: what a poll and a surface both ask. Either
 * side counts, because the person who invited is waiting for an answer as much as the person who was
 * invited is being asked.
 */
export function openPairingFor(person: string, opts: { scope: ContentScope }): PairingRow | null {
  const workspaceId = workspaceOf(opts.scope)
  for (const side of [focusPairings.invited, focusPairings.invitedBy]) {
    const found = getDb()
      .select()
      .from(focusPairings)
      .where(
        and(
          eq(focusPairings.workspaceId, workspaceId),
          inArray(focusPairings.status, ['invited', 'running']),
          eq(side, person),
        ),
      )
      .orderBy(desc(focusPairings.invitedAtMs))
      .limit(1)
      .all()
    if (found[0] !== undefined) return rowOf(found[0])
  }
  return null
}

/**
 * Write back a row `lifecycle` changed, and answer what the table now holds rather than what the
 * caller meant to write. A finished row is left alone.
 */
export function applyPairingState(row: PairingRow, opts: { scope: ContentScope }): PairingRow {
  const workspaceId = workspaceOf(opts.scope)
  const current = pairingById(row.id, opts)
  if (current === null) return row
  if (current.status === 'ended' || current.status === 'expired') return current
  getDb()
    .update(focusPairings)
    .set({
      confirmed: JSON.stringify(row.confirmed),
      status: row.status,
      startsAtMs: row.startsAtMs,
      plannedEndMs: row.plannedEndMs,
      endedAtMs: row.endedAtMs,
    })
    .where(and(eq(focusPairings.id, row.id), eq(focusPairings.workspaceId, workspaceId)))
    .run()
  return pairingById(row.id, opts) ?? row
}

/**
 * Invites nobody answered, marked expired. The cutoff is the caller's, computed from
 * `INVITE_EXPIRY_MINUTES`, so this file holds no second copy of that window.
 */
export function expireStaleInvites(cutoffMs: number, opts: { scope: ContentScope }): number {
  const workspaceId = workspaceOf(opts.scope)
  const stale = getDb()
    .select({ id: focusPairings.id })
    .from(focusPairings)
    .where(
      and(
        eq(focusPairings.workspaceId, workspaceId),
        eq(focusPairings.status, 'invited'),
        lt(focusPairings.invitedAtMs, cutoffMs),
      ),
    )
    .all()
  if (stale.length === 0) return 0
  withTransaction((tx) => {
    for (const row of stale) {
      tx.update(focusPairings)
        .set({ status: 'expired' })
        .where(and(eq(focusPairings.id, row.id), eq(focusPairings.workspaceId, workspaceId)))
        .run()
    }
  })
  return stale.length
}

/**
 * End every pairing this person is in, for both, and answer how many rows it closed.
 *
 * Keyed on the actor and nothing else, which is why it takes no scope: the caller is on both sides of
 * the predicate, so it cannot reach a pairing they are not part of. It exists for the session-end
 * path - a pairing does not outlive the session it was made for - where a scope lookup could refuse
 * an account with two seats and take a finished session down with it.
 */
export function endOpenPairingsForActor(actorId: string, nowMs: number): number {
  const open = getDb()
    .select({ id: focusPairings.id })
    .from(focusPairings)
    .where(
      and(
        inArray(focusPairings.status, ['invited', 'running']),
        or(eq(focusPairings.invited, actorId), eq(focusPairings.invitedBy, actorId)),
      ),
    )
    .all()
  if (open.length === 0) return 0
  withTransaction((tx) => {
    for (const row of open) {
      tx.update(focusPairings)
        .set({ status: 'ended', endedAtMs: nowMs })
        .where(eq(focusPairings.id, row.id))
        .run()
    }
  })
  return open.length
}
