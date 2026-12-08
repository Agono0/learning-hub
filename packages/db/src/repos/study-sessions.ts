/**
 * Learning HUB, study sessions repository (migrations 325 and 326, spec 19 file 04, PLN-132 and PLN-133).
 *
 * Storage only. Whether a start is allowed, whether an edit overlaps another session and which
 * reasons exist are decided by the pure core modules `study-session/start` and
 * `study-session/corrections`; this file persists what they return.
 *
 * Time and recall are separate records: nothing here reads or writes `cards`, `revlog` or any
 * scheduling table, so a correction cannot move a card's due date (PLN-133 rule 4).
 * A correction keeps the original values in an append-only audit row, and a delete is soft, so
 * the audit stays readable. Device-local (sync.ts SKIP_TABLES).
 */
import { and, asc, desc, eq, gte, isNull, lt } from 'drizzle-orm'
import {
  minutesBetween,
  validateSessionEdit,
  type CorrectionInput,
  type StudyCorrectionError,
  type TimedSession,
} from '@learning-hub/core/study-session/corrections'
import type { StartPlan } from '@learning-hub/core/study-session/start'
import { getDb, type LearningHubDB } from '../client'
import {
  studySessionEdits,
  studySessions,
  type StudySessionEditRow,
  type StudySessionRow,
} from '../schema'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: Date }

/**
 * Starting a session is the one write here that carries a scope (#8327). It comes from the caller's
 * principal, never from the start plan, which describes the block and knows nothing about who owns
 * it. `null` is the install's own row: a single-device install, and every row written before the
 * column was filled.
 */
type StartOpts = Opts & { workspaceId?: string | null }

export type CorrectResult =
  | { ok: true; session: StudySessionRow; edit: StudySessionEditRow }
  | { ok: false; reason: 'not_found' }
  | { ok: false; reason: 'invalid'; error: StudyCorrectionError }

function newId(): string {
  return `ses_${globalThis.crypto.randomUUID().replace(/-/g, '')}`
}

const timed = (r: StudySessionRow): TimedSession => ({
  id: r.id,
  startedAt: r.startedAt,
  endedAt: r.endedAt,
})

/** Open a session from a start plan the core approved. */
export function startSession(plan: StartPlan, opts: StartOpts = {}): StudySessionRow {
  const db = opts.db ?? getDb()
  const now = (opts.now ?? new Date()).toISOString()
  const row = {
    id: newId(),
    workspaceId: opts.workspaceId ?? null,
    blockId: plan.blockId,
    courseId: plan.courseId,
    deckId: plan.deckId,
    startedAt: now,
    plannedMinutes: plan.minutes,
    breakMinutes: plan.breakMinutes ?? null,
    createdAt: now,
  }
  db.insert(studySessions).values(row).run()
  return db.select().from(studySessions).where(eq(studySessions.id, row.id)).get()!
}

/** A live (not deleted) session by id. */
export function getSession(id: string, opts: Opts = {}): StudySessionRow | undefined {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(studySessions)
    .where(and(eq(studySessions.id, id), isNull(studySessions.deletedAt)))
    .get()
}

/** The newest session for a block that has not ended: the one the resume prompt offers (PLN-132 rule 4). */
export function findOpenForBlock(blockId: string, opts: Opts = {}): StudySessionRow | undefined {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(studySessions)
    .where(
      and(
        eq(studySessions.blockId, blockId),
        isNull(studySessions.endedAt),
        isNull(studySessions.deletedAt),
      ),
    )
    .orderBy(desc(studySessions.startedAt))
    .get()
}

/** Close a session. Minutes are the tracked work time the client sends; breaks are never in it. Ending twice is a no-op. */
export function endSession(
  id: string,
  input: { workMinutes: number; cardsDone: number; intervalCount: number },
  opts: Opts = {},
): StudySessionRow | undefined {
  const db = opts.db ?? getDb()
  const existing = getSession(id, opts)
  if (!existing) return undefined
  if (existing.endedAt) return existing
  db.update(studySessions)
    .set({
      endedAt: (opts.now ?? new Date()).toISOString(),
      minutes: Math.max(0, Math.round(input.workMinutes)),
      cardsDone: Math.max(0, Math.round(input.cardsDone)),
      intervalCount: Math.max(0, Math.round(input.intervalCount)),
    })
    .where(eq(studySessions.id, id))
    .run()
  return getSession(id, opts)
}

/** Live sessions that started in [fromIso, toIso), oldest first. The weekly report recomputes from this on read. */
export function listSessions(
  range: { fromIso: string; toIso: string },
  opts: Opts = {},
): StudySessionRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(studySessions)
    .where(
      and(
        gte(studySessions.startedAt, range.fromIso),
        lt(studySessions.startedAt, range.toIso),
        isNull(studySessions.deletedAt),
      ),
    )
    .orderBy(asc(studySessions.startedAt))
    .all()
}

/** Audit rows for one session, oldest first. */
export function listEdits(sessionId: string, opts: Opts = {}): StudySessionEditRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(studySessionEdits)
    .where(eq(studySessionEdits.sessionId, sessionId))
    .orderBy(asc(studySessionEdits.id))
    .all()
}

const snapshot = (r: StudySessionRow, deleted: boolean) => ({
  startedAt: r.startedAt,
  endedAt: r.endedAt,
  minutes: r.minutes,
  deleted,
})

/**
 * Edit one session's times or delete it. The audit row and the session change land in one
 * transaction, so there is never a change without its before-copy (PLN-133 rule 2).
 * `allowParallel` is the user's own setting, passed in by the caller: overlap is refused without it.
 */
export function correctSession(
  id: string,
  input: CorrectionInput,
  args: { allowParallel: boolean },
  opts: Opts = {},
): CorrectResult {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date()
  const nowIso = now.toISOString()
  return withTransaction((tx) => {
    const row = tx
      .select()
      .from(studySessions)
      .where(and(eq(studySessions.id, id), isNull(studySessions.deletedAt)))
      .get()
    if (!row) return { ok: false, reason: 'not_found' } as const
    const before = snapshot(row, false)
    let after: ReturnType<typeof snapshot>
    if (input.delete) {
      after = snapshot(row, true)
      tx.update(studySessions)
        .set({ deletedAt: nowIso, corrected: true })
        .where(eq(studySessions.id, id))
        .run()
    } else {
      const day = row.startedAt.slice(0, 10)
      // Same-day neighbours are enough to check overlap for a time edit that stays on its day;
      // an edit that moves across days widens the range by a day on each side.
      const others = tx
        .select()
        .from(studySessions)
        .where(
          and(
            isNull(studySessions.deletedAt),
            gte(studySessions.startedAt, shiftDay(day, -1)),
            lt(studySessions.startedAt, shiftDay(day, 2)),
          ),
        )
        .all()
        .map(timed)
      const checked = validateSessionEdit({
        session: timed(row),
        others,
        input,
        allowParallel: args.allowParallel,
        nowIso,
      })
      if (!checked.ok) return { ok: false, reason: 'invalid', error: checked.error } as const
      after = {
        startedAt: checked.startedAt,
        endedAt: checked.endedAt,
        minutes: minutesBetween(checked.startedAt, checked.endedAt),
        deleted: false,
      }
      tx.update(studySessions)
        .set({
          startedAt: after.startedAt,
          endedAt: after.endedAt,
          minutes: after.minutes,
          corrected: true,
        })
        .where(eq(studySessions.id, id))
        .run()
    }
    tx.insert(studySessionEdits)
      .values({
        sessionId: id,
        beforeJson: JSON.stringify(before),
        afterJson: JSON.stringify(after),
        reason: input.reason,
        note: input.note ?? '',
        at: nowIso,
      })
      .run()
    const edit = tx
      .select()
      .from(studySessionEdits)
      .where(eq(studySessionEdits.sessionId, id))
      .orderBy(desc(studySessionEdits.id))
      .get()!
    const session = tx.select().from(studySessions).where(eq(studySessions.id, id)).get()!
    return { ok: true, session, edit } as const
  }, db)
}

/** `YYYY-MM-DD` shifted by whole days, as a UTC midnight ISO string (a range bound, not a calendar answer). */
function shiftDay(day: string, delta: number): string {
  const d = new Date(`${day}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString()
}
