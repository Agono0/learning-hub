/**
 * Pure helpers for the Sync activity card on /backup: the device-local merge report log and the
 * last-write-wins conflict log (GET /api/sync?view=merge-reports and ?view=merge-conflicts).
 * Counts and column names only, never row content.
 */

export interface MergeReportView {
  id: string
  at: number
  source: 'restore-merge' | 'cloud-pull' | 'cloud-sync' | 'local-session'
  ok: boolean
  tablesProcessed: number
  inserted: number
  updated: number
  tombstoned: number
  rescheduledCards: number
  error: string | null
  /** Why it was refused, as a code; null on rows written before the column existed. */
  errorCode?: 'payload' | 'storage' | 'unknown' | null
}

export interface MergeConflictView {
  id: string
  reportId: string | null
  at: number
  table: string
  winner: 'incoming' | 'local'
  columns: string[]
  incomingAt: string
  localAt: string
}

const SOURCE_LABEL: Record<MergeReportView['source'], string> = {
  'restore-merge': 'File merge',
  'local-session': 'Session merge',
  'cloud-pull': 'Cloud pull',
  'cloud-sync': 'Cloud sync',
}

export function sourceLabel(source: MergeReportView['source']): string {
  return SOURCE_LABEL[source] ?? source
}

/** One plain sentence for a report row, e.g. "3 added, 1 updated across 12 tables". */
export function describeReport(r: MergeReportView): string {
  if (!r.ok) return `Refused: ${r.error ?? 'merge failed'}. Nothing was changed.`
  const parts: string[] = []
  if (r.inserted > 0) parts.push(`${r.inserted} added`)
  if (r.updated > 0) parts.push(`${r.updated} updated`)
  if (r.tombstoned > 0) parts.push(`${r.tombstoned} removed by a deletion`)
  if (r.rescheduledCards > 0) {
    parts.push(`${r.rescheduledCards} ${r.rescheduledCards === 1 ? 'card' : 'cards'} rescheduled`)
  }
  const tables = `${r.tablesProcessed} ${r.tablesProcessed === 1 ? 'table' : 'tables'}`
  return parts.length === 0
    ? `Already in sync (${tables} checked)`
    : `${parts.join(', ')} across ${tables}`
}

export interface ConflictGroup {
  table: string
  total: number
  incomingWon: number
  localWon: number
  columns: string[]
}

/** Groups conflicts by table, busiest first, with the union of differing column names. */
export function groupConflicts(conflicts: readonly MergeConflictView[]): ConflictGroup[] {
  const map = new Map<string, ConflictGroup & { cols: Set<string> }>()
  for (const c of conflicts) {
    const g = map.get(c.table) ?? {
      table: c.table,
      total: 0,
      incomingWon: 0,
      localWon: 0,
      columns: [],
      cols: new Set<string>(),
    }
    g.total += 1
    if (c.winner === 'incoming') g.incomingWon += 1
    else g.localWon += 1
    for (const col of c.columns) g.cols.add(col)
    map.set(c.table, g)
  }
  return [...map.values()]
    .map(({ cols, ...g }) => ({ ...g, columns: [...cols].sort() }))
    .sort((a, b) => b.total - a.total || a.table.localeCompare(b.table))
}

export function describeConflictGroup(g: ConflictGroup): string {
  const n = `${g.total} ${g.total === 1 ? 'conflict' : 'conflicts'}`
  const won =
    g.incomingWon > 0 && g.localWon > 0
      ? `${g.incomingWon} took the other device's version, ${g.localWon} kept this device's`
      : g.incomingWon > 0
        ? `the other device's version won`
        : `this device's version won`
  return `${n}, ${won}. Fields: ${g.columns.join(', ')}`
}
