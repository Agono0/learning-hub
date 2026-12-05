import { and, eq, lt } from 'drizzle-orm'
import { isSkippableAgendaKind } from '@learning-hub/core/agenda'
import { getDb, type LearningHubDB } from '../client'
import { agendaSkips } from '../schema'

/**
 * Agenda skips (AGD-114): a learner hides a soft row (lesson, focus, quest,
 * journal) for the rest of the agenda day. A skip is keyed by the day key, so
 * it ends by itself when the key changes. Exams and due cards cannot be
 * skipped. Device-local.
 */

/** Kinds skipped for `day`, oldest first. */
export function getAgendaSkippedKinds(day: string, opts: { db?: LearningHubDB } = {}): string[] {
  const db = opts.db ?? getDb()
  return db
    .select({ kind: agendaSkips.kind })
    .from(agendaSkips)
    .where(eq(agendaSkips.dayKey, day))
    .orderBy(agendaSkips.createdAt)
    .all()
    .map((r) => r.kind)
}

/** Skip `kind` for `day`. Returns false for a kind that may not be skipped. Idempotent. */
export function skipAgendaKind(
  day: string,
  kind: string,
  opts: { db?: LearningHubDB; now?: Date } = {},
): boolean {
  if (!isSkippableAgendaKind(kind)) return false
  const db = opts.db ?? getDb()
  const now = (opts.now ?? new Date()).getTime()
  db.insert(agendaSkips).values({ dayKey: day, kind, createdAt: now }).onConflictDoNothing().run()
  // Older days never matter again, so they are dropped on the next write.
  db.delete(agendaSkips).where(lt(agendaSkips.dayKey, day)).run()
  return true
}

/** Undo a skip. True when a row was removed. */
export function unskipAgendaKind(
  day: string,
  kind: string,
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const gone = db
    .delete(agendaSkips)
    .where(and(eq(agendaSkips.dayKey, day), eq(agendaSkips.kind, kind)))
    .returning({ kind: agendaSkips.kind })
    .all()
  return gone.length > 0
}
