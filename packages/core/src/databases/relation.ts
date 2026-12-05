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

// ─── The write side (DBS-120 rules 4 to 6) ──────────────────────────────────

/**
 * The reverse side of a relation: which rows point at `targetId`.
 *
 * A relation that only reads forwards is half a relation, so the grid needs to answer "what
 * links here" from the same cells it already renders. `rows` is the caller's projection of the
 * target database (row id and the relation cell's value), which keeps this layer free of the
 * storage shape: the repo builds the pairs, this decides the answer.
 */
export function reverseRelations(input: {
  rows: readonly { id: string; value: CellValue }[]
  targetId: string
}): string[] {
  if (!input.targetId) return []
  return input.rows
    .filter(
      (row) => row.id !== input.targetId && relationTargets(row.value).includes(input.targetId),
    )
    .map((row) => row.id)
}

/**
 * Repair a dangling reference in place (DBS-120 rule 6).
 *
 * A dangling id stays in the cell until someone decides what it meant, so the repair is an
 * explicit write: `replacement` points the cell at a live row, `null` drops the reference. Every
 * other target is kept in order, and the result is deduplicated and bounded like any other
 * relation write, so a repair can never produce a cell the normal write path would refuse.
 */
export function repairRelation(
  value: CellValue,
  danglingId: string,
  replacement: string | null,
): string[] {
  if (!danglingId) return relationTargets(value)
  const kept = relationTargets(value).filter((id) => id !== danglingId)
  const next = replacement === null ? kept : [...kept, replacement]
  return relationTargets(next)
}

/**
 * Relation-aware filtering (DBS-121): whether a cell points at any of `wanted`, or at all of
 * them. `all` is what makes a "linked to both" filter possible; the grid offers `any` because
 * that is the one a saved view needs most.
 */
export function relationMatches(
  value: CellValue,
  wanted: readonly string[],
  mode: 'any' | 'all' = 'any',
): boolean {
  const targets = relationTargets(value)
  if (wanted.length === 0) return targets.length === 0
  return mode === 'all'
    ? wanted.every((id) => targets.includes(id))
    : wanted.some((id) => targets.includes(id))
}
