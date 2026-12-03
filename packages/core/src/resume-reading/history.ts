/**
 * RSM-003: a private log of opened documents. It can be switched off, clearing
 * wipes it, and nothing here ever leaves the device.
 */
import { foldArabicWithMap } from '../i18n/arabic-text'

export interface HistoryEntry {
  docId: string
  title: string
  openedAt: string
}

export interface HistorySettings {
  /** RSM-003 rule 1: the log can be switched off. */
  enabled: boolean
}

export function recordOpen(
  log: HistoryEntry[],
  entry: HistoryEntry,
  settings: HistorySettings,
): HistoryEntry[] {
  if (!settings.enabled) return log
  return [entry, ...log]
}

export function clearHistory(): HistoryEntry[] {
  return []
}

export function searchHistory(log: HistoryEntry[], query: string): HistoryEntry[] {
  const needle = foldArabicWithMap(query.trim()).text
  if (!needle) return log
  return log.filter((entry) => foldArabicWithMap(entry.title).text.includes(needle))
}

/** RSM-003 rule 4: the export is a plain text list, built locally. */
export function exportHistory(log: HistoryEntry[]): string {
  return log.map((entry) => `${entry.openedAt}\t${entry.title}`).join('\n')
}
