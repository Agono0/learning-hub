/**
 * Learning HUB, self-regulated learning session repository (migration 271, spec 46.01 MTC-107).
 *
 * Storage only. The three phase scores and the maturity index they produce are computed in
 * `@learning-hub/core/srl`; this module writes the plan, then the metrics on completion, and reads the
 * history back. Every function takes the owner id and filters by it, so a row of another owner is the
 * same as a row that does not exist. The owner id is the verified principal's actor id, passed in by the
 * route and never read from a request body. A completed session keeps its metrics: completing twice is a
 * no-op that reports `alreadyCompleted`, so a retried request cannot rewrite an index.
 */
import { and, desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { srlSessions, type SrlSessionRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date }

export const MAX_LIST = 50

export interface StartSrlSessionInput {
  challengeId: string
  goalOrientation: string
  goalStatement: string
  copes: Record<string, string>
  checkpointIds: string[]
  attributionId?: string | null
  selfEvaluation?: number
  adaptivePlan?: string
}

/** What a completed session stores: the three phase scores (0..1) and the index they produce. */
export interface SrlMetricsRecord {
  cyclicalMaturityIndex: number
  maturityTier: string
  forethoughtScore: number
  volitionalScore: number
  attributionScore: number
}

export type CompleteSrlSessionResult =
  | { ok: true; session: SrlSessionRow; alreadyCompleted: boolean }
  | { ok: false; reason: 'not_found' }

function newId(): string {
  return `srls_${globalThis.crypto.randomUUID().replace(/-/g, '')}`
}

/** Open a session with the plan the learner set in the forethought phase. */
export function startSession(
  ownerId: string,
  input: StartSrlSessionInput,
  opts: Opts = {},
): SrlSessionRow {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  return db
    .insert(srlSessions)
    .values({
      id: newId(),
      ownerId,
      challengeId: input.challengeId,
      goalOrientation: input.goalOrientation,
      goalStatement: input.goalStatement,
      copesJson: JSON.stringify(input.copes),
      checkpointIdsJson: JSON.stringify(input.checkpointIds),
      attributionId: input.attributionId ?? null,
      selfEvaluation: input.selfEvaluation ?? 0.5,
      adaptivePlan: input.adaptivePlan ?? '',
      startedAt: at,
    })
    .returning()
    .get()
}

/** One session of this owner, or undefined. Another owner's id is the same as a missing one. */
export function getSession(
  ownerId: string,
  id: string,
  opts: Opts = {},
): SrlSessionRow | undefined {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(srlSessions)
    .where(and(eq(srlSessions.ownerId, ownerId), eq(srlSessions.id, id)))
    .get()
}

/** Newest first, which is the index history the studio trends. */
export function listSessions(
  ownerId: string,
  limit: number = 20,
  opts: Opts = {},
): SrlSessionRow[] {
  const db = opts.db ?? getDb()
  const cap = Math.max(1, Math.min(MAX_LIST, Math.trunc(limit)))
  return db
    .select()
    .from(srlSessions)
    .where(eq(srlSessions.ownerId, ownerId))
    .orderBy(desc(srlSessions.startedAt))
    .limit(cap)
    .all()
}

/**
 * Close a session and store its metrics. A session that is already completed is returned unchanged with
 * `alreadyCompleted: true`, so a retry never overwrites the index the learner already saw.
 */
export function completeSession(
  ownerId: string,
  id: string,
  metrics: SrlMetricsRecord,
  opts: Opts = {},
): CompleteSrlSessionResult {
  const db = opts.db ?? getDb()
  const found = getSession(ownerId, id, opts)
  if (!found) return { ok: false, reason: 'not_found' }
  if (found.status === 'completed') return { ok: true, session: found, alreadyCompleted: true }
  const at = (opts.now ?? new Date()).toISOString()
  const updated = db
    .update(srlSessions)
    .set({
      status: 'completed',
      completedAt: at,
      metricsJson: JSON.stringify(metrics),
    })
    .where(and(eq(srlSessions.ownerId, ownerId), eq(srlSessions.id, id)))
    .returning()
    .get()
  return { ok: true, session: updated, alreadyCompleted: false }
}

/** The stored metrics of a session, or null while it is still open. */
export function readMetrics(row: SrlSessionRow): SrlMetricsRecord | null {
  if (!row.metricsJson) return null
  try {
    return JSON.parse(row.metricsJson) as SrlMetricsRecord
  } catch {
    return null
  }
}

/** The stored COPES settings and completed checkpoint ids of a session. */
export function readPlan(row: SrlSessionRow): {
  copes: Record<string, string>
  checkpointIds: string[]
} {
  const parse = <T>(raw: string, fallback: T): T => {
    try {
      return JSON.parse(raw) as T
    } catch {
      return fallback
    }
  }
  return {
    copes: parse<Record<string, string>>(row.copesJson, {}),
    checkpointIds: parse<string[]>(row.checkpointIdsJson, []),
  }
}
