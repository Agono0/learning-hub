/**
 * Reading history log (spec 18.46 RSM-003). Private by construction: there is no share path, and the
 * export carries only what the log itself holds.
 */

import { normalizeArabic } from '../i18n/arabic-text'
import { dayKeyInZone } from '../time-prefs/zone'

export interface HistoryRow {
  docId: string
  title: string
  /** Reader's local day, not a UTC day. */
  dayKey: string
  at: number
}

export interface HistoryState {
  /** Rule 1: off means nothing new is recorded. Rows already recorded stay until cleared. */
  enabled: boolean
  rows: readonly HistoryRow[]
}

export function recordOpen(
  state: HistoryState,
  row: Omit<HistoryRow, 'dayKey'>,
  zone: string,
): HistoryState {
  if (!state.enabled) return state
  return {
    ...state,
    rows: [{ ...row, dayKey: dayKeyInZone(new Date(row.at), zone) }, ...state.rows],
  }
}

/** Rule 2: clear all. */
export function clearHistory(state: HistoryState): HistoryState {
  return { ...state, rows: [] }
}

/** Rule 3: search by title, folded so Arabic spelling variants match. */
export function searchHistory(state: HistoryState, query: string): HistoryRow[] {
  const needle = normalizeArabic(query.trim())
  if (needle === '') return [...state.rows]
  return state.rows.filter((row) => normalizeArabic(row.title).includes(needle))
}

/** Rule 4: export. Columns are the log's own; there is no recipient, no link, no share target. */
export function exportHistory(state: HistoryState): string {
  const head = 'doc_id,title,day,opened_at'
  const body = state.rows.map((row) =>
    [row.docId, csvCell(row.title), row.dayKey, String(row.at)].join(','),
  )
  return [head, ...body].join('\n')
}

function csvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}
