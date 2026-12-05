/**
 * Database row merge (COL-011).
 *
 * Several people edit one database row at once. Cell values merge per field with a vector clock,
 * multi-select and tag fields merge as a set union with tombstones, checklist fields merge per item
 * id, row order uses fractional positions with a device-id tie-break, deleting a row is a tombstone
 * that a newer edit can restore, and a losing value goes to the conflict log.
 */

export type VectorClock = Record<string, number>

export type FieldKind = 'text' | 'number' | 'select' | 'multi-select' | 'checklist' | 'date'

export type ClockOrder = 'before' | 'after' | 'equal' | 'concurrent'

export interface CellState {
  value: unknown
  clock: VectorClock
  authorId?: string
}

export interface RowState {
  rowId: string
  cells: Record<string, CellState>
  deleted: boolean
  deletedClock?: VectorClock
  position: number
  /** Set when a schema retype happened while a cell edit was in flight (rule 7). */
  needsReview?: string[]
}

export interface CellEdit {
  rowId: string
  field: string
  value: unknown
  kind: FieldKind
  clock: VectorClock
  authorId: string
  at: number
}

export interface ConflictEntry {
  rowId: string
  field: string
  losingValue: unknown
  winningValue: unknown
  authorId: string
  at: number
}

export interface ChecklistItem {
  id: string
  text: string
  checked: boolean
}

/** Compare two vector clocks. */
export function compareClocks(a: VectorClock, b: VectorClock): ClockOrder {
  let aGreater = false
  let bGreater = false
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const av = a[key] ?? 0
    const bv = b[key] ?? 0
    if (av > bv) aGreater = true
    else if (bv > av) bGreater = true
  }
  if (aGreater && bGreater) return 'concurrent'
  if (aGreater) return 'after'
  if (bGreater) return 'before'
  return 'equal'
}

/** The join of two clocks, so the merged cell is after both. */
export function mergeClocks(a: VectorClock, b: VectorClock): VectorClock {
  const out: VectorClock = { ...a }
  for (const [key, value] of Object.entries(b)) out[key] = Math.max(out[key] ?? 0, value)
  return out
}

function clockTotal(clock: VectorClock): number {
  return Object.values(clock).reduce((sum, n) => sum + n, 0)
}

/**
 * Merge one cell. A clock that is strictly after the current one wins. Concurrent edits keep the
 * one with the higher clock total, then the higher author id, and the loser goes to the conflict log
 * (rule 2). Multi-select and tag fields merge as a set union; checklist fields merge per item id.
 */
export function mergeField(
  current: CellState | undefined,
  edit: CellEdit,
  tombstones: ReadonlySet<string> = new Set(),
): { cell: CellState; conflict?: ConflictEntry } {
  if (!current) {
    return { cell: { value: normalizeValue(edit), clock: edit.clock, authorId: edit.authorId } }
  }

  if (edit.kind === 'multi-select') {
    return {
      cell: {
        value: mergeSet(asStringArray(current.value), asStringArray(edit.value), tombstones),
        clock: mergeClocks(edit.clock, current.clock),
        authorId: edit.authorId,
      },
    }
  }
  if (edit.kind === 'checklist') {
    return {
      cell: {
        value: mergeChecklist(asChecklist(current.value), asChecklist(edit.value)),
        clock: mergeClocks(edit.clock, current.clock),
        authorId: edit.authorId,
      },
    }
  }

  const order = compareClocks(edit.clock, current.clock)
  if (order === 'after') {
    return { cell: { value: normalizeValue(edit), clock: edit.clock, authorId: edit.authorId } }
  }
  if (order === 'before' || order === 'equal') return { cell: current }

  const editWins =
    clockTotal(edit.clock) > clockTotal(current.clock) ||
    (clockTotal(edit.clock) === clockTotal(current.clock) &&
      edit.authorId > (current.authorId ?? ''))
  const winner = editWins ? edit : current
  const loser = editWins ? current : edit
  return {
    cell: {
      value: editWins ? normalizeValue(edit) : current.value,
      clock: mergeClocks(edit.clock, current.clock),
      authorId: winner.authorId,
    },
    conflict: {
      rowId: edit.rowId,
      field: edit.field,
      losingValue: loser.value,
      winningValue: editWins ? normalizeValue(edit) : current.value,
      authorId: loser.authorId ?? edit.authorId,
      at: edit.at,
    },
  }
}

function normalizeValue(edit: CellEdit): unknown {
  return edit.value
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
}

function asChecklist(value: unknown): ChecklistItem[] {
  return Array.isArray(value) ? (value as ChecklistItem[]) : []
}

/** Set union with tombstones, so adding a tag on two devices yields one tag (rule 3). */
export function mergeSet(
  current: readonly string[],
  incoming: readonly string[],
  tombstones: ReadonlySet<string> = new Set(),
): string[] {
  const out = new Set<string>()
  for (const id of current) if (!tombstones.has(id)) out.add(id)
  for (const id of incoming) if (!tombstones.has(id)) out.add(id)
  return [...out]
}

/** Checklist merge per item id, not position (rule 4). */
export function mergeChecklist(
  current: readonly ChecklistItem[],
  incoming: readonly ChecklistItem[],
): ChecklistItem[] {
  const byId = new Map(current.map((item) => [item.id, item]))
  for (const item of incoming) {
    const prev = byId.get(item.id)
    byId.set(item.id, prev ? { ...prev, ...item } : item)
  }
  return [...byId.values()]
}

/** A midpoint between two row positions. The host rebalances when the gap is exhausted. */
export function positionBetween(a: number, b: number): number {
  const mid = a + (b - a) / 2
  if (mid === a || mid === b) {
    throw new Error('row position gap exhausted; rebalance the row order')
  }
  return mid
}

export interface PositionedRow {
  rowId: string
  position: number
  deviceId: string
}

/** Row order: position first, then device id for concurrent inserts at the same position (rule 5). */
export function orderRows(rows: readonly PositionedRow[]): PositionedRow[] {
  return [...rows].sort((a, b) => {
    if (a.position !== b.position) return a.position - b.position
    return a.deviceId < b.deviceId ? -1 : a.deviceId > b.deviceId ? 1 : 0
  })
}

/** A delete is a tombstone; an edit with a newer clock restores the row (rule 6). */
export function restoreRow(row: RowState, edit: CellEdit): RowState {
  if (!row.deleted) return row
  const order = row.deletedClock ? compareClocks(edit.clock, row.deletedClock) : 'after'
  if (order !== 'after') return row
  return { ...row, deleted: false, deletedClock: undefined }
}

/**
 * A view definition merges per key with last-writer-wins; two users changing the same key produce a
 * conflict entry rather than a silent overwrite (rule 9).
 */
export function mergeViewKey(
  current: string | undefined,
  incoming: string,
  authorId: string,
  at: number,
  rowId = 'view',
  field = 'view',
): { value: string; conflict?: ConflictEntry } {
  if (current === undefined || current === incoming) return { value: incoming }
  return {
    value: incoming,
    conflict: {
      rowId,
      field,
      losingValue: current,
      winningValue: incoming,
      authorId,
      at,
    },
  }
}

/** A concurrent retype and cell edit keeps the cell value and marks it for review (rule 7). */
export function markNeedsReview(row: RowState, field: string): RowState {
  const needsReview = new Set(row.needsReview ?? [])
  needsReview.add(field)
  return { ...row, needsReview: [...needsReview] }
}
