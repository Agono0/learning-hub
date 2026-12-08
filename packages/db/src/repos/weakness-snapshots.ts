/**
 * Learning HUB, weakness snapshot repository (migration 334, spec 46.06 MTC-605).
 *
 * Storage only. The counts are gathered by the route from the same sources the weakness page reads;
 * this module keeps one row per owner per day and reads the history back, newest first. Every function
 * takes the owner id and filters by it, so a row of another owner is the same as a row that does not
 * exist. The owner id is the verified principal's actor id, passed in by the route and never read from
 * a request body. A second snapshot on the same day replaces the first, so a refresh cannot stack rows.
 *
 * #8234: the row also records WHICH scope each count was taken over, because a snapshot is a claim
 * about what the caller was looking at and a number with no scope in it cannot be read back. The two
 * card counts are the caller's workspace's cards, which is `workspace_id` - a column the table has
 * carried since migration 769 and that nothing wrote until now, so every older row's null means what
 * it always meant, the install's own curriculum. The overconfidence count is the caller's own reviews,
 * which is `owner_id` itself: the row's owner and the counted seat are the same id.
 */
import { and, desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { weaknessSnapshots, type WeaknessSnapshotRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date }

export const MAX_LIST = 90

export interface WeaknessCounts {
  totalCards: number
  leechCount: number
  overconfidentCards: number
  leechThreshold: number
  /**
   * The workspace the two card counts were taken over (#8234). `null` is the install's own curriculum,
   * the meaning a row written before this carried. Optional so a caller with no workspace to name
   * writes null rather than guessing one.
   */
  workspaceId?: string | null
}

/** UTC calendar day, the key a snapshot is filed under. */
export function dayOf(at: Date): string {
  return at.toISOString().slice(0, 10)
}

function newId(): string {
  return `wks_${globalThis.crypto.randomUUID().replace(/-/g, '')}`
}

/** Store today's counts for this owner, replacing an earlier snapshot of the same day. */
export function recordSnapshot(
  ownerId: string,
  counts: WeaknessCounts,
  opts: Opts = {},
): WeaknessSnapshotRow {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date()
  const row = {
    ownerId,
    workspaceId: counts.workspaceId ?? null,
    day: dayOf(now),
    takenAt: now.toISOString(),
    totalCards: Math.max(0, Math.trunc(counts.totalCards)),
    leechCount: Math.max(0, Math.trunc(counts.leechCount)),
    overconfidentCards: Math.max(0, Math.trunc(counts.overconfidentCards)),
    leechThreshold: Math.max(1, Math.trunc(counts.leechThreshold)),
  }
  return db
    .insert(weaknessSnapshots)
    .values({ id: newId(), ...row })
    .onConflictDoUpdate({
      target: [weaknessSnapshots.ownerId, weaknessSnapshots.day],
      set: {
        workspaceId: row.workspaceId,
        takenAt: row.takenAt,
        totalCards: row.totalCards,
        leechCount: row.leechCount,
        overconfidentCards: row.overconfidentCards,
        leechThreshold: row.leechThreshold,
      },
    })
    .returning()
    .get()
}

/** Newest first, capped at `MAX_LIST`. */
export function listSnapshots(
  ownerId: string,
  limit: number = 30,
  opts: Opts = {},
): WeaknessSnapshotRow[] {
  const db = opts.db ?? getDb()
  const cap = Math.max(1, Math.min(MAX_LIST, Math.trunc(limit)))
  return db
    .select()
    .from(weaknessSnapshots)
    .where(eq(weaknessSnapshots.ownerId, ownerId))
    .orderBy(desc(weaknessSnapshots.day))
    .limit(cap)
    .all()
}

/** The snapshot of one day for this owner, or undefined. */
export function getSnapshot(
  ownerId: string,
  day: string,
  opts: Opts = {},
): WeaknessSnapshotRow | undefined {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(weaknessSnapshots)
    .where(and(eq(weaknessSnapshots.ownerId, ownerId), eq(weaknessSnapshots.day, day)))
    .get()
}
