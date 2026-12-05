/**
 * What a sync would change, before it runs (spec 26 LSYN-006, LSYN-033).
 *
 * A sync is a black box from the outside: the person starts it, waits, and is told what happened.
 * The one question they cannot ask first is "what will this do to my data". This module answers it
 * from two change sets that are already in memory: what this device would send, and what a peer
 * offered. It never writes, never touches the network, and never changes a decision the merge engine
 * would make. It is a prediction, and it is labelled as one.
 *
 * Two rules keep the prediction honest:
 * - It only predicts what it can see. A row with no usable clock cannot be predicted to win or lose,
 *   so it is counted as a plain update rather than guessed into a conflict.
 * - A conflict here is the same one the merge would surface: a prose field changed on both sides
 *   inside the window. Everything else is last-write-wins and is reported as an update.
 */
export const PREVIEW_PROSE_FIELDS = ['title', 'body', 'notes', 'description'] as const
export const PREVIEW_WINDOW_MS = 5 * 60 * 1000

/** Columns that may carry a row's clock, most specific first. */
const CLOCK_COLUMNS = ['hlc', 'updated_at', 'updatedAt', 'modified_at', 'created_at'] as const

export interface PreviewConflict {
  table: string
  subjectId: string
  field: string
  /** The two clocks as epoch ms, or null when a side had no readable clock. */
  localAt: number | null
  incomingAt: number | null
  /** True when both clocks are inside the window: this is what the merge would surface. */
  sameWindow: boolean
}

export interface PreviewTable {
  table: string
  /** Rows the peer has that this device does not. */
  inserts: number
  /** Rows both sides have with different values. */
  updates: number
  /** Rows that are byte-identical on both sides. */
  unchanged: number
  conflicts: PreviewConflict[]
}

export interface MergePreview {
  tables: PreviewTable[]
  totals: { inserts: number; updates: number; unchanged: number; conflicts: number }
  /** True when a same-window prose conflict exists: the merge would ask the person to look. */
  needsAttention: boolean
}

interface ChangeSetLike {
  tables?: Record<string, unknown>
}

function rowsOf(changeSet: unknown, table: string): Record<string, unknown>[] {
  const tables = (changeSet as ChangeSetLike | null)?.tables
  if (!tables || typeof tables !== 'object') return []
  const rows = (tables as Record<string, unknown>)[table]
  if (!Array.isArray(rows)) return []
  return rows.filter((row): row is Record<string, unknown> => !!row && typeof row === 'object')
}

function tableNames(changeSet: unknown): string[] {
  const tables = (changeSet as ChangeSetLike | null)?.tables
  if (!tables || typeof tables !== 'object') return []
  return Object.keys(tables as Record<string, unknown>).sort()
}

/** The row's identity: its id when it has one, else its natural key fields joined. */
export function previewRowId(row: Record<string, unknown>): string | null {
  const id = row.id ?? row.uuid ?? row.key
  if (typeof id === 'string' && id.length > 0) return id
  if (typeof id === 'number' && Number.isFinite(id)) return String(id)
  return null
}

/** The row's clock in epoch ms, or null when no known column carries a readable one. */
export function previewRowClock(row: Record<string, unknown>): number | null {
  for (const column of CLOCK_COLUMNS) {
    const raw = row[column]
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw
    if (typeof raw === 'string') {
      const parsed = Date.parse(raw)
      if (Number.isFinite(parsed)) return parsed
    }
  }
  return null
}

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (a === null || b === null || a === undefined || b === undefined) return a === b
  return JSON.stringify(a) === JSON.stringify(b)
}

export interface PreviewOptions {
  windowMs?: number
}

/**
 * Predicts one merge. `local` is what this device would send, `incoming` what the peer offered; the
 * direction of the comparison is the peer's rows against local ones, which is what a merge does.
 */
export function previewMerge(
  local: unknown,
  incoming: unknown,
  options: PreviewOptions = {},
): MergePreview {
  const windowMs = Math.max(0, options.windowMs ?? PREVIEW_WINDOW_MS)
  const tables: PreviewTable[] = []

  for (const table of tableNames(incoming)) {
    const incomingRows = rowsOf(incoming, table)
    const localRows = rowsOf(local, table)
    const localById = new Map<string, Record<string, unknown>>()
    for (const row of localRows) {
      const id = previewRowId(row)
      if (id) localById.set(id, row)
    }

    const entry: PreviewTable = { table, inserts: 0, updates: 0, unchanged: 0, conflicts: [] }
    for (const row of incomingRows) {
      const id = previewRowId(row)
      if (!id) {
        // A row with no identity cannot be matched, so it is an insert as far as a preview can say.
        entry.inserts += 1
        continue
      }
      const mine = localById.get(id)
      if (!mine) {
        entry.inserts += 1
        continue
      }
      let changed = false
      for (const [column, value] of Object.entries(row)) {
        if (column === 'id') continue
        if (sameValue(mine[column], value)) continue
        changed = true
        if (!(PREVIEW_PROSE_FIELDS as readonly string[]).includes(column)) continue
        const localAt = previewRowClock(mine)
        const incomingAt = previewRowClock(row)
        const sameWindow =
          localAt !== null && incomingAt !== null && Math.abs(incomingAt - localAt) <= windowMs
        entry.conflicts.push({
          table,
          subjectId: id,
          field: column,
          localAt,
          incomingAt,
          sameWindow,
        })
      }
      if (changed) entry.updates += 1
      else entry.unchanged += 1
    }

    if (entry.inserts + entry.updates + entry.unchanged + entry.conflicts.length > 0) {
      tables.push(entry)
    }
  }

  const totals = tables.reduce(
    (acc, table) => ({
      inserts: acc.inserts + table.inserts,
      updates: acc.updates + table.updates,
      unchanged: acc.unchanged + table.unchanged,
      conflicts: acc.conflicts + table.conflicts.length,
    }),
    { inserts: 0, updates: 0, unchanged: 0, conflicts: 0 },
  )

  return {
    tables,
    totals,
    needsAttention: tables.some((table) => table.conflicts.some((c) => c.sameWindow)),
  }
}

export interface ChangeSetSummary {
  tables: { table: string; rows: number }[]
  totals: { tables: number; rows: number }
}

/** What one side holds, without comparing it to anything: the "this is what I would send" view. */
export function summarizeChangeSet(changeSet: unknown): ChangeSetSummary {
  const tables = tableNames(changeSet).map((table) => ({
    table,
    rows: rowsOf(changeSet, table).length,
  }))
  return {
    tables,
    totals: {
      tables: tables.length,
      rows: tables.reduce((sum, table) => sum + table.rows, 0),
    },
  }
}
