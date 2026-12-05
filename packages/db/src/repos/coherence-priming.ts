/**
 * Coherence priming repository.
 *
 * One row per completed 0.1 Hz baroreflex-resonance session. The studio in
 * `apps/web/src/components/BreathingCoherenceStudio.tsx` computes the metrics with
 * `@learning-hub/core/coherence`; this repo is the only place they are stored, and it keeps the
 * table append-only — a finished session is history, not state to be edited.
 *
 * The numbers describe a breathing session (inter-beat intervals collected while the pacer ran).
 * They are a derived measurement, not a diagnosis, and nothing here ranks a person by them.
 */
import { desc, sql } from 'drizzle-orm'
import type { HrvMetrics } from '@learning-hub/core/coherence'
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
  metrics: HrvMetrics
}

/** Store one completed priming session and return the row it wrote. */
export function savePrimingSession(
  input: SavePrimingSessionInput,
  database?: LearningHubDB,
): PrimingSessionRow {
  const conn = database ?? getDb()
  const m = input.metrics
  return conn
    .insert(coherencePrimingSessions)
    .values({
      protocol: input.protocol,
      startedAt: input.startedAt,
      completedAt: input.completedAt,
      durationSeconds: Math.max(0, Math.round(input.durationSeconds)),
      source: input.source,
      meanIbiMs: m.meanIbiMs,
      heartRateBpm: m.heartRateBpm,
      rmssd: m.rmssd,
      sdnn: m.sdnn,
      pnn50: m.pnn50,
      coherenceRatio: m.coherenceRatio,
      coherenceTier: m.coherenceTier,
      autonomicState: m.autonomicState,
      cognitiveReadinessScore: m.cognitiveReadinessScore,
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
