/**
 * Coherence priming repository.
 *
 * One row per completed paced-breathing session: the protocol, the window, the duration and the
 * surface that ran it. The studio's HRV figures are not stored — they are estimated from a
 * breath-generated interval stream, so they describe the pacing and not the heart, and a history
 * is the worst place for an estimate to be mistaken for a measurement.
 *
 * The table is append-only: a session that happened is history, not state to be edited.
 */
import { desc, sql } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { coherencePrimingSessions } from '../schema'

export type PrimingSessionRow = typeof coherencePrimingSessions.$inferSelect

/** Which surface ran the session. Kept as text so a new surface does not need a migration. */
export type PrimingSource = 'review' | 'physiology'

export interface SavePrimingSessionInput {
  protocol: string
  /** ISO timestamp when the session started. */
  startedAt: string
  /** ISO timestamp when it completed. */
  completedAt: string
  durationSeconds: number
  source: PrimingSource
}

/** Store one completed session and return the row it wrote. */
export function savePrimingSession(
  input: SavePrimingSessionInput,
  database?: LearningHubDB,
): PrimingSessionRow {
  const conn = database ?? getDb()
  return conn
    .insert(coherencePrimingSessions)
    .values({
      protocol: input.protocol,
      startedAt: input.startedAt,
      completedAt: input.completedAt,
      durationSeconds: Math.max(0, Math.round(input.durationSeconds)),
      source: input.source,
    })
    .returning()
    .get()
}

/** Newest first, capped so a surface never renders an unbounded history. */
export function listPrimingSessions(limit = 10, database?: LearningHubDB): PrimingSessionRow[] {
  const conn = database ?? getDb()
  const cap = Math.min(Math.max(Math.trunc(limit), 1), 100)
  return conn
    .select()
    .from(coherencePrimingSessions)
    .orderBy(desc(coherencePrimingSessions.completedAt), desc(coherencePrimingSessions.id))
    .limit(cap)
    .all()
}

export interface PrimingSummary {
  /** How many sessions are recorded. */
  total: number
  /** Newest session, or null before the first one. */
  last: PrimingSessionRow | null
}

/** What a surface shows without loading the whole history. */
export function primingSummary(database?: LearningHubDB): PrimingSummary {
  const conn = database ?? getDb()
  const row = conn
    .select({ total: sql<number>`count(*)` })
    .from(coherencePrimingSessions)
    .get()
  const last =
    conn
      .select()
      .from(coherencePrimingSessions)
      .orderBy(desc(coherencePrimingSessions.completedAt), desc(coherencePrimingSessions.id))
      .limit(1)
      .get() ?? null
  return { total: row?.total ?? 0, last }
}
