/**
 * Learning HUB, practice studio sessions repository (migrations 337 and 338, specs 42 and 43).
 *
 * Storage only. The controls and the evaluation rules live in `@learning-hub/core/practice-studio`.
 * Every function takes the owner id and filters by it, so a row of another owner is the same as a row that
 * does not exist: `getSession` returns undefined and `recordAttempt` returns `not_found`. The owner id is
 * the verified principal's actor id, passed in by the route and never read from a request body.
 * Attempts are append-only: there is no update and no delete here.
 */
import { and, asc, desc, eq } from 'drizzle-orm'
import {
  evaluatePractice,
  practiceControlsSchema,
  type PracticeAttempt,
  type PracticeControls,
  type PracticeEvaluation,
} from '@learning-hub/core/practice-studio'
import { getDb, type LearningHubDB } from '../client'
import {
  practiceStudioAttempts,
  practiceStudioSessions,
  type PracticeStudioAttemptRow,
  type PracticeStudioSessionRow,
} from '../schema'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: Date }

export type PracticeStudioName = PracticeStudioSessionRow['studio']

export interface StartSessionInput {
  studio: PracticeStudioName
  topic: string
  controls: PracticeControls
}

export interface SessionView {
  session: PracticeStudioSessionRow
  controls: PracticeControls
  attempts: PracticeStudioAttemptRow[]
  evaluation: PracticeEvaluation | null
}

export type RecordAttemptResult =
  | { ok: true; attempt: PracticeStudioAttemptRow; remaining: number }
  | { ok: false; reason: 'not_found' | 'completed' | 'session_full' }

export type CompleteSessionResult =
  { ok: true; view: SessionView; alreadyCompleted: boolean } | { ok: false; reason: 'not_found' }

export const MAX_LIST = 100

function newId(): string {
  return `pss_${globalThis.crypto.randomUUID().replace(/-/g, '')}`
}

/** Open a session. The controls are stored exactly as the owner asked for them. */
export function startSession(
  ownerId: string,
  input: StartSessionInput,
  opts: Opts = {},
): PracticeStudioSessionRow {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  return db
    .insert(practiceStudioSessions)
    .values({
      id: newId(),
      ownerId,
      studio: input.studio,
      topic: input.topic,
      controlsJson: JSON.stringify(input.controls),
      startedAt: at,
    })
    .returning()
    .get()
}

function readSession(
  db: LearningHubDB,
  ownerId: string,
  id: string,
): PracticeStudioSessionRow | undefined {
  return db
    .select()
    .from(practiceStudioSessions)
    .where(and(eq(practiceStudioSessions.id, id), eq(practiceStudioSessions.ownerId, ownerId)))
    .get()
}

function parseControls(json: string): PracticeControls {
  // A stored row that no longer parses falls back to the defaults rather than failing the page.
  const parsed = practiceControlsSchema.safeParse(safeJson(json))
  return parsed.success ? parsed.data : practiceControlsSchema.parse({})
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return {}
  }
}

function toAttempt(row: PracticeStudioAttemptRow): PracticeAttempt {
  return {
    itemKey: row.itemKey,
    score: row.score,
    hintsUsed: row.hintsUsed,
    latencyMs: row.latencyMs,
    ...(row.confidence === null ? {} : { confidence: row.confidence }),
  }
}

/** One session with its attempts in order. The evaluation is the stored one once completed, live before. */
export function getSession(ownerId: string, id: string, opts: Opts = {}): SessionView | undefined {
  const db = opts.db ?? getDb()
  const session = readSession(db, ownerId, id)
  if (!session) return undefined
  const attempts = db
    .select()
    .from(practiceStudioAttempts)
    .where(
      and(eq(practiceStudioAttempts.sessionId, id), eq(practiceStudioAttempts.ownerId, ownerId)),
    )
    .orderBy(asc(practiceStudioAttempts.seq))
    .all()
  const controls = parseControls(session.controlsJson)
  const evaluation =
    session.evaluationJson !== null
      ? (safeJson(session.evaluationJson) as PracticeEvaluation)
      : evaluatePractice(attempts.map(toAttempt), controls)
  return { session, controls, attempts, evaluation }
}

/** The owner's sessions, newest first. */
export function listSessions(
  ownerId: string,
  opts: Opts & { studio?: PracticeStudioName; limit?: number } = {},
): PracticeStudioSessionRow[] {
  const db = opts.db ?? getDb()
  const limit = Math.min(Math.max(opts.limit ?? 20, 1), MAX_LIST)
  const where = opts.studio
    ? and(
        eq(practiceStudioSessions.ownerId, ownerId),
        eq(practiceStudioSessions.studio, opts.studio),
      )
    : eq(practiceStudioSessions.ownerId, ownerId)
  return db
    .select()
    .from(practiceStudioSessions)
    .where(where)
    .orderBy(desc(practiceStudioSessions.startedAt), desc(practiceStudioSessions.id))
    .limit(limit)
    .all()
}

/**
 * Append one attempt. The session must be the owner's, still active, and not yet at its item count. The
 * sequence number is assigned inside the transaction so two quick taps cannot share one.
 */
export function recordAttempt(
  ownerId: string,
  sessionId: string,
  attempt: PracticeAttempt,
  opts: Opts = {},
): RecordAttemptResult {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  return withTransaction((tx) => {
    const session = readSession(tx as unknown as LearningHubDB, ownerId, sessionId)
    if (!session) return { ok: false, reason: 'not_found' } as const
    if (session.status === 'completed') return { ok: false, reason: 'completed' } as const
    const controls = parseControls(session.controlsJson)
    const last = tx
      .select({ seq: practiceStudioAttempts.seq })
      .from(practiceStudioAttempts)
      .where(eq(practiceStudioAttempts.sessionId, sessionId))
      .orderBy(desc(practiceStudioAttempts.seq))
      .limit(1)
      .get()
    const seq = (last?.seq ?? 0) + 1
    if (seq > controls.itemCount) return { ok: false, reason: 'session_full' } as const
    const row = tx
      .insert(practiceStudioAttempts)
      .values({
        sessionId,
        ownerId,
        seq,
        itemKey: attempt.itemKey,
        score: attempt.score,
        hintsUsed: attempt.hintsUsed,
        latencyMs: attempt.latencyMs,
        confidence: attempt.confidence ?? null,
        createdAt: at,
      })
      .returning()
      .get()
    return { ok: true, attempt: row, remaining: controls.itemCount - seq } as const
  }, db)
}

/** Close a session and store its evaluation. Completing twice returns the stored result unchanged. */
export function completeSession(
  ownerId: string,
  sessionId: string,
  opts: Opts = {},
): CompleteSessionResult {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const before = getSession(ownerId, sessionId, { db })
  if (!before) return { ok: false, reason: 'not_found' }
  if (before.session.status === 'completed') {
    return { ok: true, view: before, alreadyCompleted: true }
  }
  const evaluation = evaluatePractice(before.attempts.map(toAttempt), before.controls)
  db.update(practiceStudioSessions)
    .set({ status: 'completed', completedAt: at, evaluationJson: JSON.stringify(evaluation) })
    .where(
      and(
        eq(practiceStudioSessions.id, sessionId),
        eq(practiceStudioSessions.ownerId, ownerId),
        eq(practiceStudioSessions.status, 'active'),
      ),
    )
    .run()
  const view = getSession(ownerId, sessionId, { db }) as SessionView
  return { ok: true, view, alreadyCompleted: false }
}
