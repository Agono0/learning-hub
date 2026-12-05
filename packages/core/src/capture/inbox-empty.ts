/**
 * What an empty inbox says (spec 17.14, ITG-007).
 *
 * An inbox with nothing left in it is the moment the feature succeeded, and a screen that only says
 * "nothing here" reads as a dead end. The rules decide which of four endings this is — first visit,
 * cleared, nothing new, or nothing matching a filter — and what the empty state may say about each.
 *
 * Two of the rules are about restraint rather than copy: the state is never shown while the list is
 * still loading (rule 6, so nothing flashes), and the badge counts new items only (rule 5, so
 * deferring everything clears the badge without pretending the work is gone).
 */

import { dayKeyInZone } from '../time-prefs/zone'

export interface InboxCounts {
  new: number
  accepted: number
  deferred: number
  discarded: number
  /** Accepted or discarded today, by the caller's own date (rule 1). */
  clearedToday: number
}

export type InboxEmptyKind = 'loading' | 'filtered' | 'first' | 'cleared' | 'nothing'

export interface InboxEmptyState {
  kind: InboxEmptyKind
  /** False only while loading: an empty state must not flash before the list arrives (rule 6). */
  show: boolean
  /** Cleared today, which is the number the ending is allowed to be proud of (rule 1). */
  clearedToday: number
  deferred: number
  /** The next deferred item and the day it comes back (rule 2). */
  nextDeferred: { title: string; date: string } | null
  /** Rule 5: new items only, so a deferred item never keeps the badge alive. */
  badge: number
}

/** The three ways something gets into the inbox, one line each (rule 3). */
export const INBOX_CAPTURE_PATHS = ['the quick HUD', 'the browser extension', 'the CLI'] as const

/**
 * Rule 1, done in the reader's day rather than in UTC. A capture cleared at 00:30 in Cairo is 22:30
 * UTC on the previous date, so comparing the UTC date part tells a late-night reader they cleared
 * nothing at the exact moment they cleared it — and late-night study is the common case, not the edge.
 */
export function clearedTodayCount(
  stamps: readonly (string | null | undefined)[],
  today: string,
  zone: string,
): number {
  let cleared = 0
  for (const stamp of stamps) {
    if (!stamp) continue
    const at = new Date(stamp)
    if (!Number.isFinite(at.getTime())) continue
    let day: string
    try {
      day = dayKeyInZone(at, zone)
    } catch {
      day = String(stamp).slice(0, 10)
    }
    if (day === today) cleared += 1
  }
  return cleared
}

/**
 * A run that must stay left to right inside right-to-left copy. An ISO date in an Arabic sentence is
 * reordered by the bidi algorithm — "2026-12-05" reads as "05-12-2026" — and so is an English title
 * quoted inside Arabic. The isolates (LRI…PDI) tell the renderer where the run starts and ends, so the
 * date and the title keep their own order without changing the sentence around them.
 */
export function isolateLtr(text: string): string {
  return `\u2066${text}\u2069`
}

function count(value: number | undefined): number {
  if (!Number.isFinite(value ?? NaN)) return 0
  return Math.max(0, Math.floor(value as number))
}

/** Rule 5: the badge counts what is waiting for a decision, and a deferral is a decision. */
export function inboxBadgeCount(counts: Pick<InboxCounts, 'new'>): number {
  return count(counts.new)
}

/**
 * Which ending this is. Filtering is checked before the counts because an empty view of a full inbox
 * is a different sentence from an empty inbox (rule 4), and a first visit is checked before "cleared"
 * because nothing has ever been cleared.
 */
export function inboxEmptyState(input: {
  loading: boolean
  filterActive: boolean
  counts: InboxCounts
  nextDeferred?: { title: string; date: string } | null
}): InboxEmptyState {
  const counts: InboxCounts = {
    new: count(input.counts.new),
    accepted: count(input.counts.accepted),
    deferred: count(input.counts.deferred),
    discarded: count(input.counts.discarded),
    clearedToday: count(input.counts.clearedToday),
  }
  const base = {
    clearedToday: counts.clearedToday,
    deferred: counts.deferred,
    nextDeferred: input.nextDeferred ?? null,
    badge: inboxBadgeCount(counts),
  }
  if (input.loading) return { kind: 'loading', show: false, ...base }
  if (input.filterActive) return { kind: 'filtered', show: true, ...base }
  const total = counts.new + counts.accepted + counts.deferred + counts.discarded
  if (total === 0) return { kind: 'first', show: true, ...base }
  if (counts.new === 0 && counts.clearedToday > 0) return { kind: 'cleared', show: true, ...base }
  return { kind: 'nothing', show: true, ...base }
}
