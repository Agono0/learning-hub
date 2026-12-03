/**
 * Note resurfacing picks (spec 05.42 KNW-550): a small daily list of older notes, fixed for the day,
 * with a 14 day gap between appearances and a count the person can turn down to zero.
 *
 * Rules that protect the person:
 * - Only notes not opened in 30 days or more are in the pool, and archived, trashed or excluded
 *   notes are never picked.
 * - A note shown in the last 14 days waits its turn, so the same three notes cannot loop.
 * - The order favors notes a recent note links to, then notes with many links, then the oldest.
 * - Zero picks means the feature is off, and nothing is drawn.
 *
 * Pure: the clock, the history and the candidates come in, the picks come out.
 */
export const RESURFACE_STALE_DAYS = 30
export const RESURFACE_DAILY_DEFAULT = 3
export const RESURFACE_DAILY_MIN = 0
export const RESURFACE_DAILY_MAX = 10
export const RESURFACE_GAP_DAYS = 14
const DAY_MS = 24 * 60 * 60 * 1000

export interface ResurfaceCandidate {
  id: string
  title: string
  /** When the person last opened the note, in ms; null means never opened. */
  lastOpenedAt: number | null
  /** Distinct notes that link to it. */
  incomingLinks: number
  /** A note opened in the last week links to it (KNW-550 rule 3). */
  linkedFromRecent: boolean
  archived: boolean
  trashed: boolean
  /** Excluded by a filter or by "never again" (KNW-551 rule 3, KNW-552). */
  excluded: boolean
}

export interface ResurfaceShown {
  noteId: string
  shownAt: number
}

export type ResurfaceReason = 'recent-link' | 'many-links' | 'oldest'

export interface ResurfacePick {
  id: string
  title: string
  lastOpenedAt: number | null
  reason: ResurfaceReason
}

/** A day key in the person's calendar, so "fixed for the day" follows their midnight. */
export function resurfaceDayKey(now: number, timeZone = 'UTC'): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(now))
  } catch {
    return new Date(now).toISOString().slice(0, 10)
  }
}

/** A count the person set: whole numbers only, 0 turns resurfacing off (KNW-550 rule 8). */
export function resurfaceCount(value: number | null | undefined): number {
  if (value === null || value === undefined || !Number.isFinite(value))
    return RESURFACE_DAILY_DEFAULT
  const whole = Math.trunc(value)
  if (whole < RESURFACE_DAILY_MIN) return RESURFACE_DAILY_MIN
  if (whole > RESURFACE_DAILY_MAX) return RESURFACE_DAILY_MAX
  return whole
}

/** Whether a note is old enough and allowed into the pool (KNW-550 rules 1 and 4). */
export function isResurfaceEligible(candidate: ResurfaceCandidate, now: number): boolean {
  if (candidate.archived || candidate.trashed || candidate.excluded) return false
  if (candidate.lastOpenedAt === null) return true
  return now - candidate.lastOpenedAt >= RESURFACE_STALE_DAYS * DAY_MS
}

/** Whether the note was shown inside the gap (KNW-550 rule 5). */
export function shownRecently(
  noteId: string,
  history: readonly ResurfaceShown[],
  now: number,
  gapDays = RESURFACE_GAP_DAYS,
): boolean {
  const gap = gapDays * DAY_MS
  return history.some((row) => row.noteId === noteId && now - row.shownAt < gap)
}

function reasonFor(candidate: ResurfaceCandidate): ResurfaceReason {
  if (candidate.linkedFromRecent) return 'recent-link'
  if (candidate.incomingLinks > 0) return 'many-links'
  return 'oldest'
}

/** Higher first: a recent link, then more links, then the note unopened the longest. */
function rank(a: ResurfaceCandidate, b: ResurfaceCandidate): number {
  if (a.linkedFromRecent !== b.linkedFromRecent) return a.linkedFromRecent ? -1 : 1
  if (a.incomingLinks !== b.incomingLinks) return b.incomingLinks - a.incomingLinks
  const openedA = a.lastOpenedAt ?? Number.NEGATIVE_INFINITY
  const openedB = b.lastOpenedAt ?? Number.NEGATIVE_INFINITY
  if (openedA !== openedB) return openedA - openedB
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

/**
 * The day's picks (KNW-550 rules 2, 3, 5 and 8). Pass the picks already shown today as history and
 * the answer is stable for the rest of the day; pass none and the same candidates give the same list.
 */
export function pickResurface(input: {
  candidates: readonly ResurfaceCandidate[]
  now: number
  count?: number
  history?: readonly ResurfaceShown[]
  gapDays?: number
}): ResurfacePick[] {
  const count = resurfaceCount(input.count ?? RESURFACE_DAILY_DEFAULT)
  if (count === 0) return []
  const history = input.history ?? []
  const gapDays = input.gapDays ?? RESURFACE_GAP_DAYS
  return input.candidates
    .filter((candidate) => isResurfaceEligible(candidate, input.now))
    .filter((candidate) => !shownRecently(candidate.id, history, input.now, gapDays))
    .sort(rank)
    .slice(0, count)
    .map((candidate) => ({
      id: candidate.id,
      title: candidate.title,
      lastOpenedAt: candidate.lastOpenedAt,
      reason: reasonFor(candidate),
    }))
}
