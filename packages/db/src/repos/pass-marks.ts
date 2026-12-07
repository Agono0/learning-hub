/**
 * A course's own pass mark (spec LMS-027, LMS-225). One row overrides the mark in the course spec;
 * with no row the spec's mark stands. Changing it writes an audit row with both values and the
 * number of issued certificates whose stored score is under the new mark, and changes nothing
 * else: no certificate is re-issued or revoked, and no stored `passed` is rewritten. Who acts
 * comes from the session, passed in by the route.
 */
import { desc, eq } from 'drizzle-orm'
import { validPassMark } from '@learning-hub/core/courses'
import type { LhcfCourse } from '@learning-hub/core/curriculum'
import { getDb, type LearningHubDB } from '../client'
import { certificates, coursePassMarkAudit, coursePassMarks, courses } from '../schema'

type Actor = { id: string; role: string }

/** The mark in force: the course's own, else the spec's, else null (no exam). */
export function effectivePassMark(
  courseId: number,
  specMark: number | null,
  db: LearningHubDB = getDb(),
): number | null {
  const own = db
    .select()
    .from(coursePassMarks)
    .where(eq(coursePassMarks.courseId, courseId))
    .all()[0]
  return own?.passMark ?? specMark
}

export interface PassMarkView {
  courseId: number
  hasExam: boolean
  specMark: number | null
  ownMark: number | null
  effective: number | null
  history: {
    at: number
    before: number | null
    after: number | null
    certificatesBelow: number
  }[]
}

function specMarkOf(courseId: number, db: LearningHubDB): { has: boolean; mark: number | null } {
  const row = db
    .select({ spec: courses.spec })
    .from(courses)
    .where(eq(courses.id, courseId))
    .all()[0]
  const exam = (row?.spec as LhcfCourse | null)?.finalExam ?? null
  return { has: exam !== null, mark: exam?.passScore ?? null }
}

export function getPassMarkView(
  courseId: number,
  db: LearningHubDB = getDb(),
): PassMarkView | null {
  if (!db.select({ id: courses.id }).from(courses).where(eq(courses.id, courseId)).all()[0]) {
    return null
  }
  const spec = specMarkOf(courseId, db)
  const own = db
    .select()
    .from(coursePassMarks)
    .where(eq(coursePassMarks.courseId, courseId))
    .all()[0]
  const history = db
    .select()
    .from(coursePassMarkAudit)
    .where(eq(coursePassMarkAudit.courseId, courseId))
    .orderBy(desc(coursePassMarkAudit.at), desc(coursePassMarkAudit.id))
    .all()
    .map((r) => ({
      at: r.at,
      before: r.beforeMark,
      after: r.afterMark,
      certificatesBelow: r.certificatesBelow,
    }))
  return {
    courseId,
    hasExam: spec.has,
    specMark: spec.mark,
    ownMark: own?.passMark ?? null,
    effective: own?.passMark ?? spec.mark,
    history,
  }
}

export type PassMarkError = { code: 'unknown_course' } | { code: 'no_exam' } | { code: 'bad_mark' }

/** Whole-number-of-hundredths percent as a fraction, so 72.5 percent is exactly 0.725. */
export const percentToFraction = (percent: number) => Math.round(percent * 100) / 10_000

export function setPassMark(
  courseId: number,
  mark: number | null,
  actor: Actor,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
):
  | { ok: true; value: { effective: number | null; certificatesBelow: number; issued: number } }
  | { ok: false; error: PassMarkError } {
  const view = getPassMarkView(courseId, db)
  if (!view) return { ok: false, error: { code: 'unknown_course' } }
  if (!view.hasExam) return { ok: false, error: { code: 'no_exam' } }
  if (mark !== null && !validPassMark(mark)) return { ok: false, error: { code: 'bad_mark' } }
  const next = mark === null ? view.specMark : mark
  // The pass mark is per course; the count under it is per certificate. A course holds one certificate
  // per learner (22.9 REL-1003), so each issued row here is one learner's certificate, and the count
  // grows with the learners of the course.
  const certs = db
    .select()
    .from(certificates)
    .where(eq(certificates.courseId, courseId))
    .all()
    .filter((c) => c.state === 'issued')
  const below =
    next === null
      ? 0
      : certs.filter((c) => {
          const s = (c.snapshot as { examScore?: number | null }).examScore
          return typeof s === 'number' && s < next
        }).length
  db.$client.transaction(() => {
    if (mark === null) {
      db.delete(coursePassMarks).where(eq(coursePassMarks.courseId, courseId)).run()
    } else {
      db.insert(coursePassMarks)
        .values({ courseId, passMark: mark, updatedAt: now, updatedBy: actor.id })
        .onConflictDoUpdate({
          target: coursePassMarks.courseId,
          set: { passMark: mark, updatedAt: now, updatedBy: actor.id },
        })
        .run()
    }
    db.insert(coursePassMarkAudit)
      .values({
        courseId,
        beforeMark: view.effective,
        afterMark: next,
        at: now,
        actorId: actor.id,
        certificatesBelow: below,
      })
      .run()
  }).immediate()
  return { ok: true, value: { effective: next, certificatesBelow: below, issued: certs.length } }
}
