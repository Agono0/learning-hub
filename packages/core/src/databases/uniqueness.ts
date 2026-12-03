/**
 * Unique value constraints (DBS-465).
 *
 * A property can require distinct values across the database. Comparison is normalized (rule 2):
 * text is trimmed and case-folded, a number compares by value, and a stored id compares by its
 * number, so "Ada" and "ada " collide, which is the point. Enforcement is hard at commit (rule 3),
 * because a silent duplicate corrupts identity, and the flag is refused when it is turned on over
 * values that already collide (rule 4), with the colliding rows named.
 */
import {
  DatabaseError,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
  type PropertyType,
} from './types'
import { isEmptyValue, normalizeText } from './operators'

/**
 * The pinned type list (rule 1). The spec also names URL, email and phone; those are not property
 * types in this codebase yet, so they are absent here rather than guessed at. Multi-value types are
 * excluded on purpose: a set has no single value to compare.
 */
export const UNIQUE_TYPES: readonly PropertyType[] = ['text', 'number', 'unique_id']

export function supportsUnique(type: PropertyType): boolean {
  return UNIQUE_TYPES.includes(type)
}

/** The comparable form of a cell, or null when the cell is empty or cannot be compared. */
export function normalizeUnique(property: DatabaseProperty, value: CellValue): string | null {
  if (isEmptyValue(property, value)) return null
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : null
  if (typeof value !== 'string') return null
  // A stored id holds its number only (DBS-191 rule 4), so a prefix never affects uniqueness.
  if (property.type === 'unique_id') {
    const trimmed = value.trim()
    return /^-?\d+$/.test(trimmed) ? String(Number(trimmed)) : normalizeText(trimmed)
  }
  return normalizeText(value)
}

export interface UniqueValueGroup {
  propertyId: string
  value: string
  rowIds: string[]
}

/**
 * Every group of rows that share a normalized value in a unique property (rule 4). The detection is
 * the same one a constraint check needs, so enabling the flag and enforcing it cannot disagree.
 */
export function duplicateGroups(
  properties: readonly DatabaseProperty[],
  rows: readonly DatabaseRow[],
): UniqueValueGroup[] {
  const groups: UniqueValueGroup[] = []
  for (const property of properties) {
    if (property.deletedAt !== null || property.config.unique !== true) continue
    if (!supportsUnique(property.type)) continue
    const seen = new Map<string, string[]>()
    for (const row of rows) {
      if (row.deletedAt !== null) continue
      const key = normalizeUnique(property, row.values[property.id] ?? null)
      if (key === null) continue
      const ids = seen.get(key)
      if (ids) ids.push(row.id)
      else seen.set(key, [row.id])
    }
    for (const [value, rowIds] of seen)
      if (rowIds.length > 1) groups.push({ propertyId: property.id, value, rowIds })
  }
  return groups
}

/** The first row that already holds this value, or null. The row being written is excluded. */
export function uniqueConflict(
  properties: readonly DatabaseProperty[],
  rows: readonly DatabaseRow[],
  propertyId: string,
  value: CellValue,
  excludeRowId: string | null = null,
): DatabaseRow | null {
  const property = properties.find((p) => p.id === propertyId)
  if (!property || property.config.unique !== true || !supportsUnique(property.type)) return null
  const key = normalizeUnique(property, value)
  if (key === null) return null
  for (const row of rows) {
    if (row.deletedAt !== null || row.id === excludeRowId) continue
    if (normalizeUnique(property, row.values[property.id] ?? null) === key) return row
  }
  return null
}

/**
 * Refuses turning the flag on over values that already collide (rule 4), naming the rows so the
 * caller can link them. Resolving the duplicates is the author's decision, not something a write
 * path may do for them.
 */
export function assertUniqueConfig(property: DatabaseProperty, rows: readonly DatabaseRow[]): void {
  if (property.config.unique !== true) return
  if (!supportsUnique(property.type))
    throw new DatabaseError('invalid_config', 'This property type cannot require unique values')
  const groups = duplicateGroups([property], rows)
  if (groups.length > 0) {
    const first = groups[0]!
    throw new DatabaseError(
      'duplicate_values',
      `"${property.name}" already has ${groups.length} duplicate value${groups.length === 1 ? '' : 's'}; the first is "${first.value}" in ${first.rowIds.length} rows`,
    )
  }
}
