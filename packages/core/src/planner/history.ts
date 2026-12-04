/**
 * PLN-186 — plan history: what changed and why.
 *
 * A short list of entries of a fixed set of kinds, each with a date, a one line summary built from counts,
 * and the counts it touched. A rebalance is one entry. The list keeps the last 100 entries and drops
 * entries older than a year. Entries are immutable: this module offers append and read, no edit or delete.
 * The history is the learner's alone: `visibleTo` answers false for every other audience. Summaries are built here
 * from counts and dates, so no card text or answer can reach an entry.
 */
import { planDayAdd, isPlanDay } from './plan-days'

export const HISTORY_CAP = 100
export const HISTORY_MAX_AGE_DAYS = 365

export type HistoryKind =
  | 'plan-created'
  | 'rebalance-accepted'
  | 'catch-up-started'
  | 'catch-up-ended'
  | 'deadline-changed'
  | 'item-deferred'
  | 'item-dropped'
  | 'ceiling-changed'

export interface HistoryCounts {
  items?: number
  days?: number
  from?: number
  to?: number
}

export interface PlanHistoryEntry {
  readonly seq: number
  readonly day: string
  readonly kind: HistoryKind
  readonly summary: string
  readonly counts: Readonly<HistoryCounts>
  /** The plan view day this entry links to (rule 7). */
  readonly linkDay: string
}

export interface PlanHistory {
  readonly entries: readonly PlanHistoryEntry[]
  readonly nextSeq: number
}

export const EMPTY_HISTORY: PlanHistory = { entries: [], nextSeq: 1 }

function summaryFor(kind: HistoryKind, c: HistoryCounts): string {
  const n = (x: number | undefined) =>
    typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.trunc(x)) : 0
  switch (kind) {
    case 'plan-created':
      return `Plan created with ${n(c.items)} items over ${n(c.days)} days.`
    case 'rebalance-accepted':
      return `Rebalance accepted: ${n(c.items)} items moved across ${n(c.days)} days.`
    case 'catch-up-started':
      return `Catch-up started for ${n(c.days)} days at ${n(c.to)} items a day.`
    case 'catch-up-ended':
      return `Catch-up ended; the daily target returned to ${n(c.to)} items.`
    case 'deadline-changed':
      return `Deadline moved by ${n(c.days)} days.`
    case 'item-deferred':
      return `${n(c.items)} ${n(c.items) === 1 ? 'item' : 'items'} deferred.`
    case 'item-dropped':
      return `${n(c.items)} ${n(c.items) === 1 ? 'item' : 'items'} dropped.`
    case 'ceiling-changed':
      return `Daily ceiling changed from ${n(c.from)} to ${n(c.to)} items.`
  }
}

/** Append one entry. Entries beyond 100 and older than a year fall off (rule 4). Returns a new history. */
export function appendHistory(
  history: PlanHistory,
  entry: { day: string; kind: HistoryKind; counts?: HistoryCounts; linkDay?: string },
): PlanHistory {
  if (!isPlanDay(entry.day)) throw new RangeError('entry day must be a real YYYY-MM-DD')
  const linkDay = entry.linkDay ?? entry.day
  if (!isPlanDay(linkDay)) throw new RangeError('link day must be a real YYYY-MM-DD')
  const counts: HistoryCounts = {}
  for (const k of ['items', 'days', 'from', 'to'] as const) {
    const v = entry.counts?.[k]
    if (typeof v === 'number' && Number.isFinite(v)) counts[k] = Math.max(0, Math.trunc(v))
  }
  const next: PlanHistoryEntry = Object.freeze({
    seq: history.nextSeq,
    day: entry.day,
    kind: entry.kind,
    summary: summaryFor(entry.kind, counts),
    counts: Object.freeze(counts),
    linkDay,
  })
  const cutoff = planDayAdd(entry.day, -HISTORY_MAX_AGE_DAYS)
  const kept = [...history.entries, next].filter((e) => e.day >= cutoff)
  return { entries: kept.slice(-HISTORY_CAP), nextSeq: history.nextSeq + 1 }
}

/** A page of history, newest first. */
export function planHistoryPage(
  history: PlanHistory,
  pageSize = 20,
  beforeSeq: number | null = null,
): { entries: PlanHistoryEntry[]; nextBeforeSeq: number | null } {
  const size = Math.max(1, Math.min(HISTORY_CAP, Math.trunc(pageSize)))
  const all = [...history.entries].reverse().filter((e) => beforeSeq === null || e.seq < beforeSeq)
  const page = all.slice(0, size)
  const more = all.length > size
  return { entries: page, nextBeforeSeq: more ? page[page.length - 1]!.seq : null }
}

export type HistoryAudience = 'learner' | 'teacher' | 'group' | 'league'

/** The history is per learner and never shown to a teacher, a group or a league (rule 6). */
export function historyVisibleTo(audience: HistoryAudience): boolean {
  return audience === 'learner'
}
