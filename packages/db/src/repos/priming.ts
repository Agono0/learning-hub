/**
 * Priming sessions repository (migration 754): the write and read path behind the Coherence
 * studio's completion handler.
 *
 * The studio used to run its pacer and store nothing, so a priming session left no trace and the
 * feature could not be read back anywhere. `recordPrimingSession` is what the completion handler
 * calls; `getPrimingSessions` is the read that makes the result visible, and it returns the rows
 * together with the summary a screen prints above them.
 *
 * Storage only. What a session may claim is decided in `@learning-hub/core/coherence/priming`, which
 * is also where the numbers a list adds up to are computed. Nothing here reads a pulse, and no
 * column here can be turned into a heart-rate, HRV, coherence or readiness figure.
 *
 * Synced between devices (not in `sync.ts` SKIP_TABLES): a session is the person's own practice
 * history, and the same session recorded on two devices must merge into one row, which is what its
 * natural key in `computeRecordNaturalKey` is for.
 */
import { desc } from 'drizzle-orm'
import {
  summarizePrimingSessions,
  type PrimingSessionInput,
  type PrimingSummary,
} from '@learning-hub/core/coherence/priming'
import { dayKey } from '@learning-hub/core/streaks'
import { getDb, type LearningHubDB } from '../client'
import { rowLimit } from '../limits'
import { primingSessions, type PrimingSessionRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date }

/** Ids are prefixed like the rest of the session tables, so a row says what it is at a glance. */
function newId(): string {
  return `prs_${globalThis.crypto.randomUUID().replace(/-/g, '')}`
}

/**
 * Store one finished session.
 *
 * The body was already validated against `primingSessionInputSchema` at the route boundary; this
 * repeats no range checks, so the one place that decides what a valid session is stays the schema.
 * `localDate` is frozen from the session's own start instant in the reader's offset, so the day a
 * session belongs to does not change when the row is read on another device.
 */
export function recordPrimingSession(
  input: PrimingSessionInput,
  opts: Opts = {},
): PrimingSessionRow {
  const db = opts.db ?? getDb()
  const now = (opts.now ?? new Date()).toISOString()
  const startedAt = new Date(input.startedAt)
  const [row] = db
    .insert(primingSessions)
    .values({
      id: newId(),
      protocol: input.protocol,
      startedAt: input.startedAt,
      endedAt: input.endedAt,
      localDate: dayKey(startedAt, input.tzOffset ?? 0),
      plannedSeconds: input.plannedSeconds,
      practicedSeconds: input.practicedSeconds,
      completedCycles: input.completedCycles,
      taps: input.taps,
      source: input.source,
      createdAt: now,
    })
    .returning()
    .all()
  return row!
}

/** Recorded sessions, newest first. `limit` is clamped by `rowLimit`. */
export function listPrimingSessions(
  opts: { limit?: number; db?: LearningHubDB } = {},
): PrimingSessionRow[] {
  const db = opts.db ?? getDb()
  const limit = opts.limit ?? 20
  return db
    .select()
    .from(primingSessions)
    .orderBy(desc(primingSessions.startedAt))
    .limit(rowLimit(limit))
    .all()
}

/**
 * The read the physiology page makes: the newest sessions plus what they add up to.
 *
 * `today` is the reader's local day key, so the summary's "today" count is their calendar day rather
 * than UTC's. The summary is computed from the rows returned, so a screen that shows twenty rows is
 * describing those twenty sessions and not an older history it cannot see.
 */
export function getPrimingSessions(
  opts: { limit?: number; today?: string; db?: LearningHubDB } = {},
): { sessions: PrimingSessionRow[]; summary: PrimingSummary } {
  const sessions = listPrimingSessions({ limit: opts.limit, db: opts.db })
  return { sessions, summary: summarizePrimingSessions(sessions, { today: opts.today }) }
}
