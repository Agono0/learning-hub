/**
 * Learning HUB, saved SRL sessions repository (migration 331, spec 46.01 MTC-107).
 *
 * Storage only. The scoring lives in `@learning-hub/core` (`deriveSrlSession`); the route derives the index,
 * tier and goal attainment from the learner's scores and passes both here, so nothing a client sends is
 * stored as a derived value. Every read is scoped to one owner, and rows are only ever added.
 */
import { and, asc, desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../index'
import { srlCycles, type SrlCycleRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date; id?: string }

export interface SrlSessionRecord {
  ownerId: string
  challengeId?: string | null
  forethoughtScore: number
  volitionalScore: number
  attributionScore: number
  selfEvaluationScore: number
  accurateAttribution: boolean
  maturityIndex: number
  tier: string
  goalAttainment: number
}

/** Hard ceiling on one read, so a long history never becomes an unbounded response. */
export const SRL_CYCLES_MAX_LIST = 200

export function recordSrlCycle(input: SrlSessionRecord, opts: Opts = {}): SrlCycleRow {
  const db = opts.db ?? getDb()
  return db
    .insert(srlCycles)
    .values({
      id: opts.id ?? crypto.randomUUID(),
      ownerId: input.ownerId,
      challengeId: input.challengeId ?? null,
      forethoughtScore: input.forethoughtScore,
      volitionalScore: input.volitionalScore,
      attributionScore: input.attributionScore,
      selfEvaluationScore: input.selfEvaluationScore,
      accurateAttribution: input.accurateAttribution,
      maturityIndex: input.maturityIndex,
      tier: input.tier,
      goalAttainment: input.goalAttainment,
      createdAt: (opts.now ?? new Date()).toISOString(),
    })
    .returning()
    .get()
}

/** The owner's sessions, newest first. */
export function listSrlCycles(
  ownerId: string,
  opts: Opts & { limit?: number } = {},
): SrlCycleRow[] {
  const db = opts.db ?? getDb()
  const limit = Math.min(Math.max(Math.trunc(opts.limit ?? 30), 1), SRL_CYCLES_MAX_LIST)
  return db
    .select()
    .from(srlCycles)
    .where(eq(srlCycles.ownerId, ownerId))
    .orderBy(desc(srlCycles.createdAt), desc(srlCycles.id))
    .limit(limit)
    .all()
}

/** The owner's maturity indexes, oldest first, for the most recent `limit` sessions. */
export function srlIndexSeries(
  ownerId: string,
  opts: Opts & { limit?: number } = {},
): { createdAt: string; maturityIndex: number }[] {
  return listSrlCycles(ownerId, opts)
    .map((r) => ({ createdAt: r.createdAt, maturityIndex: r.maturityIndex }))
    .reverse()
}

export function getSrlSession(
  ownerId: string,
  id: string,
  opts: Opts = {},
): SrlCycleRow | undefined {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(srlCycles)
    .where(and(eq(srlCycles.ownerId, ownerId), eq(srlCycles.id, id)))
    .get()
}

/** Kept for callers that want the full history in time order (export). Bounded by the same ceiling. */
export function listSrlCyclesAscending(ownerId: string, opts: Opts = {}): SrlCycleRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(srlCycles)
    .where(eq(srlCycles.ownerId, ownerId))
    .orderBy(asc(srlCycles.createdAt), asc(srlCycles.id))
    .limit(SRL_CYCLES_MAX_LIST)
    .all()
}
