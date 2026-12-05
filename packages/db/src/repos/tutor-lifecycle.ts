/**
 * A tutor stopping and returning (spec SOC-1106). Rules come from `@learning-hub/core/tutoring`.
 * Stopping clears the windows, hides the profile and declines the open requests with a stated
 * reason, and it keeps every session record already held. Returning needs windows set again, so a
 * tutor who comes back is listed only once they have said when they are free. No money is involved
 * and nothing here stores content.
 */
import { and, desc, eq, gt, isNull, lte } from 'drizzle-orm'
import { buildStopRecord, judgeResume, sessionsToCancel } from '@learning-hub/core/tutoring'
import { getDb, type LearningHubDB } from '../client'
import {
  tutorBlocks,
  tutorProfiles,
  tutorRequests,
  tutorSessions,
  tutorStopNotices,
  tutorStops,
  tutorWindows,
} from '../schema'

export type StopVerdict =
  | { ok: true; declinedCount: number; stoppedAt: number; notifiedCount: number }
  | { ok: false; error: { code: 'not_a_tutor' } }

export type TutorResumeVerdict =
  { ok: true } | { ok: false; error: { code: 'not_a_tutor' } | { code: 'no_windows' } }

/**
 * Stop tutoring: clear the windows, hide the profile, decline the open requests with the reason
 * `tutor_stopped`, and record the time with the count of requests declined.
 */
export function stopTutoring(
  input: { tutor: string; now: number },
  database?: LearningHubDB,
): StopVerdict {
  const db = database ?? getDb()
  const profile = db
    .select({ alias: tutorProfiles.alias })
    .from(tutorProfiles)
    .where(eq(tutorProfiles.alias, input.tutor))
    .get()
  if (!profile) return { ok: false, error: { code: 'not_a_tutor' } }

  const open = db
    .select({ id: tutorRequests.id })
    .from(tutorRequests)
    .where(and(eq(tutorRequests.tutor, input.tutor), eq(tutorRequests.state, 'pending')))
    .all()

  db.update(tutorRequests)
    .set({ state: 'declined', declineReason: 'tutor_stopped', answeredAt: input.now })
    .where(and(eq(tutorRequests.tutor, input.tutor), eq(tutorRequests.state, 'pending')))
    .run()
  db.delete(tutorWindows).where(eq(tutorWindows.alias, input.tutor)).run()
  db.update(tutorProfiles)
    .set({ paused: true, updatedAt: input.now })
    .where(eq(tutorProfiles.alias, input.tutor))
    .run()

  const record = buildStopRecord(input.now, open.length)
  const stopId = `tstop_${input.tutor}_${input.now}`
  db.insert(tutorStops)
    .values({ id: stopId, tutor: input.tutor, ...record })
    .onConflictDoNothing()
    .run()

  // A stop cancels the sessions that have not started inside the notice lead and tells each learner
  // once, in the same call that sets the mark (SOC-1106 rule 2). A notice is never written twice
  // for the same session, so a resume and a second stop cannot tell the same learner again.
  const upcoming = db
    .select({
      id: tutorSessions.id,
      learner: tutorSessions.learner,
      startsAt: tutorSessions.startsAt,
    })
    .from(tutorSessions)
    .where(
      and(
        eq(tutorSessions.tutor, input.tutor),
        gt(tutorSessions.startsAt, input.now),
        lte(tutorSessions.startsAt, input.now + 7 * 86_400_000),
      ),
    )
    .all()
  const cancelling = sessionsToCancel(upcoming, input.now)
  for (const session of cancelling) {
    db.update(tutorSessions)
      .set({ cancelledBy: 'tutor', cancelledAt: input.now })
      .where(eq(tutorSessions.id, session.id))
      .run()
    const told = db
      .select({ id: tutorStopNotices.id })
      .from(tutorStopNotices)
      .where(eq(tutorStopNotices.sessionId, session.id))
      .get()
    if (!told) {
      db.insert(tutorStopNotices)
        .values({
          id: `tsn_${session.id}`,
          stopId,
          learner: session.learner,
          sessionId: session.id,
          sentAt: input.now,
        })
        .onConflictDoNothing()
        .run()
    }
  }

  return {
    ok: true,
    declinedCount: record.declinedCount,
    stoppedAt: record.stoppedAt,
    notifiedCount: cancelling.length,
  }
}

/**
 * Return to tutoring. Windows must exist first, because the old ones are never restored silently;
 * the profile is listed again only after that.
 */
export function resumeTutoring(
  input: { tutor: string; now: number },
  database?: LearningHubDB,
): TutorResumeVerdict {
  const db = database ?? getDb()
  const profile = db
    .select({ alias: tutorProfiles.alias })
    .from(tutorProfiles)
    .where(eq(tutorProfiles.alias, input.tutor))
    .get()
  if (!profile) return { ok: false, error: { code: 'not_a_tutor' } }

  const windows = db
    .select({ id: tutorWindows.id })
    .from(tutorWindows)
    .where(eq(tutorWindows.alias, input.tutor))
    .all()
  const verdict = judgeResume(windows.length)
  if (!verdict.ok) return { ok: false, error: { code: 'no_windows' } }

  const openStop = db
    .select({ id: tutorStops.id })
    .from(tutorStops)
    .where(and(eq(tutorStops.tutor, input.tutor), isNull(tutorStops.resumedAt)))
    .orderBy(desc(tutorStops.stoppedAt))
    .get()
  if (openStop) {
    db.update(tutorStops).set({ resumedAt: input.now }).where(eq(tutorStops.id, openStop.id)).run()
  }
  db.update(tutorProfiles)
    .set({ paused: false, updatedAt: input.now })
    .where(eq(tutorProfiles.alias, input.tutor))
    .run()
  return { ok: true }
}

/** Every stop and return, newest first, for the tutor's own view. */
export function stopHistory(tutor: string, database?: LearningHubDB) {
  const db = database ?? getDb()
  return db
    .select()
    .from(tutorStops)
    .where(eq(tutorStops.tutor, tutor))
    .orderBy(desc(tutorStops.stoppedAt))
    .all()
}

/** A tutor refuses one learner for good (SOC-1107 rules 5 and 6). The learner is never told. */
export function blockLearner(
  input: { tutor: string; learner: string; now: number },
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: { code: 'same_person' } } {
  if (input.tutor === input.learner) return { ok: false, error: { code: 'same_person' } }
  const db = database ?? getDb()
  db.insert(tutorBlocks)
    .values({ tutor: input.tutor, learner: input.learner, createdAt: input.now })
    .onConflictDoNothing()
    .run()
  return { ok: true }
}

/** Lift a block. The row is the only record, so lifting it leaves nothing behind. */
export function unblockLearner(
  input: { tutor: string; learner: string },
  database?: LearningHubDB,
): { ok: true; removed: boolean } {
  const db = database ?? getDb()
  const row = db
    .select({ tutor: tutorBlocks.tutor })
    .from(tutorBlocks)
    .where(and(eq(tutorBlocks.tutor, input.tutor), eq(tutorBlocks.learner, input.learner)))
    .get()
  if (!row) return { ok: true, removed: false }
  db.delete(tutorBlocks)
    .where(and(eq(tutorBlocks.tutor, input.tutor), eq(tutorBlocks.learner, input.learner)))
    .run()
  return { ok: true, removed: true }
}

export function isBlockedByTutor(
  tutor: string,
  learner: string,
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  return Boolean(
    db
      .select({ tutor: tutorBlocks.tutor })
      .from(tutorBlocks)
      .where(and(eq(tutorBlocks.tutor, tutor), eq(tutorBlocks.learner, learner)))
      .get(),
  )
}

/** The learners one tutor has blocked, newest first, for the tutor's own view. */
export function blockedLearners(tutor: string, database?: LearningHubDB): string[] {
  const db = database ?? getDb()
  return db
    .select({ learner: tutorBlocks.learner })
    .from(tutorBlocks)
    .where(eq(tutorBlocks.tutor, tutor))
    .orderBy(desc(tutorBlocks.createdAt))
    .all()
    .map((r) => r.learner)
}
