/**
 * DBS-315 board drag as a decision, not an effect: what a card's group property
 * becomes when the card is dropped in a column. A drop is an ordinary cell edit
 * on the view's group property, so it takes the same write path, validation and
 * history as typing in the cell. Nothing here reads or writes storage.
 */
import { cellValue } from './properties'
import type { CellValue, DatabaseProperty, DatabaseRow } from './types'

/** Group properties a card can be dropped into. A date or computed group is read-only. */
export const BOARD_DROP_TYPES = ['select', 'multi_select', 'checkbox', 'text'] as const

export function isBoardDropTarget(p: DatabaseProperty): boolean {
  return (BOARD_DROP_TYPES as readonly string[]).includes(p.type)
}

/** The write a drop makes, or null when the column is not a drop target. */
export interface BoardDrop {
  value: CellValue
}

/**
 * The cell a row created in a group takes, or null when the group property is
 * read-only. A new row has nothing yet, so a multi_select group starts with the
 * one option and the no-value group leaves the property empty.
 */
export function groupCellValue(p: DatabaseProperty, key: string | null): BoardDrop | null {
  if (!isBoardDropTarget(p)) return null
  if (key === null) return { value: null }
  if (p.type === 'checkbox') return { value: key === 'true' }
  if (p.type === 'multi_select') return { value: [key] }
  return { value: key }
}

/**
 * The value a row takes in the column whose group key is `key`. The no-value
 * column (key null) clears the property. A multi_select column adds the option
 * and keeps the ones the row already has, so a drag never drops a tag.
 */
export function boardDropValue(
  p: DatabaseProperty,
  key: string | null,
  row: DatabaseRow,
): BoardDrop | null {
  if (!isBoardDropTarget(p)) return null
  if (p.type === 'multi_select' && key !== null) {
    const current = cellValue(row, p)
    const ids = Array.isArray(current) ? current : []
    return { value: ids.includes(key) ? ids : [...ids, key] }
  }
  return groupCellValue(p, key)
}

/** The group key a row is in now, for a column picker's current value. */
export function boardRowKey(p: DatabaseProperty, row: DatabaseRow): string {
  const value = cellValue(row, p)
  if (value === null) return ''
  if (Array.isArray(value)) return value[0] ?? ''
  return String(value)
}
