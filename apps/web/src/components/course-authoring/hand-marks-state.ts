/**
 * Browser-stored hand marks for the course authoring page (LMS-295, 297, 300). The marks are kept
 * apart from the course text, so the course file is never edited by marking it. Loading never
 * throws: bad or oversized data falls back to no marks.
 */
import {
  HAND_NOTE_MAX,
  emptyHandOverrides,
  parseHandOverrides,
  type HandOverrides,
} from '@learning-hub/core/curriculum/authoring'
import type { BloomLevel } from '@learning-hub/core/curriculum/authoring'

export const HAND_MARKS_STORAGE_KEY = 'learning-hub.course-authoring.hand-marks.v1'
export const HAND_MARKS_MAX_CHARS = 400_000

export interface HandMarksStored {
  /** Marks by course slug, so two courses on one browser do not share marks. */
  courses: Record<string, HandOverrides>
}

export function readHandMarks(raw: string | null): {
  stored: HandMarksStored
  unreadable: boolean
} {
  const empty = { courses: {} }
  if (raw === null) return { stored: empty, unreadable: false }
  if (raw.length > HAND_MARKS_MAX_CHARS) return { stored: empty, unreadable: true }
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return { stored: empty, unreadable: true }
  }
  if (typeof data !== 'object' || data === null || (data as { version?: unknown }).version !== 1)
    return { stored: empty, unreadable: true }
  const courses: Record<string, HandOverrides> = {}
  const src = (data as { courses?: unknown }).courses
  if (typeof src === 'object' && src !== null && !Array.isArray(src))
    for (const [slug, v] of Object.entries(src).slice(0, 50)) courses[slug] = parseHandOverrides(v)
  return { stored: { courses }, unreadable: false }
}

export function serializeHandMarks(stored: HandMarksStored): string {
  return JSON.stringify({ version: 1, courses: stored.courses })
}

export function writeHandMarks(
  storage: Pick<Storage, 'setItem'>,
  stored: HandMarksStored,
): boolean {
  try {
    const text = serializeHandMarks(stored)
    if (text.length > HAND_MARKS_MAX_CHARS) return false
    storage.setItem(HAND_MARKS_STORAGE_KEY, text)
    return true
  } catch {
    return false
  }
}

const clipNote = (note: string | undefined) =>
  note && note.trim() ? { note: note.trim().slice(0, HAND_NOTE_MAX) } : {}

/** Set or replace the hand mark on one exercise. Returns a new object. */
export function setMatch(
  o: HandOverrides,
  exercisePath: string,
  matched: boolean,
  note?: string,
): HandOverrides {
  return { ...o, matches: { ...o.matches, [exercisePath]: { matched, ...clipNote(note) } } }
}

export function setLevel(
  o: HandOverrides,
  lessonSlug: string,
  level: BloomLevel,
  note?: string,
): HandOverrides {
  return { ...o, levels: { ...o.levels, [lessonSlug]: { level, ...clipNote(note) } } }
}

export function setOutcomeLessons(
  o: HandOverrides,
  outcome: string,
  lessons: string[],
  note?: string,
): HandOverrides {
  return {
    ...o,
    outcomes: { ...o.outcomes, [outcome]: { lessons: [...new Set(lessons)], ...clipNote(note) } },
  }
}

/** Remove one mark. Returns the same shape with that key gone. */
export function clearMark(
  o: HandOverrides,
  list: 'matches' | 'levels' | 'outcomes',
  key: string,
): HandOverrides {
  const next = { ...o[list] } as Record<string, unknown>
  delete next[key]
  return { ...o, [list]: next } as HandOverrides
}

export function markCounts(o: HandOverrides): {
  matches: number
  levels: number
  outcomes: number
} {
  return {
    matches: Object.keys(o.matches).length,
    levels: Object.keys(o.levels).length,
    outcomes: Object.keys(o.outcomes).length,
  }
}

export function marksFor(stored: HandMarksStored, courseSlug: string): HandOverrides {
  return stored.courses[courseSlug] ?? emptyHandOverrides()
}

export function withMarks(
  stored: HandMarksStored,
  courseSlug: string,
  marks: HandOverrides,
): HandMarksStored {
  const { matches, levels, outcomes } = markCounts(marks)
  const courses = { ...stored.courses }
  if (matches + levels + outcomes === 0) delete courses[courseSlug]
  else courses[courseSlug] = marks
  return { courses }
}
