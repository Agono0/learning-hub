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
  return { windowDays: input.windowDays, median, units }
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
  },
): string | null {
  if (!viewer.authorIds.includes(viewer.id)) return null
  const lines = [words.title(insight.windowDays)]
  for (const u of insight.units) {
    lines.push('', words.unit(u.unitId, u.noteCount, u.high))
    for (const f of u.items) lines.push(`  ${words.item(f)}`)
    if (u.high) for (const c of u.checks) lines.push(`  ${words.check(c)}`)
  }
  return lines.join('\n')
}
