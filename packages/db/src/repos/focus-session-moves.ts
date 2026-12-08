/**
 * The session a person offers to their other device (spec 08 file 29, AMB-2902, F22). The frame is
 * `MovedSession` in `@learning-hub/core/focus/resume/device-move`; this file stores it and hands it
 * back in that shape.
 *
 * Keyed on the actor and nothing else, deliberately: a session belongs to a person, both devices in a
 * move are that person's, and there is no workspace to scope by. The actor id in every predicate is
 * the caller's own, so no function here can reach another person's move.
 *
 * Two rules the storage keeps:
 *
 * - **One open offer at a time.** Publishing while an unclaimed move exists is refused by the route
 *   rather than merged here: two sessions on one person's devices is the state the feature exists to
 *   prevent, and picking one to keep would be a guess.
 * - **A claim is first-come and permanent.** `claimed_at_ms` is written once; a second device that
 *   polls and claims late is told the move is taken instead of being handed the same session.
 */
import { and, desc, eq, isNull } from 'drizzle-orm'
import type { MovedSession } from '@learning-hub/core/focus/resume/device-move'
import { getDb } from '../client'
import { focusSessionMoves } from '../schema'

/** What a poll answers: the frame, plus the two facts that are the caller's own envelope. */
export interface StoredMove extends MovedSession {
  id: string
  publishedAtMs: number
}

type Row = typeof focusSessionMoves.$inferSelect

function stored(row: Row): StoredMove {
  return {
    id: row.id,
    elapsedSeconds: row.elapsedSeconds,
    subject: row.subject ?? null,
    breakIntervalMin: row.breakIntervalMin,
    breakLengthMin: row.breakLengthMin ?? null,
    plannedMinutes: row.plannedMinutes ?? null,
    publishedAtMs: row.publishedAtMs,
  }
}

export function publishMove(
  input: { id: string; actorId: string; publishedAtMs: number } & MovedSession,
): StoredMove {
  getDb()
    .insert(focusSessionMoves)
    .values({
      id: input.id,
      actorId: input.actorId,
      elapsedSeconds: input.elapsedSeconds,
      subject: input.subject,
      breakIntervalMin: input.breakIntervalMin,
      breakLengthMin: input.breakLengthMin,
      publishedAtMs: input.publishedAtMs,
      claimedAtMs: null,
    })
    .run()
  return {
    id: input.id,
    elapsedSeconds: input.elapsedSeconds,
    subject: input.subject,
    breakIntervalMin: input.breakIntervalMin,
    breakLengthMin: input.breakLengthMin,
    publishedAtMs: input.publishedAtMs,
  }
}

/** The newest offer this person has not taken yet, or null. */
export function pendingMoveFor(actorId: string): StoredMove | null {
  const found = getDb()
    .select()
    .from(focusSessionMoves)
    .where(and(eq(focusSessionMoves.actorId, actorId), isNull(focusSessionMoves.claimedAtMs)))
    .orderBy(desc(focusSessionMoves.publishedAtMs))
    .limit(1)
    .all()
  return found[0] === undefined ? null : stored(found[0])
}

export type ClaimResult =
  | { ok: true; move: StoredMove }
  | { ok: false; reason: 'missing' | 'already-claimed' }

/** Take the move. The first caller wins; a later one is told it is taken. */
export function claimMove(id: string, actorId: string, nowMs: number): ClaimResult {
  const db = getDb()
  const row = db
    .select()
    .from(focusSessionMoves)
    .where(and(eq(focusSessionMoves.id, id), eq(focusSessionMoves.actorId, actorId)))
    .all()[0]
  if (row === undefined) return { ok: false, reason: 'missing' }
  if (row.claimedAtMs !== null) return { ok: false, reason: 'already-claimed' }
  const changed = db
    .update(focusSessionMoves)
    .set({ claimedAtMs: nowMs })
    .where(and(eq(focusSessionMoves.id, id), isNull(focusSessionMoves.claimedAtMs)))
    .run()
  // The write is conditional on the column still being null, so a lost race answers the same thing a
  // lost read does rather than handing the same session to two devices.
  if (changed.changes === 0) return { ok: false, reason: 'already-claimed' }
  return { ok: true, move: stored({ ...row, claimedAtMs: nowMs }) }
}
