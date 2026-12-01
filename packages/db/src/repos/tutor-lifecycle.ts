/**
 * A tutor stopping and returning (spec SOC-1106). Rules come from `@learning-hub/core/tutoring`.
 * Stopping clears the windows, hides the profile and declines the open requests with a stated
 * reason, and it keeps every session record already held. Returning needs windows set again, so a
 * tutor who comes back is listed only once they have said when they are free. No money is involved
 * and nothing here stores content.
 */
import { and, desc, eq, isNull } from 'drizzle-orm'
import { buildStopRecord, judgeResume } from '@learning-hub/core/tutoring'
import { getDb, type LearningHubDB } from '../index'
import { tutorProfiles, tutorRequests, tutorStops, tutorWindows } from '../schema'

export type StopVerdict =
  | { ok: true; declinedCount: number; stoppedAt: number }
  | { ok: false; error: { code: 'not_a_tutor' } }

export type ResumeVerdict =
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
  db.insert(tutorStops)
    .values({ id: `tstop_${input.tutor}_${input.now}`, tutor: input.tutor, ...record })
    .onConflictDoNothing()
    .run()

  return { ok: true, declinedCount: record.declinedCount, stoppedAt: record.stoppedAt }
}

/**
 * Return to tutoring. Windows must exist first, because the old ones are never restored silently;
 * the profile is listed again only after that.
 */
export function resumeTutoring(
  input: { tutor: string; now: number },
  database?: LearningHubDB,
): ResumeVerdict {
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
