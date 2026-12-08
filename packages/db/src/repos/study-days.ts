/**
 * Learning HUB, study days repository (migration 186, spec 19 file 04).
 *
 * Storage only. A day row is written when the planner reads the day's numbers and when the learner closes or
 * skips it. Numbers use max() on update, so a late or stale write never lowers recorded work. A close-out is
 * written once: a second close for the same day is ignored (the first answer wins, as on the device before).
 */
import { and, gte, asc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { studyDays, type StudyDayRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date; userId?: string | null }

/**
 * The id a study-day row belongs to (#787). `'default'` is the install owner's, which is what
 * `worldUserId(principal)` gives them in the app. A row written before the column existed has NULL and
 * belongs to nobody: it is not shown, because nothing on it says who wrote it.
 */
const DEFAULT_STUDY_DAY_OWNER = 'default'
const ownerOf = (userId?: string | null): string => userId ?? DEFAULT_STUDY_DAY_OWNER

const MAX_ANSWER = 500

export function listStudyDays(sinceDay: string, opts: Opts = {}): StudyDayRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(studyDays)
    .where(and(gte(studyDays.day, sinceDay), eq(studyDays.userId, ownerOf(opts.userId))))
    .orderBy(asc(studyDays.day))
    .all()
}

export interface DayNumbers {
  day: string
  plannedMinutes: number
  doneMinutes: number
  reviewsDone: number
}

/** Insert the day or raise its numbers. Returns the stored row. */
export function upsertDayNumbers(input: DayNumbers, opts: Opts = {}): StudyDayRow {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const owner = ownerOf(opts.userId)
  const prev = db
    .select()
    .from(studyDays)
    .where(and(eq(studyDays.day, input.day), eq(studyDays.userId, owner)))
    .get()
  if (!prev) {
    return db
      .insert(studyDays)
      .values({
        day: input.day,
        userId: owner,
        plannedMinutes: input.plannedMinutes,
        doneMinutes: input.doneMinutes,
        reviewsDone: input.reviewsDone,
        createdAt: at,
        updatedAt: at,
      })
      .returning()
      .get()
  }
  const planned = Math.max(prev.plannedMinutes, input.plannedMinutes)
  const done = Math.max(prev.doneMinutes, input.doneMinutes)
  const reviews = Math.max(prev.reviewsDone, input.reviewsDone)
  if (
    planned === prev.plannedMinutes &&
    done === prev.doneMinutes &&
    reviews === prev.reviewsDone
  ) {
    return prev
  }
  return db
    .update(studyDays)
    .set({ plannedMinutes: planned, doneMinutes: done, reviewsDone: reviews, updatedAt: at })
    .where(and(eq(studyDays.day, input.day), eq(studyDays.userId, owner)))
    .returning()
    .get()
}

export interface CloseInput extends DayNumbers {
  status: 'closed' | 'skipped'
  promptId: string
  answer?: string
}

/** Record the close-out once. A skip keeps no answer. Returns the row and whether this call wrote the close. */
export function closeStudyDay(
  input: CloseInput,
  opts: Opts = {},
): { row: StudyDayRow; written: boolean } {
  const db = opts.db ?? getDb()
  const row = upsertDayNumbers(input, opts)
  if (row.closeStatus) return { row, written: false }
  const at = (opts.now ?? new Date()).toISOString()
  const answer = input.status === 'skipped' ? '' : (input.answer ?? '').trim().slice(0, MAX_ANSWER)
  const updated = db
    .update(studyDays)
    .set({
      closeStatus: input.status,
      closePrompt: input.promptId.slice(0, 64),
      closeAnswer: answer || null,
      closedAt: at,
      updatedAt: at,
    })
    .where(and(eq(studyDays.day, input.day), eq(studyDays.userId, ownerOf(opts.userId))))
    .returning()
    .get()
  return { row: updated, written: true }
}
