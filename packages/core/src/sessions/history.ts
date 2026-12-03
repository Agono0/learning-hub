/**
 * Session history (spec 18.43 FCL-007). Per document, filtered by day, totals, local first, no leaderboard.
 */

import { diffDayKeys } from '../time-prefs/zone'

export interface HistorySession {
  id: string
  docId: string
  /** Reader's local day, the same day key the rest of the app uses. */
  dayKey: string
  activeMs: number
  pagesRead: number
}

export interface HistoryFilter {
  docId?: string
  fromDayKey?: string
  toDayKey?: string
}

/** Rules 1 and 2: an inclusive day range over one document, with the totals the view shows. */
export function sessionHistory(
  sessions: readonly HistorySession[],
  filter: HistoryFilter,
): { sessions: HistorySession[]; totals: { sessions: number; minutes: number; pages: number } } {
  const kept = sessions.filter((s) => {
    if (filter.docId && s.docId !== filter.docId) return false
    if (filter.fromDayKey && diffDayKeys(filter.fromDayKey, s.dayKey) < 0) return false
    if (filter.toDayKey && diffDayKeys(s.dayKey, filter.toDayKey) < 0) return false
    return true
  })
  const activeMs = kept.reduce((n, s) => n + s.activeMs, 0)
  return {
    sessions: [...kept].sort((a, b) =>
      a.dayKey < b.dayKey ? 1 : a.dayKey > b.dayKey ? -1 : a.id.localeCompare(b.id),
    ),
    totals: {
      sessions: kept.length,
      minutes: Math.floor(activeMs / 60_000),
      pages: kept.reduce((n, s) => n + s.pagesRead, 0),
    },
  }
}

/** Rule 3: deleting history deletes it, and returns what is left rather than a flag. */
export function deleteHistory(
  sessions: readonly HistorySession[],
  ids: readonly string[],
): HistorySession[] {
  const target = new Set(ids)
  return sessions.filter((s) => !target.has(s.id))
}

/** Rule 4: export, with no ranking field in it. */
export function exportHistoryCsv(sessions: readonly HistorySession[]): string {
  const head = 'day,doc_id,minutes,pages'
  const rows = sessions.map((s) =>
    [s.dayKey, s.docId, String(Math.floor(s.activeMs / 60_000)), String(s.pagesRead)].join(','),
  )
  return [head, ...rows].join('\n')
}
