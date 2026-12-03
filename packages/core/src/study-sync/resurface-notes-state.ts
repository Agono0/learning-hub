/**
 * What note resurfacing keeps for a learner on the server: the day's picks, what was shown (so the
 * same note waits its turn) and the standing answer per note (spec 05.42 KNW-550 and KNW-551).
 * Stored as one record per learner in `learner_study_state`; each device caches it.
 */
import { z } from 'zod'
import type { ResurfacePick } from '../knowledge/resurface'

export const RESURFACE_NOTES_LIMITS = { shown: 2000, answers: 5000, picks: 10 } as const
/** A "later" answer hides the note for a week (KNW-551 rule 2). */
export const RESURFACE_LATER_DAYS = 7
const DAY_MS = 24 * 60 * 60 * 1000

/** The standing answer for one note: excluded until undone, or snoozed until an instant. */
export interface ResurfaceNoteAnswer {
  excluded: boolean
  snoozedUntil: number | null
}

export interface ResurfaceNotesState {
  /** The day the stored picks were fixed for, or null before the first pick. */
  day: string | null
  picks: ResurfacePick[]
  /** What was shown, so a note shown inside the gap waits its turn. */
  shown: { noteId: string; shownAt: number }[]
  answers: Record<string, ResurfaceNoteAnswer>
}

export const EMPTY_RESURFACE_NOTES: ResurfaceNotesState = Object.freeze({
  day: null,
  picks: [],
  shown: [],
  answers: {},
})

const answerSchema = z.object({ excluded: z.boolean(), snoozedUntil: z.number().nullable() })

export const resurfaceNotesSchema = z.object({
  day: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  picks: z
    .array(
      z.object({
        id: z.string().min(1).max(64),
        title: z.string().max(500),
        lastOpenedAt: z.number().nullable(),
        reason: z.enum(['recent-link', 'many-links', 'oldest']),
      }),
    )
    .max(RESURFACE_NOTES_LIMITS.picks),
  shown: z
    .array(z.object({ noteId: z.string().min(1).max(64), shownAt: z.number() }))
    .max(RESURFACE_NOTES_LIMITS.shown),
  answers: z
    .record(z.string(), answerSchema)
    .refine((r) => Object.keys(r).length <= RESURFACE_NOTES_LIMITS.answers, {
      message: 'too many standing answers',
    }),
})

/** The stored record, or null when it is not one this build understands. */
export function parseResurfaceNotes(raw: unknown): ResurfaceNotesState | null {
  const parsed = resurfaceNotesSchema.safeParse(raw)
  return parsed.success ? (parsed.data as ResurfaceNotesState) : null
}

export type ResurfaceAnswer = 'open' | 'later' | 'never' | 'undo'

/**
 * One tap on a pick (KNW-551): `later` hides the note for a week, `never` excludes it until undone,
 * `undo` clears both, and `open` records that the person went to the note. Pure: the clock comes in.
 */
export function applyResurfaceAnswer(
  state: ResurfaceNotesState,
  pageId: string,
  response: ResurfaceAnswer,
  now: number,
): ResurfaceNotesState {
  const answers = { ...state.answers }
  if (response === 'undo') delete answers[pageId]
  else if (response === 'never') answers[pageId] = { excluded: true, snoozedUntil: null }
  else if (response === 'later')
    answers[pageId] = { excluded: false, snoozedUntil: now + RESURFACE_LATER_DAYS * DAY_MS }
  const shown =
    response === 'open' && !state.shown.some((entry) => entry.noteId === pageId)
      ? [...state.shown, { noteId: pageId, shownAt: now }]
      : state.shown
  return { ...state, answers, shown }
}

/** Whether a note is excluded right now by a standing answer. */
export function resurfaceNoteExcluded(
  answers: Record<string, ResurfaceNoteAnswer>,
  pageId: string,
  now: number,
): boolean {
  const answer = answers[pageId]
  if (!answer) return false
  return answer.excluded || (answer.snoozedUntil !== null && answer.snoozedUntil > now)
}
