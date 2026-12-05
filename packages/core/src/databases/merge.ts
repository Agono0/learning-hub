/**
 * Duplicate merge (DBS-469).
 *
 * Combining a duplicate group into one survivor row: one survivor per group, a value per property
 * that defaults to the survivor's own and can be overridden per property, multi-value properties
 * that union instead of picking a side, and non-survivors moved to trash in one operation whose
 * record is enough to undo it and to write the survivor's history entry.
 *
 * Relation retargeting across databases is not done here: it needs every state that points at the
 * absorbed rows, which is the caller's set, not this database's. The record names the absorbed ids
 * so a caller can retarget before it calls this.
 */
import { setCell, setRowDeleted } from './operations'
import { activeProperty, dbAssert } from './validation'
import type { CellValue, DatabaseState } from './types'

/** Property types whose values union across the group instead of picking one row's value. */
const UNION_TYPES: ReadonlySet<string> = new Set(['multi_select', 'relation'])

export interface MergeOptions {
  /** The row that survives. */
  survivorId: string
  /** The rows absorbed into it, in the order they should be trashed. */
  absorbedIds: string[]
  /**
   * Per-property override: the row whose value is kept for that property. Anything not named keeps
   * the survivor's value (DBS-469 rule 1).
   */
  picks?: Record<string, string>
  now: number
}

export interface MergeRecord {
  survivorId: string
  absorbedIds: string[]
  /** The row each property's kept value came from, for the merge history entry (rule 5). */
  kept: Record<string, string>
  /** The survivor's values before the merge, so the operation can be undone (rule 4). */
  previous: Record<string, CellValue>
  mergedAt: number
}

export interface MergeResult {
  state: DatabaseState
  record: MergeRecord
}

function rowOf(state: DatabaseState, id: string) {
  return state.rows.find((r) => r.id === id && r.deletedAt === null)
}

function cellOf(state: DatabaseState, rowId: string, propertyId: string, type: string): CellValue {
  const row = rowOf(state, rowId)
  if (!row) return null
  return type === 'title' ? row.title : (row.values[propertyId] ?? null)
}

function unionValues(values: CellValue[]): CellValue {
  const seen = new Set<string>()
  const out: string[] = []
  for (const value of values) {
    if (!Array.isArray(value)) continue
    for (const item of value) {
      if (seen.has(item)) continue
      seen.add(item)
      out.push(item)
    }
  }
  return out.length > 0 ? out : null
}

export function mergeRows(state: DatabaseState, options: MergeOptions): MergeResult {
  const { survivorId, absorbedIds, picks = {}, now } = options
  dbAssert(absorbedIds.length > 0, 'merge_empty', 'A merge needs at least one absorbed row')
  dbAssert(
    new Set(absorbedIds).size === absorbedIds.length,
    'merge_duplicate_id',
    'A row cannot be absorbed twice',
  )
  dbAssert(!absorbedIds.includes(survivorId), 'merge_self', 'A row cannot be absorbed into itself')
  dbAssert(rowOf(state, survivorId), 'row_not_found', 'The surviving row is unavailable')
  for (const id of absorbedIds)
    dbAssert(rowOf(state, id), 'row_not_found', 'An absorbed row is unavailable')
  for (const [propertyId, rowId] of Object.entries(picks)) {
    dbAssert(
      rowId === survivorId || absorbedIds.includes(rowId),
      'merge_pick_outside_group',
      'A kept value must come from a row in the group',
    )
    activeProperty(state, propertyId)
  }

  let next = state
  const kept: Record<string, string> = {}
  const previous: Record<string, CellValue> = {}
  for (const property of state.properties) {
    if (property.deletedAt !== null) continue
    const current = cellOf(next, survivorId, property.id, property.type)
    previous[property.id] = current
    let source = picks[property.id] ?? survivorId
    let value: CellValue
    if (UNION_TYPES.has(property.type)) {
      value = unionValues([
        current,
        ...absorbedIds.map((id) => cellOf(next, id, property.id, property.type)),
      ])
      source = survivorId
    } else {
      value = cellOf(next, source, property.id, property.type)
    }
    kept[property.id] = source
    if (value === current) continue
    next = setCell(next, survivorId, property.id, value, now)
  }
  for (const id of absorbedIds) next = setRowDeleted(next, id, true, now)
  return { state: next, record: { survivorId, absorbedIds, kept, previous, mergedAt: now } }
}

/** Restores an undone merge: the absorbed rows come back and the survivor's values are as before. */
export function undoMerge(state: DatabaseState, record: MergeRecord, now: number): DatabaseState {
  let next = state
  for (const [propertyId, value] of Object.entries(record.previous)) {
    const property = next.properties.find((p) => p.id === propertyId && p.deletedAt === null)
    if (!property) continue
    next = setCell(next, record.survivorId, propertyId, value, now)
  }
  for (const id of record.absorbedIds) next = setRowDeleted(next, id, false, now)
  return next
}
