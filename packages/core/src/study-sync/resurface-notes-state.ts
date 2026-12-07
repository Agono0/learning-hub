/**
 * What note resurfacing keeps for a learner on the server: the day's picks, what was shown (so the
 * same note waits its turn) and the standing answer per note (spec 05.42 KNW-550 and KNW-551).
 * Stored as one record per learner in `learner_study_state`; each device caches it.
 */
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

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const boundedString = (v: unknown, min: number, max: number): string | null =>
  typeof v === 'string' && v.length >= min && v.length <= max ? v : null

const finiteNumber = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null

const dayOrNull = (v: unknown): string | null | undefined =>
  v === null ? null : typeof v === 'string' && DAY_KEY.test(v) ? v : undefined

function parseAnswer(raw: unknown): ResurfaceNoteAnswer | null {
  if (!isObject(raw)) return null
  const { excluded, snoozedUntil } = raw
  if (typeof excluded !== 'boolean') return null
  if (snoozedUntil === null) return { excluded, snoozedUntil: null }
  const until = finiteNumber(snoozedUntil)
  return until === null ? null : { excluded, snoozedUntil: until }
}

function parsePick(raw: unknown): ResurfacePick | null {
  if (!isObject(raw)) return null
  const id = boundedString(raw.id, 1, 64)
  const title = boundedString(raw.title, 0, 500)
  const lastOpenedAt =
    raw.lastOpenedAt === null ? null : (finiteNumber(raw.lastOpenedAt) ?? undefined)
  const reason = raw.reason
  if (id === null || title === null || lastOpenedAt === undefined) return null
  if (reason !== 'recent-link' && reason !== 'many-links' && reason !== 'oldest') return null
  return { id, title, lastOpenedAt, reason }
}

function parseShown(raw: unknown): { noteId: string; shownAt: number } | null {
  if (!isObject(raw)) return null
  const noteId = boundedString(raw.noteId, 1, 64)
  const shownAt = finiteNumber(raw.shownAt)
  return noteId === null || shownAt === null ? null : { noteId, shownAt }
}

function boundedList<T>(raw: unknown, max: number, item: (v: unknown) => T | null): T[] | null {
  if (!Array.isArray(raw) || raw.length > max) return null
  const out: T[] = []
  for (const entry of raw) {
    const parsed = item(entry)
    if (parsed === null) return null
    out.push(parsed)
  }
  return out
}

/**
 * The stored notes record, or null when it is not one this build understands.
 * Non-strict like the schema it replaced: unknown keys are dropped, not refused.
 */
export function parseResurfaceNotesState(raw: unknown): ResurfaceNotesState | null {
  if (!isObject(raw)) return null
  if (!('day' in raw)) return null
  const day = dayOrNull(raw.day)
  if (day === undefined) return null
  const picks = boundedList(raw.picks, RESURFACE_NOTES_LIMITS.picks, parsePick)
  const shown = boundedList(raw.shown, RESURFACE_NOTES_LIMITS.shown, parseShown)
  if (picks === null || shown === null) return null
  if (!isObject(raw.answers)) return null
  const answers: Record<string, ResurfaceNoteAnswer> = {}
  const entries = Object.entries(raw.answers)
  if (entries.length > RESURFACE_NOTES_LIMITS.answers) return null
  for (const [key, value] of entries) {
    const parsed = parseAnswer(value)
    if (parsed === null) return null
    answers[key] = parsed
  }
  return { day, picks, shown, answers }
}

/** The stored record, or null when it is not one this build understands. */
export function parseResurfaceNotes(raw: unknown): ResurfaceNotesState | null {
  return parseResurfaceNotesState(raw)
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
