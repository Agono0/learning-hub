/**
 * Relation property helpers (DBS-020, DBS-120).
 *
 * A relation cell stores the target row ids, never titles, so renaming or reordering the target
 * database never rewrites a cell or breaks a saved filter. A reference to a row that has since
 * been deleted stays in the cell: it still counts as a reference (DBS-120 rule 3) and is reported
 * as dangling so the grid can badge it instead of silently dropping it.
 */
import {
  DatabaseError,
  DATABASE_LIMITS,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
  type PropertyConfig,
} from './types'

/** Target row ids of a relation cell, deduplicated and bounded. */
export function relationTargets(value: CellValue): string[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value)].slice(0, DATABASE_LIMITS.relations)
}

/** True when the relation property holds at most one row (DBS-020). */
export function isSingleRelation(property: DatabaseProperty): boolean {
  return property.config.cardinality === 'one'
}

/** References whose row no longer exists, in cell order. */
export function danglingRelations(value: CellValue, knownRowIds: ReadonlySet<string>): string[] {
  return relationTargets(value).filter((id) => !knownRowIds.has(id))
}

/** Titles for a relation cell; a dangling reference shows as a missing-row placeholder. */
export function relationLabels(
  value: CellValue,
  titles: ReadonlyMap<string, string>,
): { id: string; label: string; missing: boolean }[] {
  return relationTargets(value).map((id) => {
    const title = titles.get(id)
    return { id, label: title ?? '', missing: title === undefined }
  })
}

/** Validates a relation property's config: a target database and a cardinality. */
export function validateRelationConfig(config: PropertyConfig): void {
  const { relationId, cardinality } = config
  if (typeof relationId !== 'string' || !relationId)
    throw new DatabaseError('invalid_relation', 'A relation needs a target database')
  if (cardinality !== undefined && cardinality !== 'one' && cardinality !== 'many')
    throw new DatabaseError('invalid_relation', 'A relation holds one row or many')
}

/** Validates a relation cell: ids only, deduplicated on write, bounded. */
export function validateRelationValue(value: unknown): asserts value is string[] {
  if (!Array.isArray(value) || value.some((id) => typeof id !== 'string' || !id))
    throw new DatabaseError('invalid_value', 'A relation cell holds row ids')
  if (value.length > DATABASE_LIMITS.relations)
    throw new DatabaseError('invalid_value', 'Too many related rows')
}

/** Rows a relation points at, skipping dangling ids. */
export function relatedRows(
  value: CellValue,
  lookup: (rowId: string) => DatabaseRow | undefined,
): DatabaseRow[] {
  return relationTargets(value)
    .map((id) => lookup(id))
    .filter((row): row is DatabaseRow => !!row && row.deletedAt === null)
}
