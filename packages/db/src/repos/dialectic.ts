/**
 * Learning HUB — Multi-Agent Dialectic Arena DB Repository.
 */
import { rowLimit } from '../limits'
import { desc, eq } from 'drizzle-orm'
import { type DebateTurn } from '@learning-hub/core/dialectic/index'

import { getDb, type LearningHubDB } from '../client'
import { dialecticArenaDebates } from '../schema'
import { awardXp } from './xp'
import { withTransaction } from '../transaction'
import { debateTurnSchema } from '@learning-hub/core/dialectic/dialectic.schema'



export function recordDialecticDebate(
  data: {
    topic: string
    thesisAgentRole: string
    antithesisAgentRole: string
    transcript: DebateTurn[]
    learnerVerdict?: string
    learnerScore?: number
  },
  database?: LearningHubDB,
): typeof dialecticArenaDebates.$inferSelect {
  const db = database ?? getDb()
  const nowIso = new Date().toISOString()

  const [row] = db
    .insert(dialecticArenaDebates)
    .values({
      topic: data.topic,
      thesisAgentRole: data.thesisAgentRole,
      antithesisAgentRole: data.antithesisAgentRole,
      transcript: data.transcript,
      learnerVerdict: data.learnerVerdict,
      learnerScore: data.learnerScore ?? 0,
      createdAt: nowIso,
    })
    .returning()
    .all()

  return row!
}

export function listDialecticDebates(
  limit = 20,
  database?: LearningHubDB,
): (typeof dialecticArenaDebates.$inferSelect)[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(dialecticArenaDebates)
    .orderBy(desc(dialecticArenaDebates.createdAt))
    .limit(rowLimit(limit))
    .all()
}

export function getDialecticDebate(
  id: number,
  database?: LearningHubDB,
): typeof dialecticArenaDebates.$inferSelect | undefined {
  const db = database ?? getDb()
  return db.select().from(dialecticArenaDebates).where(eq(dialecticArenaDebates.id, id)).get()
}

/** The transcript cap every surface shares: a debate holds at most this many turns. */
export const MAX_DEBATE_TRANSCRIPT_TURNS = 100

export type AppendTurnFailure =
  'not_found' | 'invalid_turn' | 'duplicate_turn_id' | 'transcript_full'

export type AppendTurnResult =
  | { ok: true; debate: typeof dialecticArenaDebates.$inferSelect }
  | { ok: false; reason: AppendTurnFailure }

/**
 * Append a turn to an existing dialectic debate's transcript (DIA-106, DIA-504).
 *
 * One transaction reads the row and writes the whole array back, so two
 * concurrent appends serialise instead of losing one turn. The turn is parsed by
 * `debateTurnSchema` (trimmed text, known speaker) and its id must be unique in
 * the transcript, which the custom-transcript path already enforced. A ruling
 * and its score are left untouched: appending never clears what was ruled.
 *
 * Returns a reason instead of a bare undefined so a caller can tell a missing
 * debate from a duplicate turn id or a full transcript.
 */
export function appendDialecticTurnSafely(
  debateId: number,
  turn: DebateTurn,
  database?: LearningHubDB,
): AppendTurnResult {
  const parsed = debateTurnSchema.safeParse(turn)
  if (!parsed.success) return { ok: false, reason: 'invalid_turn' }

  return withTransaction((tx) => {
    const existing = tx
      .select()
      .from(dialecticArenaDebates)
      .where(eq(dialecticArenaDebates.id, debateId))
      .get()
    if (!existing) return { ok: false, reason: 'not_found' } as const

    const transcript = existing.transcript ?? []
    if (transcript.length >= MAX_DEBATE_TRANSCRIPT_TURNS) {
      return { ok: false, reason: 'transcript_full' } as const
    }
    if (transcript.some((t) => t.id === parsed.data.id)) {
      return { ok: false, reason: 'duplicate_turn_id' } as const
    }

    const [updated] = tx
      .update(dialecticArenaDebates)
      .set({ transcript: [...transcript, parsed.data] })
      .where(eq(dialecticArenaDebates.id, debateId))
      .returning()
      .all()
    return { ok: true, debate: updated! } as const
  }, database)
}

/**
 * Legacy shape kept for callers that only need the row: the same append through
 * the checked path above, `undefined` when the turn could not be stored.
 */
export function appendDialecticTurn(
  debateId: number,
  turn: DebateTurn,
  database?: LearningHubDB,
): typeof dialecticArenaDebates.$inferSelect | undefined {
  const result = appendDialecticTurnSafely(debateId, turn, database)
  return result.ok ? result.debate : undefined
}

/**
 * Store the learner's ruling on a debate and, when `xp > 0`, append the matching
 * `xp_events` row — one transaction, so XP can never exist without its verdict.
 * XP is only granted the FIRST time a debate gets a verdict (re-submitting edits
 * the ruling but does not farm XP). Returns the updated row and the XP actually
 * awarded, or undefined when the debate does not exist.
 */
export function submitDialecticVerdict(
  id: number,
  verdict: string,
  score: number,
  xp: number,
  database?: LearningHubDB,
): { debate: typeof dialecticArenaDebates.$inferSelect; xpAwarded: number } | undefined {
  return withTransaction((tx) => {
    const existing = tx
      .select()
      .from(dialecticArenaDebates)
      .where(eq(dialecticArenaDebates.id, id))
      .get()
    if (!existing) return undefined
    const learnerScore = Math.max(0, Math.min(100, Math.round(score)))
    const [debate] = tx
      .update(dialecticArenaDebates)
      .set({ learnerVerdict: verdict, learnerScore })
      .where(eq(dialecticArenaDebates.id, id))
      .returning()
      .all()
    const xpAwarded = existing.learnerVerdict == null && xp > 0 ? Math.round(xp) : 0
    if (xpAwarded > 0) {
      // Rule 7: XP via the canonical awardXp path (repos/xp.ts).
      awardXp(tx, {
        source: 'debate',
        amount: xpAwarded,
        meta: { debateId: id, score: learnerScore },
      })
    }
    return { debate: debate!, xpAwarded }
  }, database)
}
