/**
 * What an author sees about a unit's confusion (spec 20.22 LMS-222).
 *
 * A unit view puts the notes learners left beside the item analysis, so the author sees both. An
 * item shows a difficulty figure only when it has at least 10 attempts (a proposal in the spec, kept
 * here as one constant); with fewer it says there is not enough data instead of a noisy percentage.
 * A unit whose note count is above the median of the author's own units is flagged as high, and the
 * only comparison drawn is against those units: nothing here knows another author exists. The flag
 * names what the author could check and never what to change. The view states its data window in
 * days and exports as plain text for the author only.
 *
 * The median is taken over every unit the author named, including the units nobody wrote a note
 * about, so the insight also says how many units it covered and how many of them had a note: a
 * median of zero means most units were silent, and the view says so instead of letting the flag
 * read as if it were rare.
 *
 * An exam item belongs to the course, not to a unit, so the exam's figures sit beside the unit notes
 * rather than under one unit. `item-analysis.ts` decides which attempts are attributable.
 *
 * Pure: the caller passes the notes, the item counts and the author's units.
 */
import type { Note, NoteKind } from './feedback'

/** Fewer attempts than this is not enough data for a figure. (Proposal in LMS-222.) */
export const MIN_ATTEMPTS_FOR_FIGURE = 10

export interface FeedbackItemCount {
  itemId: string
  attempts: number
  /** Attempts marked wrong. */
  wrong: number
}

export type FeedbackItemFigure =
  | { itemId: string; attempts: number; enough: false }
  | { itemId: string; attempts: number; enough: true; wrongPercent: number }

export function feedbackItemFigure(item: FeedbackItemCount): FeedbackItemFigure {
  if (item.attempts < MIN_ATTEMPTS_FOR_FIGURE) {
    return { itemId: item.itemId, attempts: item.attempts, enough: false }
  }
  const wrong = Math.min(Math.max(item.wrong, 0), item.attempts)
  return {
    itemId: item.itemId,
    attempts: item.attempts,
    enough: true,
    wrongPercent: Math.round((wrong / item.attempts) * 100),
  }
}

/** What the author could check for each kind of note. Phrased as checks, never as changes. */
export type FeedbackCheckCode = 'wording' | 'answer-key' | 'example-or-order'

const FEEDBACK_CHECKS: Record<NoteKind, FeedbackCheckCode> = {
  unclear: 'wording',
  error: 'answer-key',
  suggestion: 'example-or-order',
}

export interface FeedbackUnitInsight {
  unitId: string
  noteCount: number
  byKind: Record<NoteKind, number>
  items: FeedbackItemFigure[]
  /** True when the note count is above the median of the author's own units. */
  high: boolean
  /** The checks the author could make, one per kind that has notes, most notes first. */
  checks: FeedbackCheckCode[]
}

export interface FeedbackInsight {
  windowDays: number
  /** The median note count across this author's units, so the flag can be explained. */
  median: number
  /** How many of the author's units the median covered. */
  medianUnits: number
  /** How many of those units had at least one note, so a median of zero can be read honestly. */
  unitsWithNotes: number
  /** The exam's items, course-wide: an item is not tied to a unit, so it is not filed under one. */
  examItems: FeedbackItemFigure[]
  /** Attempts counted against the exam's pinned bank version, and those left out from another one. */
  attemptsCounted: number
  attemptsOtherVersion: number
  units: FeedbackUnitInsight[]
}

const DAY_MS = 86_400_000

export function medianNoteCount(values: readonly number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

export function buildFeedbackInsight(input: {
  /** Only the author's own units: the comparison never leaves this list. */
  unitIds: readonly string[]
  notes: readonly Note[]
  items: Readonly<Record<string, readonly FeedbackItemCount[]>>
  /** The exam's item tallies, when the caller could attribute attempts to item keys. */
  examItems?: readonly FeedbackItemCount[]
  attemptsCounted?: number
  attemptsOtherVersion?: number
  windowDays: number
  now: number
}): FeedbackInsight {
  const since = input.now - input.windowDays * DAY_MS
  const mine = new Set(input.unitIds)
  const live = input.notes.filter(
    (n) => mine.has(n.unitId) && n.state !== 'withdrawn' && n.at >= since,
  )
  const per = input.unitIds.map((unitId) => {
    const notes = live.filter((n) => n.unitId === unitId)
    const byKind: Record<NoteKind, number> = { unclear: 0, error: 0, suggestion: 0 }
    for (const n of notes) byKind[n.kind] += 1
    return { unitId, notes, byKind }
  })
  const median = medianNoteCount(per.map((p) => p.notes.length))
  const units = per.map((p): FeedbackUnitInsight => {
    const kinds = (Object.keys(p.byKind) as NoteKind[])
      .filter((k) => p.byKind[k] > 0)
      .sort((a, b) => p.byKind[b] - p.byKind[a])
    return {
      unitId: p.unitId,
      noteCount: p.notes.length,
      byKind: p.byKind,
      items: (input.items[p.unitId] ?? []).map(feedbackItemFigure),
      high: p.notes.length > median,
      checks: kinds.map((k) => FEEDBACK_CHECKS[k]),
    }
  })
  return {
    windowDays: input.windowDays,
    median,
    medianUnits: per.length,
    unitsWithNotes: per.filter((p) => p.notes.length > 0).length,
    examItems: (input.examItems ?? []).map(feedbackItemFigure),
    attemptsCounted: input.attemptsCounted ?? 0,
    attemptsOtherVersion: input.attemptsOtherVersion ?? 0,
    units,
  }
}

/** The plain-text export. It is the author's: anyone else gets nothing back, not a partial copy. */
export function feedbackInsightText(
  insight: FeedbackInsight,
  viewer: { id: string; authorIds: readonly string[] },
  words: {
    title: (days: number) => string
    unit: (unitId: string, count: number, high: boolean) => string
    item: (figure: FeedbackItemFigure) => string
    check: (code: FeedbackCheckCode) => string
    /** The median's basis, so the copy carries what the screen says about it. */
    medianBasis?: (units: number, withNotes: number) => string
    /** The exam items' heading. Left out, the export is the notes alone, as it was before them. */
    itemsTitle?: (count: number) => string
    /** The attempts left out for being graded against another bank version. */
    otherVersion?: (count: number) => string
  },
): string | null {
  if (!viewer.authorIds.includes(viewer.id)) return null
  const lines = [words.title(insight.windowDays)]
  if (words.medianBasis) {
    lines.push(words.medianBasis(insight.medianUnits, insight.unitsWithNotes))
  }
  if (words.itemsTitle && insight.examItems.length > 0) {
    lines.push('', words.itemsTitle(insight.examItems.length))
    for (const f of insight.examItems) lines.push(`  ${words.item(f)}`)
    if (words.otherVersion && insight.attemptsOtherVersion > 0) {
      lines.push(`  ${words.otherVersion(insight.attemptsOtherVersion)}`)
    }
  }
  for (const u of insight.units) {
    lines.push('', words.unit(u.unitId, u.noteCount, u.high))
    for (const f of u.items) lines.push(`  ${words.item(f)}`)
    if (u.high) for (const c of u.checks) lines.push(`  ${words.check(c)}`)
  }
  return lines.join('\n')
}
