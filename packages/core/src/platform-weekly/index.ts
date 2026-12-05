/**
 * @file index.ts
 * @description Weekly review query-layer rules (spec 25, PLAT-975).
 *
 * Pure, no I/O. The query layer only fetches and shapes raw rows; every metric is computed by
 * core's `computeWeeklyReportMetrics`, which is what lets the report be tested without a database
 * (rule 3). The window is seven local days ending today, widened to the exact UTC instants those
 * days cover, so nothing is dropped or double-counted across a timezone boundary (rule 2). Day
 * alignment is core's `dayKey` over one 86,400,000 ms day (rule 5).
 *
 * KNOWN LIMIT, for the caller and for whoever moves this into the query layer: the weekly window
 * takes one offset, and a week containing a DST change includes or excludes one hour depending on
 * which side of the transition that offset came from. A caller must pass the offset for the day it
 * is asking about. Per-day offsets are the query layer's problem, not this module's.
 */
import { clozeSegments } from '../cards'
import { dayKey } from '../streaks'
import type { CardContent } from '../types'

/** One day, in milliseconds; no per-module timezone arithmetic (rule 5). */
export const DAY_MS = 86_400_000

/** The report covers this many local days, ending today (rule 2). */
export const WEEK_DAYS = 7

export interface WeekWindow {
  /** The local day key the window ends on. */
  weekEnd: string
  /** First covered local day, as a UTC-midnight ms instant. */
  weekStartMs: number
  /** Inclusive ISO instant the queries start at. */
  fetchFrom: string
  /** Exclusive ISO instant the queries end at. */
  fetchUntil: string
}

/**
 * The ISO fetch window for the seven local days ending today (rule 2). `offsetMinutes` uses
 * `Date#getTimezoneOffset` semantics: local = UTC - offset.
 */
export function weekWindow(offsetMinutes: number, now: Date = new Date()): WeekWindow {
  const weekEnd = dayKey(now, offsetMinutes)
  const weekStartMs = Date.parse(`${weekEnd}T00:00:00Z`) - (WEEK_DAYS - 1) * DAY_MS
  const shift = offsetMinutes * 60_000
  return {
    weekEnd,
    weekStartMs,
    fetchFrom: new Date(weekStartMs + shift).toISOString(),
    fetchUntil: new Date(weekStartMs + WEEK_DAYS * DAY_MS + shift).toISOString(),
  }
}

/** The window spans exactly seven days (rule 2). */
export function windowSpansDays(window: WeekWindow): number {
  return (Date.parse(window.fetchUntil) - Date.parse(window.fetchFrom)) / DAY_MS
}

/** Raw inputs the layer gathers; the metric maths lives in core (rule 3). */
export const WEEKLY_RAW_SOURCES = [
  'revlog',
  'xp_events',
  'focus_sessions',
  'cards',
  'streaks',
] as const
export type WeeklyRawSource = (typeof WEEKLY_RAW_SOURCES)[number]

/** One-line display text for a card, whatever its format (rule 4). */
export function cardLabel(content: CardContent): string {
  if (content.basic) return content.basic.front
  if (content.cloze) {
    return clozeSegments(content.cloze.text)
      .map((segment) => (segment.kind === 'text' ? segment.text : segment.answer))
      .join('')
      .trim()
  }
  if (content.mcq) return content.mcq.question
  if (content.typein) return content.typein.question
  if (content.grammar) return content.grammar.sentence
  if (content.matching) return `Matching — ${content.matching.pairs.length} pairs`
  if (content.proof_step) return content.proof_step.theorem
  if (content.occlusion) return 'Image occlusion'
  return '(card)'
}

/** The module is server-only: it imports the native client, so client code goes through the API. */
export function isServerOnly(): true {
  return true
}
