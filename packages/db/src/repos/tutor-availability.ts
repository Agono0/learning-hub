/**
 * Tutor availability and matching storage (spec SOC-1101 to 1103). Rules come from
 * `@learning-hub/core/tutoring`. Matching orders by earliest time, then by having taught the
 * course, then by name. It never uses a rating, a price or a rank.
 */
import { and, eq } from 'drizzle-orm'
import {
  MAX_WINDOWS_PER_TUTOR,
  availabilityLabel,
  matchTutors,
  occurrences,
  validateWindow,
  type AvailabilityWindow,
  type HelpRequest,
  type TutorProfile,
} from '@learning-hub/core/tutoring'
import { getDb, type LearningHubDB } from '../client'
import { tutorDeclines, tutorProfiles, tutorWindows } from '../schema'

function validZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

export function saveTutorProfile(
  input: {
    alias: string
    zone: string
    paused: boolean
    courses: string[]
    taughtBefore: string[]
    now: number
  },
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: { code: 'bad_zone' } } {
  const db = database ?? getDb()
  if (!validZone(input.zone)) return { ok: false, error: { code: 'bad_zone' } }
  const courses = [...new Set(input.courses.map((c) => c.trim()).filter(Boolean))].slice(0, 30)
  const taught = [...new Set(input.taughtBefore.filter((c) => courses.includes(c)))]
  const values = {
    alias: input.alias,
    zone: input.zone,
    paused: input.paused,
    courses,
    taughtBefore: taught,
    updatedAt: input.now,
  }
  db.insert(tutorProfiles)
    .values(values)
    .onConflictDoUpdate({ target: tutorProfiles.alias, set: values })
    .run()
  return { ok: true }
}

export function getTutorProfile(alias: string, database?: LearningHubDB) {
  const db = database ?? getDb()
  const p = db.select().from(tutorProfiles).where(eq(tutorProfiles.alias, alias)).get()
  if (!p) return null
  const windows = db.select().from(tutorWindows).where(eq(tutorWindows.alias, alias)).all()
  return {
    ...p,
    windows: windows.map((w) => ({
      id: w.id,
      weekday: w.weekday,
      startMin: w.startMin,
      endMin: w.endMin,
    })),
    label: availabilityLabel(windows, p.paused),
  }
}

export function addTutorWindow(
  input: { id: string; alias: string; weekday: number; startMin: number; endMin: number },
  database?: LearningHubDB,
) {
  const db = database ?? getDb()
  if (!db.select().from(tutorProfiles).where(eq(tutorProfiles.alias, input.alias)).get()) {
    return { ok: false as const, error: { code: 'no_profile' as const } }
  }
  const existing: AvailabilityWindow[] = db
    .select()
    .from(tutorWindows)
    .where(eq(tutorWindows.alias, input.alias))
    .all()
    .map((w) => ({ id: w.id, weekday: w.weekday, startMin: w.startMin, endMin: w.endMin }))
  if (existing.length >= MAX_WINDOWS_PER_TUTOR) {
    return { ok: false as const, error: { code: 'too_many' as const, max: MAX_WINDOWS_PER_TUTOR } }
  }
  const err = validateWindow(
    { weekday: input.weekday, startMin: input.startMin, endMin: input.endMin },
    existing,
  )
  if (err) return { ok: false as const, error: err }
  db.insert(tutorWindows)
    .values({
      id: input.id,
      alias: input.alias,
      weekday: input.weekday,
      startMin: input.startMin,
      endMin: input.endMin,
    })
    .run()
  return { ok: true as const }
}

export function removeTutorWindow(id: string, alias: string, database?: LearningHubDB): boolean {
  const db = database ?? getDb()
  const w = db
    .select()
    .from(tutorWindows)
    .where(and(eq(tutorWindows.id, id), eq(tutorWindows.alias, alias)))
    .get()
  if (!w) return false
  db.delete(tutorWindows).where(eq(tutorWindows.id, id)).run()
  return true
}

/** A tutor declines a learner. Two declines hide that tutor from that learner. */
export function recordTutorDecline(tutor: string, learner: string, database?: LearningHubDB): void {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(tutorDeclines)
    .where(and(eq(tutorDeclines.tutor, tutor), eq(tutorDeclines.learner, learner)))
    .get()
  if (row) {
    db.update(tutorDeclines)
      .set({ count: row.count + 1 })
      .where(and(eq(tutorDeclines.tutor, tutor), eq(tutorDeclines.learner, learner)))
      .run()
  } else {
    db.insert(tutorDeclines).values({ tutor, learner, count: 1 }).run()
  }
}

/** Finds tutors for a help request. The result carries names and times only. */
export function findTutors(request: HelpRequest, now: number, database?: LearningHubDB) {
  const db = database ?? getDb()
  const profiles = db.select().from(tutorProfiles).all()
  const windows = db.select().from(tutorWindows).all()
  const declines = db
    .select()
    .from(tutorDeclines)
    .where(eq(tutorDeclines.learner, request.learnerId))
    .all()
  const from = request.rangeFrom ?? now
  const to = request.rangeTo ?? now + 7 * 86_400_000
  const tutors: TutorProfile[] = profiles.map((p) => ({
    userId: p.alias,
    courses: p.courses,
    taughtBefore: p.taughtBefore,
    occurrences: occurrences(
      windows.filter((w) => w.alias === p.alias),
      p.zone,
      from,
      to,
      p.paused,
    ),
    declinesOfLearner: declines.find((d) => d.tutor === p.alias)?.count ?? 0,
  }))
  return matchTutors(request, tutors, now)
}
